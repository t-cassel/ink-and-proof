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
