/**
 * Ink & Proof -- content-bridge.js
 *
 * Runs in the ISOLATED world. Two reasons this matters:
 *   1. It has access to chrome.runtime (to reach the background worker).
 *   2. Unlike the MAIN world, it is EXEMPT from the page's Trusted Types / CSP.
 *      Google Docs enforces `require-trusted-types-for 'script'`, which blocks
 *      DOMParser in the MAIN-world content script -- so the HTML-export parse
 *      that recovers images + structure has to live here, in the isolated world,
 *      where DOMParser is permitted.
 *
 * Flow: content-docs.js (MAIN) assembles the text/changelog payload and fires
 * `__inp_open_import`. This bridge enriches that payload with `blocks` +
 * `imageUrls` parsed from the doc's HTML export, then relays it to the
 * background service worker (which fetches the image bytes).
 */

window.addEventListener("__inp_open_import", async (e) => {
  const { payload, replyEvent } = e.detail || {};
  if (!payload || !replyEvent) return;

  // Enrich with structured blocks + image URLs from the HTML export. Best-effort:
  // any failure leaves the import to proceed text-only exactly as before.
  try {
    const structure = await fetchDocStructure(getDocId(), getTab());
    if (structure && structure.blocks.length > 0) {
      payload.blocks = structure.blocks;
      payload.imageUrls = structure.imageUrls;
      console.debug(
        "[InkAndProof] export parsed:",
        structure.blocks.length, "blocks,",
        structure.imageUrls.length, "image(s)"
      );
    } else {
      console.debug("[InkAndProof] export produced no blocks; importing text-only.");
    }
  } catch (err) {
    console.warn("[InkAndProof] export enrich failed:", err.message);
  }

  let result;
  try {
    result = await chrome.runtime.sendMessage({ type: "OPEN_IMPORT", payload });
  } catch (err) {
    result = { ok: false, error: err.message };
  }

  window.dispatchEvent(new CustomEvent(replyEvent, { detail: result }));
});

// ---------------------------------------------------------------------------
// Doc identifiers (read from the shared page URL)
// ---------------------------------------------------------------------------

function getDocId() {
  const m = window.location.pathname.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
  return m ? m[1] : null;
}

function getTab() {
  const m = window.location.href.match(/[?&]tab=(t\.[^&]+)/);
  return m ? m[1] : "t.0";
}

// ---------------------------------------------------------------------------
// HTML export -> structured blocks (carries images + headings/lists)
//
// The plain-text scrape and changelog replay cannot represent images: an inline
// image collapses to a single placeholder glyph (the stray asterisk). The HTML
// export renders inline <img> tags in document order alongside real heading/
// list/quote structure. We parse it into a small block vocabulary the server
// maps to TipTap. Image *bytes* are fetched later by the background worker.
// ---------------------------------------------------------------------------

async function fetchDocStructure(docId, tab) {
  if (!docId) return null;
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
