"use client";

import { useState } from "react";

export function UpgradeButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleUpgrade() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/stripe/checkout", { method: "POST" });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      const msg = data.error as string | undefined;
      if (msg?.toLowerCase().includes("already subscribed")) {
        setError("You're already subscribed to Pro.");
      } else {
        setError("Couldn't start checkout. Please try again.");
      }
    } catch {
      setError("Couldn't start checkout. Please try again.");
    }
    setLoading(false);
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={handleUpgrade}
        disabled={loading}
        className="site-btn w-full disabled:opacity-50"
        style={{
          fontFamily: "var(--font-lora), Georgia, serif",
          fontSize: 15,
          fontWeight: 500,
          backgroundColor: "#1A1A1A",
          color: "#FAF8F3",
          padding: "11px 16px",
          borderRadius: 3,
          letterSpacing: "0.02em",
          cursor: loading ? "default" : "pointer",
        }}
      >
        {loading ? "Redirecting…" : "Upgrade to Pro"}
      </button>
      {error && <p className="text-sm text-destructive text-center">{error}</p>}
    </div>
  );
}
