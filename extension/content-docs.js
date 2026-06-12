/**
 * Ink & Proof -- Google Docs content script
 *
 * Injects an "Import to Ink & Proof" button into the Docs toolbar, then on
 * click: fetches the full revision history using Google's current two-step
 * internal API (revisions/tiles -> revisions/load), normalises all insert/delete
 * operations into a flat mutation array, scrapes the current rendered text,
 * computes SHA-256 of both the scraped and replayed texts as a client-side
 * pre-check, and hands the payload off to the background service worker which
 * opens inkandproof.com/import to complete the upload.
 *
 * API shape:
 *   Step 1: token + ouid read from window._docs_flag_initialData.info_params
 *   Step 2: /revisions/tiles -> discover firstRev / lastRev (revision bounds)
 *   Step 3: /revisions/load?id=DOC_ID&start=S&end=E&token=TOKEN&ouid=OUID
 *            -> returns { changelog: [...], chunkedSnapshot: [...] }
 *
 * NOTE: /showrevision (used previously) only RENDERS the document at a single
 * revision and returns { chunkedSnapshot, userInfo, ... } with no edit history.
 * /revisions/load is the endpoint that yields the keystroke-level mutation log.
 * These endpoints are undocumented; the code below degrades gracefully -- a doc
 * with no changelog (e.g. uploaded into Docs) still imports from its snapshot,
 * flagged as having no granular typing provenance.
 */
