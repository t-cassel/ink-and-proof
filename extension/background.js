/**
 * Ink & Proof — background service worker (Manifest V3)
 *
 * Receives the import payload from the Google Docs content script, stores it
 * in session storage, then opens (or focuses and reloads) the import tab so
 * that the content-import.js content script can complete the upload.
 */

const IMPORT_URL = "https://inkandproof.com/import";
const STORAGE_KEY = "pendingImport";

// chrome.storage.session defaults to TRUSTED_CONTEXTS only (extension pages),
// so content scripts -- including content-import.js on the import page -- cannot
// read it. Raise the access level so the import page can pick up the pending
// payload. This is NOT persisted across service-worker restarts, so set it on
// every startup (and again, awaited, right before we store a payload).
chrome.storage.session.setAccessLevel({
  accessLevel: "TRUSTED_AND_UNTRUSTED_CONTEXTS",
}).catch((err) => console.warn("[InkAndProof] setAccessLevel failed:", err));

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === "OPEN_IMPORT") {
    handleOpenImport(message.payload)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true; // keep message channel open for async response
  }
});

async function handleOpenImport(payload) {
  // Guarantee content scripts can read session storage even if the service
  // worker restarted since startup (access level resets on restart).
  try {
    await chrome.storage.session.setAccessLevel({
      accessLevel: "TRUSTED_AND_UNTRUSTED_CONTEXTS",
    });
  } catch (err) {
    console.warn("[InkAndProof] setAccessLevel failed:", err);
  }

  // Store payload in session storage; content-import.js will read it.
  // chrome.storage.session is cleared when the browser session ends (no disk
  // persistence) and holds a maximum of 10 MB total.
  await chrome.storage.session.set({ [STORAGE_KEY]: payload });

  // Find an existing import tab to reuse, or open a new one.
  const existing = await chrome.tabs.query({ url: IMPORT_URL + "*" });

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
