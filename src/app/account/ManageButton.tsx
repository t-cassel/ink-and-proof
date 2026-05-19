"use client";

import { useState } from "react";

export function ManageButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleManage() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      const msg = data.error as string | undefined;
      if (msg?.toLowerCase().includes("no billing account")) {
        setError("No billing account found. Please contact support.");
      } else {
        setError("Couldn't open the billing portal. Please try again.");
      }
    } catch {
      setError("Couldn't open the billing portal. Please try again.");
    }
    setLoading(false);
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={handleManage}
        disabled={loading}
        className="inline-flex items-center justify-center rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-muted transition-colors disabled:opacity-50"
      >
        {loading ? "Opening portal…" : "Manage Subscription"}
      </button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