(function () {
  "use strict";

  const MAX_MUTATIONS = 50_000;

  // ---------------------------------------------------------------------------
  // Session token extraction
  // Google embeds token + ouid in window._docs_flag_initialData.info_params
  // at page load -- no XHR interception needed.
  // ---------------------------------------------------------------------------

  // With world:MAIN the content script shares the page's JS context,
  // so window._docs_flag_initialData is directly readable.
  function getSessionParams() {
    try {
      const ip = window._docs_flag_initialData &&
                 window._docs_flag_initialData["info_params"];
      if (ip && ip.token && ip.ouid) {
        return Promise.resolve({ token: ip.token, ouid: String(ip.ouid) });
      }
    } catch (_) {}
    return Promise.resolve(null);
  }

  function getTabParam() {
    const m = window.location.href.match(/[?&]tab=(t\.[^&]+)/);
    return m ? m[1] : "t.0";
  }

  // ---------------------------------------------------------------------------
  // Button injection
  // ---------------------------------------------------------------------------

  let injected = false;

  function injectButton() {
    if (injected) return;
    const toolbar = findToolbar();
    if (!toolbar) return;
    injected = true;

    const btn = document.createElement("div");
    btn.className = "inp-import-btn";
    btn.setAttribute("role", "button");
    btn.setAttribute("tabindex", "0");
    btn.setAttribute("aria-label", "Import to Ink & Proof");
    btn.style.cssText = [
      "display:inline-flex",
      "align-items:center",
      "padding:4px 10px",
      "margin:0 4px",
      "border-radius:4px",
      "cursor:pointer",
      "font-family:'Google Sans',Roboto,Arial,sans-serif",
      "font-size:13px",
      "line-height:1",
      "color:#444746",
      "background:transparent",
      "border:1px solid transparent",
      "user-select:none",
      "white-space:nowrap",
      "transition:background 80ms",
      "vertical-align:middle",
    ].join(";");
    btn.textContent = "Import to Ink & Proof";

    btn.addEventListener("mouseenter", () => {
      if (!btn.dataset.loading) btn.style.background = "#f1f3f4";
    });
    btn.addEventListener("mouseleave", () => {
      if (!btn.dataset.loading) btn.style.background = "transparent";
    });
    btn.addEventListener("click", () => handleImportClick(btn));
    btn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") handleImportClick(btn);
    });

    toolbar.appendChild(btn);
  }

  function findToolbar() {
    const candidates = [
      "#docs-toolbar",           // confirmed June 2026
      "#toolbarButtonsContainer",
      ".docs-toolbar-last-row-start",
      ".goog-toolbar:not(.assisted-actions)",
      ".goog-toolbar",
    ];
    for (const sel of candidates) {
      const el = document.querySelector(sel);
      if (el && el.id !== "docs-omnibox-toolbar") return el;
    }
    return null;
  }

  function waitForToolbar() {
    injectButton();
    if (injected) return;
    const obs = new MutationObserver(() => {
      injectButton();
      if (injected) obs.disconnect();
    });
    obs.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => obs.disconnect(), 30_000);
  }

  // ---------------------------------------------------------------------------
  // Import orchestration
  // ---------------------------------------------------------------------------

  async function handleImportClick(btn) {
    if (btn.dataset.loading) return;

    const docId = extractDocId();
    if (!docId) {
      setError(btn, "Could not determine document ID from URL.");
      return;
    }

    setLoading(btn, "Loading revision index...");

    try {
      const session = await getSessionParams();
      const tab = getTabParam();

      if (!session) {
        throw new Error(
          "Could not read session token from page. Please reload the document and try again."
        );
      }

      console.debug("[InkAndProof] token/ouid from _docs_flag_initialData -- OK");

      setLoading(btn, "Reading history...");
      const history = await fetchAllRevisions(
        docId, session.token, session.ouid, tab,
        (n) => setLoading(btn, "Reading history (" + n + " entries)...")
      );

      setLoading(btn, "Processing...");
      const { mutations, parseErrorCount } = normaliseChangelog(history.changelogEntries);

      // Provenance classification:
      //   "granular"      -> real keystroke-level changelog present; typing
      //                      cadence can be analysed for authorship.
      //   "snapshot-only" -> no in-Docs edit history (the doc was typically
      //                      uploaded/imported into Docs or pasted in wholesale).
      //                      We still import the text, but it carries no native
      //                      typing provenance -- and that absence is itself a
      //                      signal worth surfacing downstream.
      let provenance = "granular";

      if (mutations.length === 0) {
        if (history.snapshotOps.length > 0) {
          provenance = "snapshot-only";
          for (const op of history.snapshotOps) walkEntry(op, 0, null, mutations);
        }
        if (mutations.length === 0) {
          throw new Error(
            parseErrorCount > 0
              ? "Couldn't read this doc's history -- revision format may have changed. Check the console."
              : "No revision history or content found. The document may be empty or the API is unavailable."
          );
        }
      }

      const scrapedText = scrapeDocText();
      const scrapedHash = await sha256(scrapedText);
      const reconstructedText = replayMutations(mutations);
      const reconstructedHash = await sha256(reconstructedText);

      // Fetch the HTML export to recover document structure + inline images,
      // which the plain-text scrape/replay cannot carry. Best-effort: on any
      // failure the import proceeds text-only, exactly as before.
      setLoading(btn, "Reading images...");
      let blocks = null;
      let imageUrls = null;
      try {
        const structure = await fetchDocStructure(docId, tab);
        if (structure && Array.isArray(structure.blocks) && structure.blocks.length > 0) {
          blocks = structure.blocks;
          imageUrls = structure.imageUrls;
          console.debug(
            "[InkAndProof] export parsed:",
            blocks.length, "blocks,", imageUrls.length, "image(s)"
          );
        }
      } catch (e) {
        console.warn("[InkAndProof] HTML export parse failed:", e.message);
      }

      const payload = {
        googleDocId: docId,
        googleDocUrl: window.location.href,
        googleAccountEmail: getGoogleAccountEmail(),
        documentTitle: getDocTitle(),
        provenance,
        hasGranularHistory: provenance === "granular",
        scrapedText,
        reconstructedText,
        mutations: mutations.slice(0, MAX_MUTATIONS),
        truncated: mutations.length > MAX_MUTATIONS,
        originalMutationCount: mutations.length,
        scrapedTextHash: scrapedHash,
        reconstructedTextHash: reconstructedHash,
        // Structured body + image source URLs. The background worker replaces
        // imageUrls with fetched image bytes before the payload reaches the
        // import page (cross-origin image fetches need the worker's privileges).
        ...(blocks ? { blocks, imageUrls } : {}),
      };

      setLoading(btn, "Opening Ink & Proof...");
      // Relay to the ISOLATED world bridge which has access to chrome.runtime
      const result = await new Promise((resolve) => {
        const replyEvent = "__inp_reply_" + Math.random().toString(36).slice(2);
        window.addEventListener(replyEvent, (e) => resolve(e.detail), { once: true });
        window.dispatchEvent(new CustomEvent("__inp_open_import", {
          detail: { payload, replyEvent }
        }));
      });
      if (!result?.ok) throw new Error(result?.error || "Background error");

      setTimeout(() => resetButton(btn), 3_000);
    } catch (err) {
      console.error("[InkAndProof] Import error:", err);
      setError(btn, err.message);
    }
  }

  // ---------------------------------------------------------------------------
  // Google Docs revision API
  // ---------------------------------------------------------------------------

  function extractDocId() {
    const m = window.location.pathname.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
    return m ? m[1] : null;
  }

  // Discover the revision bounds (firstRev .. lastRev) via the tiles endpoint.
  // Calling /revisions/load with an `end` past the true latest revision can
  // return HTTP 400 -- a source of the earlier failures -- so resolve the real
  // bounds first instead of guessing the range.
  async function getRevisionBounds(docId, token, ouid, tab) {
    const params = [
      "id=" + encodeURIComponent(docId),
      "start=1",
      "showDetailedRevisions=false",
      "filterNamed=false",
      "token=" + encodeURIComponent(token),
      "ouid=" + encodeURIComponent(ouid),
      "includes_info_params=true",
      "tab=" + encodeURIComponent(tab),
    ].join("&");
    const url = "https://docs.google.com/document/d/" + docId + "/revisions/tiles?" + params;

    let resp;
    try {
      resp = await fetch(url, { credentials: "include" });
    } catch (e) {
      console.warn("[InkAndProof] tiles network error:", e.message);
      return null;
    }
    if (!resp.ok) {
      console.warn("[InkAndProof] tiles HTTP " + resp.status + " -- will probe bounds instead.");
      return null;
    }

    let data;
    try {
      data = parseGoogleJson(await resp.text());
    } catch (e) {
      console.warn("[InkAndProof] tiles parse failed:", e.message);
      return null;
    }

    const firstRev = Number.isFinite(data.firstRev) ? data.firstRev : 1;
    let lastRev = firstRev;
    const tiles = Array.isArray(data.tileInfo) ? data.tileInfo : [];
    for (const t of tiles) {
      const end = Number(t && t.end);
      if (Number.isFinite(end) && end > lastRev) lastRev = end;
    }
    for (const key of ["lastRevision", "endRev"]) {
      const v = Number(data[key]);
      if (Number.isFinite(v) && v > lastRev) lastRev = v;
    }
    console.debug("[InkAndProof] revision bounds:", firstRev, "->", lastRev);
    return { firstRev, lastRev };
  }

  async function fetchAllRevisions(docId, token, ouid, tab, onProgress) {
    const changelogEntries = [];
    let snapshotOps = [];

    const bounds = await getRevisionBounds(docId, token, ouid, tab);

    if (bounds) {
      const CHUNK = 1000;
      const MAX_ITERS = 60;
      let start = bounds.firstRev;
      for (let i = 0; i < MAX_ITERS && start <= bounds.lastRev; i++) {
        const end = Math.min(start + CHUNK - 1, bounds.lastRev);
        const result = await fetchRevisionRange(docId, start, end, token, ouid, tab);
        if (Array.isArray(result.changelog)) changelogEntries.push(...result.changelog);
        if (snapshotOps.length === 0 && Array.isArray(result.chunkedSnapshot)) {
          snapshotOps = result.chunkedSnapshot.flat();
        }
        if (onProgress) onProgress(changelogEntries.length);
        start = end + 1;
      }
      return { changelogEntries, snapshotOps };
    }

    // Fallback: bounds unknown. Try the whole history in one request with an
    // oversized end (revisions/load returns everything up to head). If the
    // server rejects the oversized range, shrink the end and retry.
    console.warn("[InkAndProof] Revision bounds unknown -- attempting full-range load.");
    let end = 1000000;
    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        const result = await fetchRevisionRange(docId, 1, end, token, ouid, tab);
        if (Array.isArray(result.changelog)) changelogEntries.push(...result.changelog);
        if (Array.isArray(result.chunkedSnapshot)) snapshotOps = result.chunkedSnapshot.flat();
        if (onProgress) onProgress(changelogEntries.length);
        return { changelogEntries, snapshotOps };
      } catch (e) {
        if (/HTTP 400/.test(e.message)) {
          end = Math.max(1, Math.floor(end / 8));
          continue;
        }
        throw e;
      }
    }
    return { changelogEntries, snapshotOps };
  }

  async function fetchRevisionRange(docId, start, end, token, ouid, tab) {
    const params = [
      "id=" + encodeURIComponent(docId),
      "start=" + start,
      "end=" + end,
      "token=" + encodeURIComponent(token),
      "ouid=" + encodeURIComponent(ouid),
      "includes_info_params=true",
      "tab=" + encodeURIComponent(tab),
    ].join("&");

    // /revisions/load returns the granular changelog (keystroke-level mutations)
    // plus a chunkedSnapshot of the document state at `start`. This is the
    // correct endpoint for authorship history; /showrevision only renders a
    // single-revision snapshot, which is why it previously returned no changelog.
    const url = "https://docs.google.com/document/d/" + docId + "/revisions/load?" + params;
    console.debug("[InkAndProof] revisions/load:", start, "->", end);

    let resp;
    try {
      resp = await fetch(url, { credentials: "include" });
    } catch (e) {
      throw new Error("Network error fetching revisions " + start + "-" + end + ": " + e.message);
    }
    if (!resp.ok) {
      throw new Error("HTTP " + resp.status + " fetching revisions " + start + "-" + end + ".");
    }

    const text = await resp.text();
    if (start <= 1) {
      console.debug("[InkAndProof] revisions/load first response (600 chars):", text.slice(0, 600));
    }

    return extractChangelogArray(parseGoogleJson(text));
  }

  function parseGoogleJson(text) {
    const stripped = text.replace(/^\)\]\}'\s*/u, "");
    try {
      return JSON.parse(stripped);
    } catch (e) {
      console.error(
        "[InkAndProof] Failed to parse response.",
        "\nRaw (first 1000 chars):", text.slice(0, 1000),
        "\nParse error:", e.message
      );
      throw new Error("Response parse failed: " + e.message);
    }
  }

  // Returns { changelog, chunkedSnapshot } so the caller can prefer the granular
  // changelog and fall back to the snapshot only when no changelog is present.
  function extractChangelogArray(data) {
    if (!data || typeof data !== "object") {
      return { changelog: null, chunkedSnapshot: null };
    }

    const changelog =
      Array.isArray(data.changelog) ? data.changelog :
      Array.isArray(data.revisions) ? data.revisions :
      Array.isArray(data.changes)   ? data.changes   :
      Array.isArray(data)           ? data           :
      null;

    const chunkedSnapshot = Array.isArray(data.chunkedSnapshot) ? data.chunkedSnapshot : null;

    if (!changelog && !chunkedSnapshot) {
      console.warn(
        "[InkAndProof] Unrecognised response shape.",
        "Keys:", typeof data === "object" ? Object.keys(data).join(", ") : typeof data,
        "\nSample:", JSON.stringify(data).slice(0, 600)
      );
    }
    return { changelog, chunkedSnapshot };
  }

  // ---------------------------------------------------------------------------
  // Changelog normalisation
  // ---------------------------------------------------------------------------

  function normaliseChangelog(rawEntries) {
    const mutations = [];
    let parseErrorCount = 0;
    for (let i = 0; i < rawEntries.length; i++) {
      try {
        walkEntry(rawEntries[i], 0, null, mutations);
      } catch (e) {
        parseErrorCount++;
        if (parseErrorCount <= 5) {
          console.warn("[InkAndProof] Entry " + i + " failed:", e.message, rawEntries[i]);
        }
      }
    }
    return { mutations, parseErrorCount };
  }

  function walkEntry(entry, fallbackTs, fallbackSession, out) {
    if (!entry || typeof entry !== "object") return;

    if (Array.isArray(entry)) {
      // Changelog entries interleave the mutation op(s) with metadata primitives
      // (timestamp in epoch ms, session/user id). Their exact positions are
      // undocumented and have shifted between Docs versions, so derive metadata
      // by value rather than by index and let nested ops inherit it.
      let ts = fallbackTs;
      let sessionId = fallbackSession;
      for (const el of entry) {
        if (typeof el === "number" && el > 1e12 && el < 4e12) {
          ts = el; // epoch milliseconds
        } else if (
          sessionId == null &&
          typeof el === "string" &&
          /^[A-Za-z0-9_-]{8,}$/.test(el)
        ) {
          sessionId = el;
        }
      }
      for (const el of entry) {
        if (el && typeof el === "object") walkEntry(el, ts, sessionId, out);
      }
      return;
    }

    const ty = entry.ty || entry.type;
    const ts = extractTs(entry) || fallbackTs;
    const sessionId = entry.uid || entry.author || entry.sid || fallbackSession;

    if (ty === "mlti" || ty === "multi") {
      const nested = Array.isArray(entry.mts) ? entry.mts
                   : Array.isArray(entry.ops) ? entry.ops
                   : [];
      for (const op of nested) walkEntry(op, ts, sessionId, out);
      return;
    }

    pushMutation(entry, ty, ts, sessionId, out);
  }

  function pushMutation(op, ty, ts, sessionId, out) {
    if (ty === "is" || ty === "si") {
      // Docs insert ops use `ibi` (insert-before-index, 1-based). Convert to a
      // 0-based position for string replay.
      const rawIndex = op.ibi != null ? op.ibi : op.si != null ? op.si : op.index != null ? op.index : 1;
      const index = Math.max(coerceInt(rawIndex) - 1, 0);
      const text = op.s != null ? op.s : op.str != null ? op.str : op.text != null ? op.text : "";
      if (typeof text === "string" && text.length > 0) {
        out.push({ type: "insert", index, text, ts, sessionId });
      }
    } else if (ty === "ds") {
      // Docs delete ops use `si`/`ei` (inclusive [start, end], 1-based). Earlier
      // code looked for `len` and so dropped every delete. Derive length from
      // ei - si + 1, and convert the start to a 0-based position.
      const rawStart = op.si != null ? op.si : op.index != null ? op.index : 1;
      const index = Math.max(coerceInt(rawStart) - 1, 0);
      let length;
      if (op.ei != null) length = coerceInt(op.ei) - coerceInt(rawStart) + 1;
      else if (op.len != null) length = coerceInt(op.len);
      else if (op.length != null) length = coerceInt(op.length);
      else length = 0;
      if (length > 0) {
        out.push({ type: "delete", index, length, ts, sessionId });
      }
    }
  }

  function extractTs(op) {
    const raw = op.ts != null ? op.ts : op.timestamp != null ? op.timestamp : op.time != null ? op.time : 0;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  function coerceInt(v) {
    const n = Number(v);
    return Number.isFinite(n) ? Math.floor(n) : 0;
  }

  // ---------------------------------------------------------------------------
  // Text operations
  // ---------------------------------------------------------------------------

  function scrapeDocText() {
    const htmlCandidates = [
      ".kix-page-content-wrapper",
      ".kix-appview-editor",
      ".docs-editor-container",
      ".docs-content-region",
    ];
    for (const sel of htmlCandidates) {
      const el = document.querySelector(sel);
      if (el) {
        const text = el.innerText;
        if (text && text.trim().length > 10) return text.trim();
      }
    }
    const tspans = document.querySelectorAll(
      ".kix-appview-editor tspan, .kix-canvas-tile-content tspan"
    );
    if (tspans.length > 0) {
      const combined = Array.from(tspans).map((el) => el.textContent).join("");
      if (combined.trim().length > 0) return combined;
    }
    const mainEl = document.querySelector('[role="main"]');
    if (mainEl) {
      const text = mainEl.innerText || mainEl.textContent || "";
      if (text.trim().length > 0) return text.trim();
    }
    return "";
  }

  function replayMutations(mutations) {
    let text = "";
    for (const m of mutations) {
      if (m.type === "insert") {
        const idx = Math.min(Math.max(m.index, 0), text.length);
        text = text.slice(0, idx) + m.text + text.slice(idx);
      } else if (m.type === "delete") {
        const idx = Math.min(Math.max(m.index, 0), text.length);
        text = text.slice(0, idx) + text.slice(idx + m.length);
      }
    }
    return text;
  }

  async function sha256(str) {
    const bytes = new TextEncoder().encode(str);
    const buf = await crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  // ---------------------------------------------------------------------------
  // HTML export -> structured blocks (carries images + headings/lists)
  //
  // The plain-text scrape and changelog replay cannot represent images: an
  // inline image collapses to a single placeholder glyph (the stray asterisk).
  // The HTML export renders inline <img> tags in document order alongside real
  // heading/list/quote structure. We parse it here (a real DOM is available in
  // the content script) into a small block vocabulary the server maps to TipTap.
  // Image *bytes* are fetched later by the background worker, which — unlike a
  // content script — can read cross-origin image responses.
  // ---------------------------------------------------------------------------

  async function fetchDocStructure(docId, tab) {
    const base =
      "https://docs.google.com/document/d/" + docId + "/export?format=html";
    const urls = [];
    if (tab) urls.push(base + "&tab=" + encodeURIComponent(tab));
    urls.push(base); // retry without tab (single-tab docs may reject the param)

    for (const url of urls) {
      let resp;
      try {
        resp = await fetch(url, { credentials: "include" });
      } catch (e) {
        console.warn("[InkAndProof] export network error:", e.message);
        continue;
      }
      if (!resp.ok) {
        console.warn("[InkAndProof] export HTTP " + resp.status);
        continue;
      }
      const parsed = parseExportHtml(await resp.text());
      if (parsed && parsed.blocks.length > 0) return parsed;
    }
    return null;
  }

  function parseExportHtml(html) {
    let doc;
    try {
      doc = new DOMParser().parseFromString(html, "text/html");
    } catch (e) {
      console.warn("[InkAndProof] export DOM parse error:", e.message);
      return null;
    }
    const body = doc && doc.body;
    if (!body) return null;
    const root = body.querySelector(".doc-content") || body;
    const blocks = [];
    const imageUrls = [];
    walkBlocks(root, blocks, imageUrls);
    return { blocks, imageUrls };
  }

  function blockText(el) {
    return (el.textContent || "").replace(/\u00a0/g, " ").trim();
  }

  function isTitleEl(el) {
    const cls = (el.getAttribute && el.getAttribute("class")) || "";
    return /\btitle\b|\bsubtitle\b/.test(cls);
  }

  function pushImage(imgEl, blocks, imageUrls) {
    const src = imgEl.getAttribute("src") || "";
    if (!src) return;
    const ref = imageUrls.length;
    imageUrls.push(src);
    blocks.push({ kind: "image", imageRef: ref, alt: imgEl.getAttribute("alt") || "" });
  }

  function pushImagesInside(el, blocks, imageUrls) {
    const imgs = el.querySelectorAll ? el.querySelectorAll("img") : [];
    for (const img of imgs) pushImage(img, blocks, imageUrls);
  }

  // A paragraph can interleave text and inline images; walk it in order so an
  // image lands between the correct runs of text.
  function emitParagraph(el, blocks, imageUrls) {
    let text = "";
    let emitted = false;
    const flushText = () => {
      const t = text.replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").trim();
      text = "";
      if (t) {
        blocks.push({ kind: "paragraph", text: t });
        emitted = true;
      }
    };
    const walk = (node) => {
      for (const child of node.childNodes) {
        if (child.nodeType === 3) {
          text += child.nodeValue;
        } else if (child.nodeType === 1) {
          const tag = child.tagName.toLowerCase();
          if (tag === "img") {
            flushText();
            pushImage(child, blocks, imageUrls);
            emitted = true;
          } else if (tag === "br") {
            flushText(); // a hard break ends the current paragraph fragment
          } else {
            walk(child);
          }
        }
      }
    };
    walk(el);
    flushText();
    // Preserve genuinely blank paragraphs so the original spacing survives.
    if (!emitted) blocks.push({ kind: "paragraph", text: "" });
  }

  function walkBlocks(root, blocks, imageUrls) {
    for (const el of root.children) {
      const tag = el.tagName.toLowerCase();
      if (tag === "style" || tag === "script" || tag === "head") continue;
      if (isTitleEl(el)) continue; // the doc title is captured separately

      if (tag === "p") {
        emitParagraph(el, blocks, imageUrls);
      } else if (/^h[1-6]$/.test(tag)) {
        const n = parseInt(tag.slice(1), 10);
        const level = n <= 2 ? 2 : 3;
        const t = blockText(el);
        if (t) blocks.push({ kind: "heading", level, text: t });
        pushImagesInside(el, blocks, imageUrls);
      } else if (tag === "blockquote") {
        const t = blockText(el);
        if (t) blocks.push({ kind: "blockquote", text: t });
        pushImagesInside(el, blocks, imageUrls);
      } else if (tag === "ul" || tag === "ol") {
        const listType = tag === "ul" ? "bullet" : "ordered";
        for (const li of el.querySelectorAll(":scope > li")) {
          blocks.push({ kind: "listItem", listType, text: blockText(li) });
          pushImagesInside(li, blocks, imageUrls);
        }
      } else if (tag === "img") {
        pushImage(el, blocks, imageUrls);
      } else if (tag === "table") {
        for (const cell of el.querySelectorAll("td, th")) {
          const t = blockText(cell);
          if (t) blocks.push({ kind: "paragraph", text: t });
          pushImagesInside(cell, blocks, imageUrls);
        }
      } else if (tag === "hr") {
        // no editor equivalent — skip
      } else {
        // Unknown wrapper: recurse so nested content/images aren't lost.
        walkBlocks(el, blocks, imageUrls);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // DOM metadata helpers
  // ---------------------------------------------------------------------------

  function getDocTitle() {
    const candidates = [
      ".docs-title-input-label-inner",
      '[aria-label="Document name"]',
      ".docs-title-input",
    ];
    for (const sel of candidates) {
      const el = document.querySelector(sel);
      if (el && el.textContent.trim()) return el.textContent.trim();
    }
    return document.title.replace(/\s*[-\u2013]\s*Google\s+Docs\s*$/i, "").trim() || "Untitled Document";
  }

  function getGoogleAccountEmail() {
    const shareEl = document.querySelector("[data-ogsr-up]");
    if (shareEl) {
      const v = shareEl.getAttribute("data-ogsr-up");
      if (v && v.includes("@")) return v;
    }
    return null;
  }

  // ---------------------------------------------------------------------------
  // Button state helpers
  // ---------------------------------------------------------------------------

  function setLoading(btn, text) {
    btn.dataset.loading = "1";
    btn.style.cursor = "wait";
    btn.style.opacity = "0.65";
    btn.textContent = text;
  }

  function resetButton(btn) {
    delete btn.dataset.loading;
    btn.style.cursor = "pointer";
    btn.style.opacity = "1";
    btn.style.background = "transparent";
    btn.style.color = "#444746";
    btn.textContent = "Import to Ink & Proof";
  }

  function setError(btn, message) {
    delete btn.dataset.loading;
    btn.style.cursor = "pointer";
    btn.style.opacity = "1";
    btn.style.color = "#c5221f";
    btn.textContent = "Import failed -- " + message.slice(0, 60);
    setTimeout(() => resetButton(btn), 10_000);
  }

  // ---------------------------------------------------------------------------
  // Init
  // ---------------------------------------------------------------------------

  waitForToolbar();
})();
