# Ink & Proof — Google Docs Importer (Chrome Extension)

Manifest V3 extension that captures a Google Doc's granular revision history
and imports it into Ink & Proof for authorship verification.

## How it works

1. **Content script** (`content-docs.js`) injects an "Import to Ink & Proof"
   button into the Google Docs toolbar.
2. On click it fetches the revision changelog from Google's internal
   `/revisions/load` endpoint in 500-revision chunks, strips the `)]}'\n`
   anti-JSON-hijacking prefix, and normalises every insert/delete operation
   into a flat mutation array.
3. It independently scrapes the current rendered text from the DOM and
   replays the mutations over an empty string — both paths are SHA-256
   hashed for a client-side pre-check (the server re-verifies).
4. The **background service worker** (`background.js`) stores the payload in
   `chrome.storage.session` and opens (or reloads) `https://inkandproof.com/import`.
5. The **import page content script** (`content-import.js`) reads the payload
   and POSTs it to `/api/import/google-docs` using the user's existing Ink &
   Proof session cookies — no credentials are ever stored in the extension.

## Loading the extension unpacked (for development/testing)

1. Open Chrome and go to `chrome://extensions`.
2. Enable **Developer mode** (toggle, top-right).
3. Click **Load unpacked** and select this `extension/` directory.
4. Open any Google Doc — you should see "Import to Ink & Proof" in the
   Docs toolbar.

> **Development target URL**
>
> By default the extension targets `https://inkandproof.com/import`.
> To point at a local dev server, change the `IMPORT_URL` constant in
> `background.js` and the matching entry in `manifest.json`
> `host_permissions` to `http://localhost:3000/*`.

## Icons

The manifest does not reference icon files; Chrome will use a generic grey
puzzle-piece icon. To add your own:

1. Create PNG files at `icons/icon16.png`, `icons/icon32.png`,
   `icons/icon48.png`, `icons/icon128.png`.
2. Add the following to `manifest.json`:
   ```json
   "action": {
     "default_popup": "popup.html",
     "default_icon": {
       "16": "icons/icon16.png",
       "32": "icons/icon32.png",
       "48": "icons/icon48.png",
       "128": "icons/icon128.png"
     }
   },
   "icons": {
     "16": "icons/icon16.png",
     "48": "icons/icon48.png",
     "128": "icons/icon128.png"
   }
   ```
3. Reload the extension in `chrome://extensions`.

## Debugging

- Open DevTools on a Google Doc (`F12`) and check the **Console** for
  `[InkAndProof]` prefixed messages.  The first chunk of the raw revision
  API response is logged at `debug` level so you can inspect the shape if
  parsing fails.
- Open DevTools for the **background service worker** via
  `chrome://extensions → Ink & Proof Importer → Service Worker (inspect)`.
- On `https://inkandproof.com/import`, open DevTools and check the console
  for import progress messages.

## Large documents

The extension normalises up to **50 000 mutation events** per import. For
extremely long documents the list is truncated and `truncated: true` is
recorded in the provenance metadata.  The revision history is fetched in
500-revision chunks, so even very long change histories are paged through
completely before truncation.

## No API keys

The extension contains no Ink & Proof credentials.  Authentication is
handled entirely by the user's existing browser session at
`inkandproof.com` (cookie-based, same-origin POST).

## Files

| File | Purpose |
|------|---------|
| `manifest.json` | Extension manifest (MV3) |
| `content-docs.js` | Toolbar button, revision fetch, normalisation, SHA-256, replay |
| `content-import.js` | Reads storage, POSTs to API, shows status card |
| `background.js` | Stores payload in session storage; opens import tab |
| `popup.html` / `popup.js` | Minimal popup showing whether a Google Doc is active |
