/**
 * Ink & Proof — background service worker (Manifest V3)
 *
 * Receives the import payload from the Google Docs content script, stores it
 * in session storage, then opens (or focuses and reloads) the import tab so
 * that the content-import.js content script can complete the upload.
 */

const IMPORT_URL = "https://www.inkandproof.com/import";
const STORAGE_KEY = "pendingImport";

// The import page's content script cannot reliably read chrome.storage.session
// directly (session storage is restricted to trusted extension contexts). So
// rather than exposing storage to content scripts, the content script asks THIS
// worker for the payload over runtime messaging, which content scripts can
// always use. The worker is a trusted context and always has storage access.
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "OPEN_IMPORT") {
    handleOpenImport(message.payload)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true; // keep message channel open for async response
  }

  if (message.type === "GET_PENDING_IMPORT") {
    chrome.storage.session
      .get(STORAGE_KEY)
      .then((result) => sendResponse({ ok: true, payload: result[STORAGE_KEY] ?? null }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }

  if (message.type === "CLEAR_PENDING_IMPORT") {
    chrome.storage.session
      .remove(STORAGE_KEY)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }
});

async function handleOpenImport(payload) {
  // If the content script supplied image source URLs, fetch their bytes here in
  // the worker. Content scripts can't read cross-origin image responses, but a
  // service worker can for hosts listed in host_permissions. Bytes travel as
  // base64; anything over the byte budget is dropped (logged) so the rest of
  // the import still completes.
  if (Array.isArray(payload.imageUrls) && payload.imageUrls.length > 0) {
    payload.images = await fetchImageBytes(payload.imageUrls);
  }
  delete payload.imageUrls;

  // Store payload in session storage; the import page's content script will
  // request it from this worker via a GET_PENDING_IMPORT message.
  // chrome.storage.session is cleared when the browser session ends (no disk
  // persistence) and holds a maximum of 10 MB total.
  await chrome.storage.session.set({ [STORAGE_KEY]: payload });

  // Find an existing import tab to reuse, or open a new one. Match both the
  // apex and www hosts (the apex redirects to www).
  const existing = await chrome.tabs.query({
    url: ["https://inkandproof.com/import*", "https://www.inkandproof.com/import*"],
  });

  if (existing.length > 0) {
    const tab = existing[0];
    await chrome.windows.update(tab.windowId, { focused: true });
    await chrome.tabs.update(tab.id, { active: true });
    // Reload so content-import.js re-runs and picks up the fresh payload.
    await chrome.tabs.reload(tab.id);
  } else {
    await chrome.tabs.create({ url: IMPORT_URL });
  }
}

// Keep total embedded image bytes well under Vercel's ~4.5 MB request-body cap
// (base64 inflates ~33%): a 2.5 MB source budget -> ~3.3 MB encoded, leaving
// headroom for the text + changelog payload. The proper long-term fix is a
// direct extension->Supabase Storage upload (signed URL) to remove this ceiling.
const MAX_IMAGE_BYTES = 2_500_000;
const MAX_TOTAL_IMAGE_BYTES = 2_500_000;

async function fetchImageBytes(urls) {
  const images = [];
  let total = 0;
  for (let ref = 0; ref < urls.length; ref++) {
    const url = urls[ref];
    if (!url) continue;
    try {
      const resp = await fetch(url, { credentials: "include" });
      if (!resp.ok) {
        console.warn("[InkAndProof] image HTTP " + resp.status, url);
        continue;
      }
      const blob = await resp.blob();
      const mime = blob.type || "image/png";
      if (!/^image\//.test(mime)) {
        console.warn("[InkAndProof] non-image response skipped:", mime, url);
        continue;
      }
      if (blob.size > MAX_IMAGE_BYTES) {
        console.warn("[InkAndProof] image too large, skipped:", blob.size, url);
        continue;
      }
      if (total + blob.size > MAX_TOTAL_IMAGE_BYTES) {
        console.warn("[InkAndProof] image byte budget reached; remaining images skipped.");
        break;
      }
      total += blob.size;
      images.push({ ref, mime, dataB64: await blobToBase64(blob) });
    } catch (e) {
      console.warn("[InkAndProof] image fetch error:", url, e.message);
    }
  }
  console.debug("[InkAndProof] fetched " + images.length + " image(s), " + total + " bytes");
  return images;
}

// Service workers have no FileReader; encode from an ArrayBuffer instead.
async function blobToBase64(blob) {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < buf.length; i += CHUNK) {
    binary += String.fromCharCode.apply(null, buf.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}
