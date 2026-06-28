import type { Metadata } from "next";
import Link from "next/link";
import { getStripe } from "@/lib/stripe";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Organization Plans — Ink & Proof",
  description: "One bill, every writer. Ink & Proof organization plans for schools, departments, and teams.",
};

const SERIF = `var(--font-lora), 'Charter', 'Iowan Old Style', Palatino, Georgia, serif`;
const SANS = `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;

const tk = {
  bg: "#FAF8F3",
  ink: "#1A1A1A",
  muted: "#4A453C",
  dim: "#6B6358",
  ghost: "#8E867A",
  hairline: "#DDD6C5",
  rule: "#B4AC9A",
};

const orgsEnabled = process.env.NEXT_PUBLIC_ORG_SIGNUPS_ENABLED === "true";

async function getUnitPrice(): Promise<string | null> {
  const priceId = process.env.STRIPE_ORG_PRICE_ID;
  if (!priceId) return null;
  try {
    const price = await getStripe().prices.retrieve(priceId);
    if (price.unit_amount && price.currency) {
      const amount = (price.unit_amount / 100).toFixed(price.unit_amount % 100 === 0 ? 0 : 2);
      const interval = price.recurring?.interval ?? "year";
      return `$${amount} per seat / ${interval}`;
    }
  } catch {
    // If Stripe is unavailable, show nothing rather than wrong price
  }
  return null;
}

export default async function OrganizationsPage() {
  if (!orgsEnabled) {
    return (
      <div style={{ backgroundColor: tk.bg, minHeight: "100vh", fontFamily: SERIF, color: tk.ink }}>
        <Nav />
        <main style={{ maxWidth: 640, margin: "0 auto", padding: "80px 32px", textAlign: "center" }}>
          <p style={{ fontSize: 18, color: tk.muted, lineHeight: 1.7 }}>
            Organization plans are coming soon. Write to{" "}
            <a href="mailto:hello@inkandproof.com" style={{ color: tk.ink, textDecoration: "underline" }}>
              hello@inkandproof.com
            </a>{" "}
            to be notified.
          </p>
        </main>
      </div>
    );
  }

  const unitPrice = await getUnitPrice();

  const SEAT_CAP = parseInt(process.env.ORG_SELF_SERVE_SEAT_CAP ?? "50", 10);

  return (
    <div style={{ backgroundColor: tk.bg, minHeight: "100vh", fontFamily: SERIF, color: tk.ink }}>
      <style dangerouslySetInnerHTML={{ __html: `
        .org-cta-btn { transition: opacity 0.15s ease; }
        .org-cta-btn:hover { opacity: 0.75; }
        .org-nav-link { transition: opacity 0.15s ease; }
        .org-nav-link:hover { opacity: 0.6; }
        summary { list-style: none; }
        summary::-webkit-details-marker { display: none; }
        .faq-icon::before { content: '+'; font-size: 17px; font-weight: 300; }
        details[open] .faq-icon::before { content: '−'; }
      ` }} />

      <Nav />

      {/* ── Hero ── */}
      <section style={{ maxWidth: 680, margin: "0 auto", padding: "72px 32px 80px", textAlign: "center" }}>
        <h1 style={{ fontFamily: SERIF, fontSize: "clamp(2rem, 5vw, 2.8rem)", fontWeight: 500, lineHeight: 1.25, margin: "0 0 24px", letterSpacing: "-0.01em" }}>
          Verified writing for your whole institution
        </h1>
        <p style={{ fontFamily: SANS, fontSize: 17, color: tk.muted, lineHeight: 1.75, maxWidth: 520, margin: "0 auto 40px" }}>
          One bill, every writer. Your organization pays for seats — your members sign up with their institutional email and are covered automatically. No individual payment required.
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/organizations/register" className="org-cta-btn" style={{ fontFamily: SERIF, fontSize: 15, fontWeight: 500, backgroundColor: tk.ink, color: tk.bg, padding: "11px 28px", borderRadius: 3, textDecoration: "none", letterSpacing: "0.02em" }}>
            Register your organization
          </Link>
          <a href="#contact" className="org-cta-btn" style={{ fontFamily: SERIF, fontSize: 15, fontWeight: 500, border: `0.5px solid ${tk.rule}`, color: tk.muted, padding: "11px 28px", borderRadius: 3, textDecoration: "none", letterSpacing: "0.02em" }}>
            Request invoicing
          </a>
        </div>
      </section>

      <div style={{ borderTop: `0.5px solid ${tk.hairline}`, borderBottom: `0.5px solid ${tk.hairline}` }}>
        {/* ── How it works ── */}
        <section style={{ maxWidth: 680, margin: "0 auto", padding: "56px 32px", borderBottom: `0.5px solid ${tk.hairline}` }}>
          <SectionLabel>How it works</SectionLabel>
          <div style={{ display: "grid", gap: 32, marginTop: 32 }}>
            {[
              { n: "1", title: "Register and choose seats", body: "Create an organization account, select a seat count, and pay by card. For larger institutions or purchase-order billing, use the invoicing path instead." },
              { n: "2", title: "Verify your domain", body: "Add a DNS TXT record to prove you control your institutional domain — for example, university.edu. This takes a few minutes and requires access to your DNS settings." },
              { n: "3", title: "Members sign up and are covered", body: `Members visit ${process.env.NEXT_PUBLIC_SITE_URL ?? "inkandproof.com"}/auth/sign-up, create an account with their institutional email, and are automatically covered — no payment, no coupon code.` },
            ].map((step) => (
              <div key={step.n} style={{ display: "flex", gap: 20 }}>
                <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 600, letterSpacing: "0.14em", color: tk.rule, flexShrink: 0, paddingTop: 3 }}>{step.n}</div>
                <div>
                  <p style={{ fontFamily: SERIF, fontSize: 17, fontWeight: 500, margin: "0 0 8px" }}>{step.title}</p>
                  <p style={{ fontFamily: SANS, fontSize: 15, color: tk.muted, lineHeight: 1.72, margin: 0 }}>{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── For whom ── */}
        <section style={{ maxWidth: 680, margin: "0 auto", padding: "56px 32px", borderBottom: `0.5px solid ${tk.hairline}` }}>
          <SectionLabel>Who it is for</SectionLabel>
          <ul style={{ listStyle: "none", padding: 0, margin: "24px 0 0", display: "grid", gap: 10 }}>
            {[
              "Writing programs and departments at colleges and universities",
              "Newsrooms, editorial teams, and student publications",
              "Professional and corporate teams where authorship transparency matters",
              "K–12 schools and districts (see eligibility note below)",
            ].map((item) => (
              <li key={item} style={{ fontFamily: SANS, fontSize: 15, color: tk.muted, lineHeight: 1.6, display: "flex", gap: 10 }}>
                <span style={{ color: tk.rule, flexShrink: 0 }}>—</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Pricing ── */}
        <section style={{ maxWidth: 680, margin: "0 auto", padding: "56px 32px", borderBottom: `0.5px solid ${tk.hairline}` }}>
          <SectionLabel>Pricing</SectionLabel>
          {unitPrice ? (
            <p style={{ fontFamily: SANS, fontSize: 17, color: tk.ink, marginTop: 24, marginBottom: 16 }}>
              {unitPrice}
            </p>
          ) : (
            <p style={{ fontFamily: SANS, fontSize: 15, color: tk.muted, marginTop: 24, marginBottom: 16 }}>
              Contact us for current per-seat pricing.
            </p>
          )}
          <p style={{ fontFamily: SANS, fontSize: 14, color: tk.dim, lineHeight: 1.7, marginBottom: 8 }}>
            Self-serve card checkout for up to {SEAT_CAP} seats. Above that, use the invoicing path — we will send you a Stripe invoice or work with your purchasing office.
          </p>
          <p style={{ fontFamily: SANS, fontSize: 14, color: tk.dim, lineHeight: 1.7 }}>
            Individual members do not need a Pro subscription while their institution&apos;s plan is active. Members who already have a Pro subscription may cancel it.
          </p>

          {/* Simple seat calculator */}
          <SeatCalculator unitPrice={unitPrice} />
        </section>

        {/* ── Honest limits ── */}
        <section style={{ maxWidth: 680, margin: "0 auto", padding: "56px 32px", borderBottom: `0.5px solid ${tk.hairline}` }}>
          <SectionLabel>{"What a Proof is — and isn't"}</SectionLabel>
          <p style={{ fontFamily: SANS, fontSize: 15, color: tk.muted, lineHeight: 1.78, marginTop: 24, marginBottom: 0 }}>
            An Ink & Proof Proof is behavioral signal plus self-disclosure plus cryptographic signing. It records session count, writing duration, edit density, and any AI involvement the author chooses to disclose. It is not AI detection, and it does not prevent a determined bad actor from retyping AI output by hand across multiple sessions. We say this publicly.
          </p>
          <p style={{ fontFamily: SANS, fontSize: 15, color: tk.muted, lineHeight: 1.78, marginTop: 16 }}>
            What it defeats is laziness — and what it builds is something more durable than detection: a public commitment to transparency, backed by a methodology you can read and verify.
          </p>
        </section>

        {/* ── Eligibility ── */}
        <section style={{ maxWidth: 680, margin: "0 auto", padding: "56px 32px", borderBottom: `0.5px solid ${tk.hairline}` }}>
          <SectionLabel>Eligibility</SectionLabel>
          <p style={{ fontFamily: SANS, fontSize: 15, color: tk.muted, lineHeight: 1.78, marginTop: 24 }}>
            Self-serve organization accounts are intended for higher-education and adult (18+) users. Institutions that enable access for minor students are responsible for obtaining all parental or guardian consents required under applicable law, including FERPA, COPPA, and any applicable state statutes. By registering an organization account, the registering administrator represents that their institution has complied or will comply with these requirements before granting access to minor users. See the <Link href="/terms/organizations" style={{ color: tk.ink, textDecoration: "underline" }}>Enterprise Terms of Use</Link>.
          </p>
        </section>

        {/* ── FAQ ── */}
        <section style={{ maxWidth: 680, margin: "0 auto", padding: "56px 32px 64px" }}>
          <SectionLabel>Questions</SectionLabel>
          <div style={{ marginTop: 28 }}>
            {FAQS.map((faq, i) => (
              <details key={i} style={{ borderTop: `0.5px solid ${tk.hairline}` }}>
                <summary style={{ listStyle: "none", cursor: "pointer", padding: "18px 0", display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 20 }}>
                  <span style={{ fontFamily: SANS, fontSize: 15, fontWeight: 500, color: tk.ink, lineHeight: 1.5 }}>{faq.q}</span>
                  <span className="faq-icon" style={{ color: tk.dim, flexShrink: 0, fontWeight: 300, marginTop: 2 }} />
                </summary>
                <div style={{ paddingBottom: 20, fontFamily: SANS, fontSize: 15, lineHeight: 1.75, color: tk.muted }}>{faq.a}</div>
              </details>
            ))}
            <div style={{ borderTop: `0.5px solid ${tk.hairline}` }} />
          </div>
        </section>
      </div>

      {/* ── Contact / invoicing ── */}
      <section id="contact" style={{ maxWidth: 680, margin: "0 auto", padding: "64px 32px 80px" }}>
        <SectionLabel>Request invoicing</SectionLabel>
        <p style={{ fontFamily: SANS, fontSize: 15, color: tk.muted, lineHeight: 1.75, marginTop: 20, marginBottom: 28 }}>
          For more than {SEAT_CAP} seats, or if your institution requires purchase orders or invoice payment, use the form below.
        </p>
        <ContactForm />
      </section>

      {/* Footer */}
      <footer style={{ borderTop: `0.5px solid ${tk.hairline}`, padding: "20px 32px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" as const, gap: 12 }}>
        <span style={{ fontFamily: SANS, fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase" as const, color: tk.dim }}>Ink &amp; Proof</span>
        <nav style={{ display: "flex", gap: 20 }}>
          {[
            { label: "Terms", href: "/terms" },
            { label: "Enterprise Terms", href: "/terms/organizations" },
            { label: "How it works", href: "/how-it-works" },
            { label: "Contact", href: "/contact" },
          ].map((l) => (
            <Link key={l.href} href={l.href} className="org-nav-link" style={{ fontFamily: SANS, fontSize: 13, color: tk.dim, textDecoration: "none" }}>{l.label}</Link>
          ))}
        </nav>
      </footer>
    </div>
  );
}

function Nav() {
  return (
    <header style={{ position: "sticky" as const, top: 0, zIndex: 20, backgroundColor: tk.bg, borderBottom: `0.5px solid ${tk.hairline}`, padding: "0 32px", height: 56, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <Link href="/" style={{ fontFamily: SERIF, fontSize: 16, fontWeight: 500, color: tk.ink, textDecoration: "none", letterSpacing: "0.01em" }}>
        Ink &amp; Proof
      </Link>
      <nav style={{ display: "flex", gap: 24 }}>
        <Link href="/pricing" className="org-nav-link" style={{ fontFamily: SANS, fontSize: 14, color: tk.dim, textDecoration: "none" }}>Pricing</Link>
        <Link href="/auth/sign-in" className="org-nav-link" style={{ fontFamily: SANS, fontSize: 14, color: tk.dim, textDecoration: "none" }}>Sign in</Link>
      </nav>
    </header>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p style={{ fontFamily: SANS, fontSize: 11, fontWeight: 600, letterSpacing: "0.18em", textTransform: "uppercase" as const, color: tk.dim, margin: 0 }}>
      {children}
    </p>
  );
}

function SeatCalculator({ unitPrice }: { unitPrice: string | null }) {
  // Static table since this is a server component — enough for most decisions
  const PRICES = [5, 10, 20, 50];
  if (!unitPrice) return null;
  const match = unitPrice.match(/\$([0-9.]+)\s+per seat/);
  if (!match) return null;
  const perSeat = parseFloat(match[1]);

  return (
    <div style={{ marginTop: 24, border: `0.5px solid ${tk.hairline}`, borderRadius: 6, overflow: "hidden" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: SANS, fontSize: 13 }}>
        <thead>
          <tr style={{ background: "#F0EDE6" }}>
            <th style={{ padding: "8px 16px", textAlign: "left" as const, fontWeight: 600, color: tk.dim, letterSpacing: "0.04em", fontSize: 11, textTransform: "uppercase" as const }}>Seats</th>
            <th style={{ padding: "8px 16px", textAlign: "right" as const, fontWeight: 600, color: tk.dim, letterSpacing: "0.04em", fontSize: 11, textTransform: "uppercase" as const }}>Annual total</th>
          </tr>
        </thead>
        <tbody>
          {PRICES.map((n, i) => (
            <tr key={n} style={{ borderTop: `0.5px solid ${tk.hairline}`, background: i % 2 === 0 ? "transparent" : "#FAFAF8" }}>
              <td style={{ padding: "10px 16px", color: tk.ink }}>{n} seats</td>
              <td style={{ padding: "10px 16px", textAlign: "right" as const, color: tk.ink }}>${(perSeat * n).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}


const FAQS = [
  {
    q: "How does billing work?",
    a: "Your organization is billed annually per seat via Stripe. You can upgrade or downgrade seat count at any time through the Stripe Billing Portal in your admin dashboard. For purchase-order or NET-30 invoicing, use the invoicing contact form.",
  },
  {
    q: "What happens when seats fill?",
    a: "New members from your domain can still sign up for a free Ink & Proof account, but will not be org-covered until you add seats. Existing members retain access. The admin dashboard shows a notice when you reach capacity.",
  },
  {
    q: "Can a member who already has Pro switch to org coverage?",
    a: "Yes. Once their organization's domain is verified and they sign in, they will be covered. They may then cancel their individual Pro subscription from their account page.",
  },
  {
    q: "Who owns the writing?",
    a: "The author does, entirely. Organization accounts do not give administrators access to members' drafts, proofs, or session data. We do not train on writing and do not share it. Public proofs are public by the author's own submission.",
  },
  {
    q: "How does domain verification work?",
    a: "After registering, you'll be given a TXT record to add to your domain's DNS. This proves you control the domain. Once verified, any Ink & Proof signup with that email domain is automatically covered. The record can be removed after verification.",
  },
  {
    q: "How do I remove a member?",
    a: "From the admin dashboard, go to the Members section and click Remove. The member's account is unlinked from your organization and their seat is freed immediately. They retain their proofs and drafts; their plan reverts to free.",
  },
  {
    q: "What is the 'require approval' join mode?",
    a: "In approval mode, members with your institutional domain are queued rather than added automatically. An administrator approves each request from the admin dashboard. Useful when you want tighter control over who accesses the org plan.",
  },
];
