"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Member = {
  user_id: string;
  email: string;
  display_name: string | null;
  role: string;
  status: string;
  joined_at: string | null;
};

const SANS = `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;

const tk = {
  hairline: "#DDD6C5",
  muted: "#6B6358",
  ink: "#1A1A1A",
  bg: "#FAF8F3",
};

export function MembersTable({ members, organizationId }: { members: Member[]; organizationId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleApprove(userId: string) {
    setPending(userId);
    setError(null);
    try {
      const res = await fetch("/api/org/members/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId, userId }),
      });
      const data = await res.json() as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to approve member.");
      } else {
        router.refresh();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(null);
    }
  }

  async function handleRemove(userId: string) {
    if (confirmRemove !== userId) {
      setConfirmRemove(userId);
      return;
    }
    setPending(userId);
    setError(null);
    setConfirmRemove(null);
    try {
      const res = await fetch("/api/org/members/remove", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organizationId, userId }),
      });
      const data = await res.json() as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to remove member.");
      } else {
        router.refresh();
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setPending(null);
    }
  }

  if (members.length === 0) {
    return (
      <p style={{ fontFamily: SANS, fontSize: 13, color: tk.muted, marginTop: 12 }}>
        No members yet. Share your domain sign-up instructions below.
      </p>
    );
  }

  return (
    <div>
      {error && (
        <p style={{ fontFamily: SANS, fontSize: 13, color: "#9A3412", marginBottom: 12 }}>{error}</p>
      )}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: SANS, fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: `0.5px solid ${tk.hairline}` }}>
              {["Email", "Name", "Role", "Status", "Joined", ""].map((h) => (
                <th key={h} style={{ textAlign: "left", padding: "8px 12px 8px 0", color: tk.muted, fontWeight: 500, fontSize: 11, letterSpacing: "0.06em", textTransform: "uppercase" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.user_id} style={{ borderBottom: `0.5px solid ${tk.hairline}` }}>
                <td style={{ padding: "10px 12px 10px 0", color: tk.ink }}>{m.email}</td>
                <td style={{ padding: "10px 12px 10px 0", color: tk.muted }}>{m.display_name ?? "—"}</td>
                <td style={{ padding: "10px 12px 10px 0", color: tk.muted }}>{m.role}</td>
                <td style={{ padding: "10px 12px 10px 0" }}>
                  <span style={{
                    color: m.status === "active" ? "#166534" : m.status === "pending" ? "#92400E" : tk.muted,
                    fontWeight: m.status === "active" ? 500 : 400,
                  }}>
                    {m.status}
                  </span>
                </td>
                <td style={{ padding: "10px 12px 10px 0", color: tk.muted }}>
                  {m.joined_at ? new Date(m.joined_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—"}
                </td>
                <td style={{ padding: "10px 0", whiteSpace: "nowrap" }}>
                  {m.role !== "owner" && (
                    <span style={{ display: "inline-flex", gap: 8 }}>
                      {m.status === "pending" && (
                        <button
                          onClick={() => handleApprove(m.user_id)}
                          disabled={pending === m.user_id}
                          style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12, color: "#166534", textDecoration: "underline", padding: 0 }}
                        >
                          {pending === m.user_id ? "…" : "Approve"}
                        </button>
                      )}
                      {m.status !== "removed" && (
                        confirmRemove === m.user_id ? (
                          <span>
                            <button
                              onClick={() => handleRemove(m.user_id)}
                              disabled={pending === m.user_id}
                              style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12, color: "#9A3412", textDecoration: "underline", padding: 0, marginRight: 6 }}
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => setConfirmRemove(null)}
                              style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12, color: tk.muted, textDecoration: "underline", padding: 0 }}
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            onClick={() => handleRemove(m.user_id)}
                            disabled={pending === m.user_id}
                            style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12, color: tk.muted, textDecoration: "underline", padding: 0 }}
                          >
                            Remove
                          </button>
                        )
                      )}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
