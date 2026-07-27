import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Ink & Proof — Verified Human Writing",
  description:
    "A verified human-writing record for serious writers. Know how your work was made. Let your readers know too.",
};

const SERIF = `var(--font-lora), 'Charter', 'Iowan Old Style', Palatino, Georgia, serif`;

const tk = {
  bg:       "#FAF8F3",
  ink:      "#1A1A1A",
  muted:    "#4A453C",
  dim:      "#6B6358",
  ghost:    "#8E867A",
  hairline: "#DDD6C5",
  rule:     "#B4AC9A",
} as const;

// ─── Copy data ──────────────────────────────────────────────────────────────

const VALUE_PROPS = [
  {
    num: "01",
    title: "The Problem Worth Naming",
    lead: "Authorship has become illegible.",
    body: "Readers can no longer tell how a piece was written — and many have stopped trusting that it matters. That's a problem for writers who take the work seriously. Ink & Proof exists because craft deserves to be legible again.",
  },
  {
    num: "02",
    title: "What Ink & Proof Actually Does",
    lead: "A verified record of how your writing was made.",
    body: "Write in our distraction-free editor. When you're done, generate a Proof — a cryptographically signed credential that captures your sessions, your revision history, and your honest disclosure of any AI involvement. Four tiers, no binary judgment.",
  },
  {
    num: "03",
    title: "Honest by Design",
    lead: "We don't claim to be foolproof. We claim to be transparent.",
    body: "A determined bad actor can retype AI output by hand and pass our behavioral checks. We say so publicly. What the system does defeat is laziness — and what it builds is something more durable than detection: a public commitment, backed by methodology you can read and verify yourself.",
  },
];

const FAQS = [
  {
    q: "Can't someone just retype AI output and pass your checks?",
    a: "Yes. If a writer is patient enough to manually retype AI-generated text across multiple sessions with realistic edit density, our behavioral signals won't catch it. We say this openly. What the system defeats is laziness and carelessness — the vast majority of AI misuse. It doesn't defeat deliberate, patient deception. No credentialing system does.",
  },
  {
    q: "Why do I have to write in your editor? I already have a workflow.",
    a: "Because behavioral signals — session count, revision history, edit density — only exist if we can observe them. An upload of a finished document tells us nothing about how it was made. The editor is the methodology, not a feature.",
  },
  {
    q: "What's the point of the “Human-Directed” tier? Isn't that just admitting you used AI?",
    a: "That's exactly what it is — and that's the point. Readers deserve to know. Writers who collaborate meaningfully with AI and take full editorial responsibility for the result are doing something legitimate. Refusing to credential that work would just push it underground.",
  },
  {
    q: "Who actually checks these stamps? Do readers care?",
    a: "Honest answer: not yet, at scale. Right now the stamp signals something to the readers who are already paying attention to AI provenance — and that audience is growing. The value compounds over time and with adoption.",
  },
  {
    q: "How do I know Ink & Proof won't change the methodology and retroactively change what my old Proofs mean?",
    a: "Every Proof records the methodology version it was certified under. Old Proofs link to the methodology that applied when they were generated. We commit to versioning publicly and never rewriting history.",
  },
  {
    q: "Is my writing stored on your servers? Who owns it?",
    a: "You do, entirely. We store drafts and session metadata to generate the Proof. We don't train on your writing, sell it, or share it. The receipt page publishes only what you explicitly disclose.",
  },
  {
    q: "$8/month for a badge — is that worth it?",
    a: "The free tier includes three Proofs — enough to see whether the credential is worth it to you. Pro is for writers publishing regularly who want an author archive page and unlimited Proofs. Whether it's worth it depends on how much you value the signal — we're not going to oversell that.",
  },
];

// ─── Small shared pieces ─────────────────────────────────────────────────────

function Ornament() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
      }}
    >
      <div style={{ width: 52, height: 0.5, backgroundColor: tk.rule }} />
      <span style={{ fontSize: 11, color: tk.ghost }}>◇</span>
      <div style={{ width: 52, height: 0.5, backgroundColor: tk.rule }} />
    </div>
  );
}

