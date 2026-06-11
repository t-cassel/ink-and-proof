/**
 * Ink & Proof -- content-bridge.js
 *
 * Runs in the ISOLATED world (has access to chrome.runtime).
 * Listens for CustomEvents from content-docs.js (MAIN world) and relays
 * them to the background service worker via chrome.runtime.sendMessage.
 */
window.addEventListener("__inp_open_import", async (e) => {
  const { payload, replyEvent } = e.detail || {};
  if (!payload || !replyEvent) return;

  let result;
  try {
    result = await chrome.runtime.sendMessage({ type: "OPEN_IMPORT", payload });
  } catch (err) {
    result = { ok: false, error: err.message };
  }

  window.dispatchEvent(new CustomEvent(replyEvent, { detail: result }));
});
