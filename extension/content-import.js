/**
 * Ink & Proof — import page content script
 *
 * Runs on https://inkandproof.com/import. Reads the pending import payload
 * stored by the background service worker, then POSTs it to the Ink & Proof
 * API using the page's own session cookies (same-origin fetch — no embedded
 * credentials needed). Shows a status card over the page.
 */
(function () {
  "use strict";

  // Version-stamped so a reload can be visually confirmed in the console.
  console.log("[InkAndProof] content-import.js v1.0.5 loaded on", location.href);

  const STORAGE_KEY = "pendingImport";
  const API_ENDPOINT = "/api/import/google-docs";

  // ─── Entry point ──────────────────────────────────────────────────────────

  async function init() {
    console.log("[InkAndProof] import page script loaded");

    let payload = null;
    try {
      const resp = await chrome.runtime.sendMessage({ type: "GET_PENDING_IMPORT" });
      payload = resp && resp.ok ? resp.payload : null;
    } catch (e) {
      // Background worker unreachable — extension may be reloading/updating.
      console.debug("[InkAndProof] Could not reach extension for payload:", e);
      return;
    }

    if (!payload) {
      console.log(
        '[InkAndProof] No pending import payload. Open a Google Doc and click "Import to Ink & Proof".'
      );
      return;
    }

    console.log("[InkAndProof] Pending import found:", payload.documentTitle);
    // The payload stays in storage until the import succeeds, so a sign-in
    // redirect and return to this page can resume the import automatically.
    showCard("loading", `Importing "${esc(payload.documentTitle)}"…`);
    doImport(payload);
  }

  // ─── API call ─────────────────────────────────────────────────────────────

  async function doImport(payload) {
    let resp;
    try {
      resp = await fetch(API_ENDPOINT, {
        method: "POST",
        credentials: "include", // sends the Ink & Proof session cookie
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch (netErr) {
      showCard("error", "Network error — check your connection and try again.");
      return;
    }

    if (resp.status === 401) {
      showCard(
        "error",
        "Please sign in to Ink & Proof, then return to this page to complete the import."
      );
      return;
    }

    let data;
    try {
      data = await resp.json();
    } catch {
      showCard("error", `Server error (${resp.status}) — invalid response.`);
      return;
    }

    if (!resp.ok) {
      showCard("error", data.error || `Server error (${resp.status}).`);
      return;
    }

    // Success — clear the stored payload, confirm briefly, then land the user
    // in their imported draft instead of stranding them on the static info page.
    try {
      await chrome.runtime.sendMessage({ type: "CLEAR_PENDING_IMPORT" });
    } catch (_) {}

    if (data.draftId) {
      showCard("success", "Import complete — opening your draft…", data.draftId);
      setTimeout(() => {
        window.location.href = "/drafts/" + encodeURIComponent(data.draftId);
      }, 1200);
    } else {
      showCard("success", "Import complete.", data.draftId);
    }
  }

  // ─── UI ───────────────────────────────────────────────────────────────────

  let card = null;

  function showCard(state, message, draftId) {
    if (!card) {
      card = document.createElement("div");
      card.style.cssText = [
        "position:fixed",
        "bottom:24px",
        "right:24px",
        "background:#fff",
        "border:1px solid #dadce0",
        "border-radius:8px",
        "padding:16px 20px",
        "box-shadow:0 2px 12px rgba(0,0,0,.14)",
        "z-index:2147483647",
        "font-family:'Google Sans',Roboto,Arial,sans-serif",
        "font-size:14px",
        "color:#202124",
        "min-width:300px",
        "max-width:420px",
        "box-sizing:border-box",
      ].join(";");
      document.body.appendChild(card);
    }

    const iconColor = { loading: "#1a73e8", success: "#137333", error: "#c5221f" }[state];
    const iconChar = { loading: "○", success: "✓", error: "✕" }[state];
    const heading = {
      loading: "Ink & Proof",
      success: "Import complete",
      error: "Import failed",
    }[state];

    const viewLink =
      draftId
        ? `<a href="/drafts/${esc(draftId)}" style="display:inline-block;margin-top:10px;font-size:13px;color:#1a73e8;text-decoration:none;font-weight:500">View your draft →</a>`
        : "";

    const dismissBtn =
      state !== "loading"
        ? `<div style="margin-top:8px"><button id="inp-dismiss" style="background:none;border:none;cursor:pointer;font-size:12px;color:#5f6368;padding:0;font-family:inherit">Dismiss</button></div>`
        : "";

    card.innerHTML = `
      <div style="display:flex;align-items:flex-start;gap:10px">
        <span style="font-size:18px;color:${iconColor};flex-shrink:0;margin-top:1px;line-height:1.3">${iconChar}</span>
        <div style="flex:1;min-width:0">
          <div style="font-weight:600;margin-bottom:3px">${esc(heading)}</div>
          <div style="color:#5f6368;font-size:13px;line-height:1.5;word-break:break-word">${esc(message)}</div>
          ${viewLink}
          ${dismissBtn}
        </div>
      </div>`;

    const btn = card.querySelector("#inp-dismiss");
    if (btn) btn.addEventListener("click", () => card.remove());
    if (state === "success") setTimeout(() => card && card.remove(), 12_000);
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ─── Init ─────────────────────────────────────────────────────────────────

  init();
})();
