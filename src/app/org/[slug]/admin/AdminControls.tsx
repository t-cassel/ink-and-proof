"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const SANS = `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
const tk = { muted: "#6B6358", ink: "#1A1A1A", hairline: "#DDD6C5", bg: "#FAF8F3" };

export function JoinModeToggle({ organizationId, currentMode }: { organizationId: string; currentMode: "auto" | "approve" }) {
  const router = useRouter();
  const [mode, setMode] = useState<"auto" | "approve">(currentMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle(newMode: "auto" | "approve") {
    if (newMode === mode) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/org/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId, joinMode: newMode }),
      });
      const data = await res.json() as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to update.");
      } else {
        setMode(newMode);
        router.refresh();
      }
    } catch {
      setError("Network error.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
        {(["auto", "approve"] as const).map((m) => (
          <button
            key={m}
            onClick={() => toggle(m)}
            disabled={saving}
            style={{
              fontFamily: SANS,
              fontSize: 13,
              padding: "6px 14px",
              borderRadius: 4,
              border: `0.5px solid ${mode === m ? tk.ink : tk.hairline}`,
              background: mode === m ? tk.ink : "transparent",
              color: mode === m ? tk.bg : tk.muted,
              cursor: saving ? "default" : "pointer",
              transition: "all 0.1s ease",
            }}
          >
            {m === "auto" ? "Automatic" : "Require approval"}
          </button>
        ))}
      </div>
      <p style={{ fontFamily: SANS, fontSize: 12, color: tk.muted }}>
        {mode === "auto"
          ? "Members with a matching institutional email are added automatically, subject to seat availability."
          : "Members with a matching institutional email are queued for your approval before they receive access."}
      </p>
      {error && <p style={{ fontFamily: SANS, fontSize: 12, color: "#9A3412", marginTop: 6 }}>{error}</p>}
    </div>
  );
}

export function AddDomainForm({ organizationId }: { organizationId: string }) {
  const router = useRouter();
  const [domain, setDomain] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ txtRecord?: string; error?: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/org/domains/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId, domain: domain.trim() }),
      });
      const data = await res.json() as { txtRecord?: string; error?: string };
      if (!res.ok) {
        setResult({ error: data.error });
      } else {
        setResult({ txtRecord: data.txtRecord });
        setDomain("");
        router.refresh();
      }
    } catch {
      setResult({ error: "Network error." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-start" }}>
      <input
        type="text"
        placeholder="newdomain.edu"
        value={domain}
        onChange={(e) => setDomain(e.target.value)}
        required
        style={{
          fontFamily: SANS,
          fontSize: 13,
          padding: "6px 10px",
          border: `0.5px solid ${tk.hairline}`,
          borderRadius: 4,
          background: "white",
          color: tk.ink,
          outline: "none",
          minWidth: 200,
        }}
      />
      <button
        type="submit"
        disabled={loading || !domain.trim()}
        style={{
          fontFamily: SANS,
          fontSize: 13,
          padding: "6px 14px",
          border: `0.5px solid ${tk.ink}`,
          borderRadius: 4,
          background: tk.ink,
          color: tk.bg,
          cursor: loading ? "default" : "pointer",
        }}
      >
        {loading ? "Adding…" : "Add domain"}
      </button>
      {result?.error && <p style={{ width: "100%", fontFamily: SANS, fontSize: 12, color: "#9A3412", marginTop: 4 }}>{result.error}</p>}
      {result?.txtRecord && (
        <div style={{ width: "100%", marginTop: 8 }}>
          <p style={{ fontFamily: SANS, fontSize: 12, color: tk.muted, marginBottom: 4 }}>Domain added. Add this TXT record to verify:</p>
          <code style={{ display: "block", fontFamily: "monospace", fontSize: 12, background: "#F0EDE6", borderRadius: 4, padding: "8px 12px", color: tk.ink, wordBreak: "break-all" }}>
            {result.txtRecord}
          </code>
        </div>
      )}
    </form>
  );
}

export function ChangeSeatsButton({ organizationId }: { organizationId: string }) {
  const [loading, setLoading] = useState(false);

  async function openPortal() {
    setLoading(true);
    try {
      const res = await fetch("/api/org/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId }),
      });
      const data = await res.json() as { url?: string; error?: string };
      if (data.url) window.location.href = data.url;
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={openPortal}
      disabled={loading}
      style={{
        fontFamily: SANS,
        fontSize: 13,
        padding: "6px 14px",
        border: `0.5px solid ${tk.hairline}`,
        borderRadius: 4,
        background: "transparent",
        color: tk.muted,
        cursor: loading ? "default" : "pointer",
        marginTop: 12,
      }}
    >
      {loading ? "Opening…" : "Change seats / manage billing"}
    </button>
  );
}

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // silent
    }
  }

  return (
    <button
      onClick={copy}
      style={{
        fontFamily: SANS,
        fontSize: 12,
        padding: "5px 12px",
        border: `0.5px solid ${tk.hairline}`,
        borderRadius: 4,
        background: "transparent",
        color: tk.muted,
        cursor: "pointer",
        marginTop: 10,
      }}
    >
      {copied ? "Copied" : "Copy instructions"}
    </button>
  );
}
