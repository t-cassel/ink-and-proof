"use client";

import { useState } from "react";

const SERIF = `var(--font-lora), 'Charter', Georgia, serif`;
const SANS = `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;

const tk = {
  bg: "#FAF8F3",
  ink: "#1A1A1A",
  muted: "#4A453C",
  dim: "#6B6358",
  hairline: "#DDD6C5",
};

export function ContactForm() {
  const [fields, setFields] = useState({ name: "", primaryDomain: "", seats: "", contactEmail: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/org/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, seats: parseInt(fields.seats, 10) || undefined }),
      });
      const data = await res.json() as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
      } else {
        setSent(true);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function set(key: keyof typeof fields) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setFields((f) => ({ ...f, [key]: e.target.value }));
  }

  if (sent) {
    return (
      <p style={{ fontFamily: SANS, fontSize: 15, color: "#166534", padding: "14px 16px", background: "#F0FDF4", border: "0.5px solid #BBF7D0", borderRadius: 4 }}>
        Request received. We will be in touch within a few business days.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ display: "grid", gap: 16 }}>
      <CF label="Organization name" name="name" value={fields.name} onChange={set("name")} required />
      <CF label="Primary domain (e.g. university.edu)" name="primaryDomain" value={fields.primaryDomain} onChange={set("primaryDomain")} required />
      <CF label="Estimated seats" name="seats" type="number" placeholder="100" value={fields.seats} onChange={set("seats")} />
      <CF label="Your contact email" name="contactEmail" type="email" value={fields.contactEmail} onChange={set("contactEmail")} required />
      <div>
        <label style={{ fontFamily: SANS, fontSize: 13, color: tk.dim, display: "block", marginBottom: 6 }}>Message (optional)</label>
        <textarea name="message" rows={4} value={fields.message} onChange={set("message")} style={{ width: "100%", fontFamily: SANS, fontSize: 13, padding: "8px 12px", border: `0.5px solid ${tk.hairline}`, borderRadius: 4, background: "white", color: tk.ink, resize: "vertical", boxSizing: "border-box" }} />
      </div>
      {error && <p style={{ fontFamily: SANS, fontSize: 13, color: "#9A3412", margin: 0 }}>{error}</p>}
      <button
        type="submit"
        disabled={loading}
        style={{ fontFamily: SERIF, fontSize: 15, fontWeight: 500, backgroundColor: tk.ink, color: tk.bg, padding: "11px 28px", borderRadius: 3, border: "none", cursor: loading ? "default" : "pointer", alignSelf: "flex-start" }}
      >
        {loading ? "Sending…" : "Send request"}
      </button>
    </form>
  );
}

function CF({ label, name, value, onChange, required, type = "text", placeholder }: {
  label: string; name: string; value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  required?: boolean; type?: string; placeholder?: string;
}) {
  return (
    <div>
      <label htmlFor={name} style={{ fontFamily: SANS, fontSize: 13, color: tk.dim, display: "block", marginBottom: 6 }}>{label}</label>
      <input id={name} name={name} type={type} value={value} onChange={onChange} required={required} placeholder={placeholder}
        style={{ width: "100%", fontFamily: SANS, fontSize: 13, padding: "8px 12px", border: `0.5px solid ${tk.hairline}`, borderRadius: 4, background: "white", color: tk.ink, boxSizing: "border-box" }} />
    </div>
  );
}
