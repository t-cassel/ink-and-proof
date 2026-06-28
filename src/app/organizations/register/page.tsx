"use client";

import { useState } from "react";
import Link from "next/link";
import { TOU_VERSION } from "@/lib/org/tou";
import { isPublicEmailProvider } from "@/lib/org/blocklist";

const SERIF = `var(--font-lora), 'Charter', Georgia, serif`;
const SANS = `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;

const tk = {
  bg: "#FAF8F3",
  ink: "#1A1A1A",
  muted: "#4A453C",
  dim: "#6B6358",
  hairline: "#DDD6C5",
};

const orgsEnabled = process.env.NEXT_PUBLIC_ORG_SIGNUPS_ENABLED === "true";
// Matches the default ORG_SELF_SERVE_SEAT_CAP; server validates the real value
const SEAT_CAP = 50;

type FormState = {
  name: string;
  orgType: "school" | "district" | "company";
  primaryDomain: string;
  seats: string;
  billingEmail: string;
  touAccepted: boolean;
};

export default function RegisterOrgPage() {
  const [form, setForm] = useState<FormState>({
    name: "",
    orgType: "school",
    primaryDomain: "",
    seats: "10",
    billingEmail: "",
    touAccepted: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [domainError, setDomainError] = useState<string | null>(null);

  if (!orgsEnabled) {
    return (
      <div style={{ backgroundColor: tk.bg, minHeight: "100vh" }}>
        <NavBar />
        <main style={{ maxWidth: 560, margin: "0 auto", padding: "80px 32px", textAlign: "center" }}>
          <p style={{ fontFamily: SANS, fontSize: 16, color: tk.muted }}>
            Organization plans are coming soon.{" "}
            <a href="mailto:hello@inkandproof.com" style={{ color: tk.ink, textDecoration: "underline" }}>hello@inkandproof.com</a>
          </p>
        </main>
      </div>
    );
  }

  const seatCount = parseInt(form.seats, 10);
  const overCap = !isNaN(seatCount) && seatCount > SEAT_CAP;

  function handleDomainChange(value: string) {
    const d = value.toLowerCase().trim();
    setForm((f) => ({ ...f, primaryDomain: d }));
    if (d && isPublicEmailProvider(d)) {
      setDomainError("That looks like a personal email provider. Please enter your institution's domain.");
    } else {
      setDomainError(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (domainError) return;
    if (!form.touAccepted) {
      setError("You must accept the Enterprise Terms of Use to continue.");
      return;
    }
    if (overCap) {
      setError(`For more than ${SEAT_CAP} seats, please use the invoicing path.`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/org/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          orgType: form.orgType,
          primaryDomain: form.primaryDomain.trim(),
          seats: seatCount,
          billingEmail: form.billingEmail.trim(),
          touVersion: TOU_VERSION,
        }),
      });
      const data = await res.json() as { url?: string; error?: string; code?: string };
      if (!res.ok) {
        if (data.code === "use_invoicing") {
          window.location.href = "/organizations#contact";
          return;
        }
        setError(data.error ?? "Something went wrong.");
      } else if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ backgroundColor: tk.bg, minHeight: "100vh", fontFamily: SERIF, color: tk.ink }}>
      <NavBar />

      <main style={{ maxWidth: 560, margin: "0 auto", padding: "48px 32px 80px" }}>
        <h1 style={{ fontFamily: SERIF, fontSize: 26, fontWeight: 500, margin: "0 0 6px" }}>
          Register your organization
        </h1>
        <p style={{ fontFamily: SANS, fontSize: 14, color: tk.dim, margin: "0 0 36px" }}>
          Already have an account?{" "}
          <Link href="/auth/sign-in" style={{ color: tk.ink, textDecoration: "underline" }}>Sign in</Link>
        </p>

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 20 }}>
          <Field label="Organization name" error={null}>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
              placeholder="Stanford Writing Center"
              style={inputStyle}
            />
          </Field>

          <Field label="Organization type" error={null}>
            <select
              value={form.orgType}
              onChange={(e) => setForm((f) => ({ ...f, orgType: e.target.value as FormState["orgType"] }))}
              style={{ ...inputStyle, cursor: "pointer" }}
            >
              <option value="school">School / University</option>
              <option value="district">School District</option>
              <option value="company">Company / Team</option>
            </select>
          </Field>

          <Field label="Primary domain (e.g. stanford.edu)" error={domainError}>
            <input
              type="text"
              value={form.primaryDomain}
              onChange={(e) => handleDomainChange(e.target.value)}
              required
              placeholder="university.edu"
              style={{ ...inputStyle, borderColor: domainError ? "#F97316" : tk.hairline }}
            />
            <p style={{ fontFamily: SANS, fontSize: 12, color: tk.dim, marginTop: 5 }}>
              Members who sign up with this email domain will be covered automatically after DNS verification.
            </p>
          </Field>

          <Field label={`Seats ${overCap ? `— more than ${SEAT_CAP}? Use invoicing` : ""}`} error={null}>
            <input
              type="number"
              min={1}
              value={form.seats}
              onChange={(e) => setForm((f) => ({ ...f, seats: e.target.value }))}
              required
              style={{ ...inputStyle, borderColor: overCap ? "#F97316" : tk.hairline }}
            />
            {overCap && (
              <p style={{ fontFamily: SANS, fontSize: 12, color: "#92400E", marginTop: 5 }}>
                For more than {SEAT_CAP} seats,{" "}
                <Link href="/organizations#contact" style={{ color: tk.ink, textDecoration: "underline" }}>request invoicing</Link>{" "}
                instead.
              </p>
            )}
          </Field>

          <Field label="Billing email" error={null}>
            <input
              type="email"
              value={form.billingEmail}
              onChange={(e) => setForm((f) => ({ ...f, billingEmail: e.target.value }))}
              required
              placeholder="billing@university.edu"
              style={inputStyle}
            />
          </Field>

          <div style={{ display: "flex", gap: 12, alignItems: "flex-start", paddingTop: 4 }}>
            <input
              id="tou"
              type="checkbox"
              checked={form.touAccepted}
              onChange={(e) => setForm((f) => ({ ...f, touAccepted: e.target.checked }))}
              style={{ marginTop: 2, flexShrink: 0, cursor: "pointer" }}
            />
            <label htmlFor="tou" style={{ fontFamily: SANS, fontSize: 13, color: tk.muted, lineHeight: 1.65, cursor: "pointer" }}>
              I have authority to bind this organization and I have read and agree to the{" "}
              <Link href="/terms/organizations" target="_blank" style={{ color: tk.ink, textDecoration: "underline" }}>
                Enterprise Terms of Use
              </Link>{" "}
              (version {TOU_VERSION}).
            </label>
          </div>

          {error && (
            <p style={{ fontFamily: SANS, fontSize: 13, color: "#9A3412", padding: "10px 14px", background: "#FFF7ED", border: "0.5px solid #FED7AA", borderRadius: 4, margin: 0 }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !form.touAccepted || overCap || !!domainError}
            style={{
              fontFamily: SERIF,
              fontSize: 15,
              fontWeight: 500,
              backgroundColor: (loading || !form.touAccepted || overCap || !!domainError) ? "#888" : tk.ink,
              color: tk.bg,
              padding: "12px 28px",
              borderRadius: 3,
              border: "none",
              cursor: (loading || !form.touAccepted || overCap || !!domainError) ? "default" : "pointer",
              alignSelf: "flex-start",
              transition: "opacity 0.15s ease",
            }}
          >
            {loading ? "Redirecting to payment…" : "Continue to payment"}
          </button>
        </form>
      </main>
    </div>
  );
}

function NavBar() {
  return (
    <header style={{ borderBottom: `0.5px solid ${tk.hairline}`, padding: "0 32px", height: 56, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <Link href="/" style={{ fontFamily: SERIF, fontSize: 16, fontWeight: 500, color: tk.ink, textDecoration: "none" }}>
        Ink &amp; Proof
      </Link>
      <Link href="/organizations" style={{ fontFamily: SANS, fontSize: 13, color: tk.dim, textDecoration: "none" }}>
        Organization plans
      </Link>
    </header>
  );
}

function Field({ label, error, children }: { label: string; error: string | null; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ fontFamily: SANS, fontSize: 13, color: tk.dim, display: "block", marginBottom: 6 }}>{label}</label>
      {children}
      {error && <p style={{ fontFamily: SANS, fontSize: 12, color: "#9A3412", marginTop: 5 }}>{error}</p>}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  fontFamily: SANS,
  fontSize: 14,
  padding: "9px 12px",
  border: `0.5px solid ${tk.hairline}`,
  borderRadius: 4,
  background: "white",
  color: tk.ink,
  boxSizing: "border-box",
  outline: "none",
};
