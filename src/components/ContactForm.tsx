"use client";

import { useState } from "react";

const SERIF = `var(--font-lora), 'Charter', 'Iowan Old Style', Palatino, Georgia, serif`;

const tk = {
  ink: "#1A1A1A",
  muted: "#4A453C",
  dim: "#6B6358",
  hairline: "#DDD6C5",
  bg: "#FAF8F3",
  error: "#8B2020",
};

export function ContactForm() {
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(false);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, subject, message }),
      });

      if (res.ok) {
        setSuccess(true);
      } else {
        setError(true);
      }
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <p
        style={{
          fontFamily: SERIF,
          fontSize: 17,
          lineHeight: 1.7,
          color: tk.muted,
          margin: 0,
          paddingTop: 8,
        }}
      >
        Your message has been received. We&rsquo;ll follow up at the email you provided.
      </p>
    );
  }

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontFamily: SERIF,
    fontSize: 14,
    color: tk.dim,
    marginBottom: 6,
    letterSpacing: "0.01em",
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    fontFamily: SERIF,
    fontSize: 16,
    color: tk.ink,
    backgroundColor: tk.bg,
    border: `1px solid ${tk.hairline}`,
    borderRadius: 2,
    padding: "10px 12px",
    outline: "none",
    boxSizing: "border-box",
  };

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 560 }}>
      <div style={{ marginBottom: 22 }}>
        <label htmlFor="contact-email" style={labelStyle}>
          Your email
        </label>
        <input
          id="contact-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={inputStyle}
        />
      </div>

      <div style={{ marginBottom: 22 }}>
        <label htmlFor="contact-subject" style={labelStyle}>
          Subject
        </label>
        <input
          id="contact-subject"
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          required
          style={inputStyle}
        />
      </div>

      <div style={{ marginBottom: 28 }}>
        <label htmlFor="contact-message" style={labelStyle}>
          Message
        </label>
        <textarea
          id="contact-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required
          rows={6}
          style={{ ...inputStyle, resize: "vertical", lineHeight: 1.65 }}
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        style={{
          fontFamily: SERIF,
          fontSize: 15,
          fontWeight: 500,
          color: tk.bg,
          backgroundColor: loading ? tk.dim : tk.ink,
          border: "none",
          borderRadius: 2,
          padding: "11px 28px",
          cursor: loading ? "default" : "pointer",
          letterSpacing: "0.02em",
          transition: "background-color 0.15s ease",
        }}
      >
        {loading ? "Sending…" : "Send Message"}
      </button>

      {error && (
        <p
          style={{
            fontFamily: SERIF,
            fontSize: 14,
            color: tk.error,
            marginTop: 16,
            marginBottom: 0,
            lineHeight: 1.6,
          }}
        >
          Something went wrong. Please try again or email{" "}
          <a
            href="mailto:hello@inkandproof.com"
            style={{ color: tk.error, textDecoration: "underline" }}
          >
            hello@inkandproof.com
          </a>{" "}
          directly.
        </p>
      )}
    </form>
  );
}
