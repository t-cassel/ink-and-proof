"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const SANS = `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
const tk = { muted: "#6B6358", ink: "#1A1A1A", hairline: "#DDD6C5" };

type DomainRowProps = {
  domain: string;
  verified: boolean;
  token: string | null;
  organizationId: string;
};

export function DomainRow({ domain, verified, token, organizationId }: DomainRowProps) {
  const router = useRouter();
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<{ verified?: boolean; txtRecord?: string; error?: string } | null>(null);

  async function checkVerification() {
    setChecking(true);
    setResult(null);
    try {
      const res = await fetch("/api/org/domains/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId, domain }),
      });
      const data = await res.json() as { verified?: boolean; txtRecord?: string; error?: string };
      setResult(data);
      if (data.verified) router.refresh();
    } catch {
      setResult({ error: "Network error. Please try again." });
    } finally {
      setChecking(false);
    }
  }

  const txtRecord = token ? `ink-proof-verification=${token}` : null;

  return (
    <div style={{ borderBottom: `0.5px solid ${tk.hairline}`, paddingBottom: 16, marginBottom: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: verified ? 0 : 8 }}>
        <span style={{ fontFamily: SANS, fontSize: 14, color: tk.ink }}>{domain}</span>
        <span style={{
          fontFamily: SANS,
          fontSize: 11,
          fontWeight: 500,
          color: verified ? "#166534" : "#92400E",
          background: verified ? "#F0FDF4" : "#FFFBEB",
          border: `0.5px solid ${verified ? "#BBF7D0" : "#FDE68A"}`,
          borderRadius: 4,
          padding: "2px 7px",
          letterSpacing: "0.04em",
        }}>
          {verified ? "verified" : "unverified"}
        </span>
        {!verified && (
          <button
            onClick={checkVerification}
            disabled={checking}
            style={{ fontFamily: SANS, fontSize: 12, color: tk.muted, textDecoration: "underline", background: "none", border: "none", cursor: "pointer", padding: 0 }}
          >
            {checking ? "Checking…" : "Check verification"}
          </button>
        )}
      </div>
      {!verified && txtRecord && (
        <div style={{ marginTop: 8 }}>
          <p style={{ fontFamily: SANS, fontSize: 12, color: tk.muted, marginBottom: 6 }}>
            Add this TXT record to your DNS for <strong>{domain}</strong>:
          </p>
          <code style={{ display: "block", fontFamily: "monospace", fontSize: 12, background: "#F0EDE6", borderRadius: 4, padding: "8px 12px", color: tk.ink, wordBreak: "break-all" }}>
            {txtRecord}
          </code>
        </div>
      )}
      {result && !result.verified && (
        <p style={{ fontFamily: SANS, fontSize: 12, color: "#9A3412", marginTop: 8 }}>
          {result.error ?? "TXT record not found yet. DNS changes can take up to 24 hours to propagate."}
        </p>
      )}
      {result?.verified && (
        <p style={{ fontFamily: SANS, fontSize: 12, color: "#166534", marginTop: 8 }}>Verified.</p>
      )}
    </div>
  );
}