function StartCTA({ large = false }: { large?: boolean }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
      }}
    >
      <Link
        href="/auth/sign-up"
        className="cta-btn"
        style={{
          display: "inline-block",
          fontFamily: SERIF,
          fontSize: large ? 17 : 15,
          fontWeight: 500,
          backgroundColor: tk.ink,
          color: tk.bg,
          padding: large ? "15px 38px" : "12px 28px",
          borderRadius: 3,
          textDecoration: "none",
          letterSpacing: "0.02em",
        }}
      >
        Start writing
      </Link>
      <p
        style={{
          fontSize: 13,
          color: tk.ghost,
          margin: 0,
          letterSpacing: "0.01em",
          fontFamily: SERIF,
        }}
      >
        Free to start. No credit card.
      </p>
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function Home() {
  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
        summary { list-style: none; }
        summary::-webkit-details-marker { display: none; }
        .faq-icon::before { content: '+'; font-size: 17px; font-weight: 300; }
        details[open] .faq-icon::before { content: '−'; }
        .cta-btn { transition: opacity 0.15s ease; }
        .cta-btn:hover { opacity: 0.75; }
        .nav-link { transition: opacity 0.15s ease; }
        .nav-link:hover { opacity: 0.6; }
      `,
        }}
      />

      <div
        style={{
          backgroundColor: tk.bg,
          fontFamily: SERIF,
          color: tk.ink,
          minHeight: "100vh",
        }}
      >

        {/* ── Navigation ────────────────────────────────── */}
        <header
          style={{
            position: "sticky",
            top: 0,
            zIndex: 20,
            backgroundColor: tk.bg,
            borderBottom: `0.5px solid ${tk.hairline}`,
            padding: "0 32px",
            height: 56,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span
            style={{
              fontSize: 12,
              fontWeight: 500,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: tk.ink,
            }}
          >
            Ink &amp; Proof
          </span>

          <nav style={{ display: "flex", alignItems: "center", gap: 28 }}>
            <Link
              href="/auth/sign-in"
              className="nav-link"
              style={{ fontSize: 14, color: tk.dim, textDecoration: "none" }}
            >
              Sign in
            </Link>
            <Link
              href="/auth/sign-up"
              className="cta-btn"
              style={{
                fontSize: 13,
                fontWeight: 500,
                backgroundColor: tk.ink,
                color: tk.bg,
                padding: "8px 18px",
                borderRadius: 3,
                textDecoration: "none",
                letterSpacing: "0.03em",
                fontFamily: SERIF,
              }}
            >
              Start for free
            </Link>
          </nav>
        </header>

        {/* ── Hero ──────────────────────────────────────── */}
        <section
          style={{
            maxWidth: 760,
            margin: "0 auto",
            padding: "80px 32px 96px",
            textAlign: "center",
          }}
        >
          <div style={{ marginBottom: 52 }}>
            <Ornament />
          </div>

          <h1
            className="text-[2.4rem] leading-tight sm:text-5xl lg:text-[3.25rem]"
            style={{
              fontFamily: SERIF,
              fontWeight: 500,
              letterSpacing: "-0.01em",
              margin: 0,
              color: tk.ink,
            }}
          >
            Your writing, verified.{" "}
            <br className="hidden sm:block" />
            <span style={{ color: tk.muted }}>
              So readers know the difference.
            </span>
          </h1>

          <div style={{ marginTop: 52 }}>
            <StartCTA large />
          </div>
        </section>

        {/* ── Value Props ───────────────────────────────── */}
        <div
          style={{
            borderTop: `0.5px solid ${tk.hairline}`,
            borderBottom: `0.5px solid ${tk.hairline}`,
          }}
        >
          {VALUE_PROPS.map((vp, i) => (
            <div
              key={vp.num}
              style={{
                maxWidth: 680,
                margin: "0 auto",
                padding: "64px 32px",
                borderBottom:
                  i < VALUE_PROPS.length - 1
                    ? `0.5px solid ${tk.hairline}`
                    : "none",
              }}
            >
              {/* Section label */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  marginBottom: 28,
                }}
              >
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 500,
                    letterSpacing: "0.16em",
                    color: tk.rule,
                    flexShrink: 0,
                  }}
                >
                  {vp.num}
                </span>
                <div
                  style={{ flex: 1, height: 0.5, backgroundColor: tk.hairline }}
                />
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 500,
                    letterSpacing: "0.18em",
                    textTransform: "uppercase",
                    color: tk.dim,
                    flexShrink: 0,
                  }}
                >
                  {vp.title}
                </span>
              </div>

              {/* Lead */}
              <p
                style={{
                  fontSize: 22,
                  fontStyle: "italic",
                  color: tk.muted,
                  lineHeight: 1.5,
                  margin: "0 0 20px",
                }}
              >
                {vp.lead}
              </p>

              {/* Body */}
              <p
                style={{
                  fontSize: 17,
                  lineHeight: 1.82,
                  color: tk.ink,
                  margin: 0,
                }}
              >
                {vp.body}
              </p>
            </div>
          ))}
        </div>

        {/* ── Mid-page CTA ──────────────────────────────── */}
        <section
          style={{
            maxWidth: 680,
            margin: "0 auto",
            padding: "72px 32px",
            textAlign: "center",
            borderBottom: `0.5px solid ${tk.hairline}`,
          }}
        >
          <StartCTA />
        </section>

        {/* ── FAQ ──────────────────────────────────────── */}
        <section
          style={{
            maxWidth: 680,
            margin: "0 auto",
            padding: "64px 32px 80px",
          }}
        >
          {/* Section heading */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              marginBottom: 40,
            }}
          >
            <div style={{ flex: 1, height: 0.5, backgroundColor: tk.hairline }} />
            <span
              style={{
                fontSize: 11,
                fontWeight: 500,
                letterSpacing: "0.2em",
                textTransform: "uppercase",
                color: tk.dim,
                flexShrink: 0,
              }}
            >
              Questions
            </span>
            <div style={{ flex: 1, height: 0.5, backgroundColor: tk.hairline }} />
          </div>

          {/* Items */}
          <div>
            {FAQS.map((faq, i) => (
              <details
                key={i}
                style={{ borderTop: `0.5px solid ${tk.hairline}` }}
              >
                <summary
                  style={{
                    listStyle: "none",
                    cursor: "pointer",
                    padding: "20px 0",
                    display: "flex",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    gap: 20,
                  }}
                >
                  <span
                    style={{
                      fontSize: 16,
                      fontWeight: 500,
                      color: tk.ink,
                      lineHeight: 1.5,
                    }}
                  >
                    {faq.q}
                  </span>
                  <span
                    className="faq-icon"
                    style={{
                      color: tk.dim,
                      flexShrink: 0,
                      fontWeight: 300,
                      marginTop: 2,
                    }}
                  />
                </summary>

                <div
                  style={{
                    paddingBottom: 24,
                    fontSize: 16,
                    lineHeight: 1.78,
                    color: tk.muted,
                  }}
                >
                  {faq.a}
                </div>
              </details>
            ))}

            {/* Closing rule */}
            <div style={{ borderTop: `0.5px solid ${tk.hairline}` }} />
          </div>
        </section>

        {/* ── Bottom CTA ───────────────────────────────── */}
        <section
          style={{
            textAlign: "center",
            padding: "88px 32px 96px",
            borderTop: `0.5px solid ${tk.hairline}`,
          }}
        >
          <div style={{ marginBottom: 48 }}>
            <Ornament />
          </div>
          <StartCTA large />
        </section>

        {/* ── Footer ───────────────────────────────────── */}
        <footer
          style={{
            borderTop: `0.5px solid ${tk.hairline}`,
            padding: "20px 32px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap" as const,
            gap: 12,
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 500,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: tk.dim,
            }}
          >
            Ink &amp; Proof
          </span>

          <nav style={{ display: "flex", gap: 24 }}>
            {[
              { label: "How it works", href: "/how-it-works" },
              { label: "Pricing", href: "/pricing" },
              { label: "For organizations", href: "/organizations" },
              { label: "Changelog", href: "/changelog" },
              { label: "Contact", href: "/contact" },
              { label: "Sign in", href: "/auth/sign-in" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="nav-link"
                style={{
                  fontSize: 13,
                  color: tk.dim,
                  textDecoration: "none",
                }}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </footer>

      </div>
    </>
  );
}
