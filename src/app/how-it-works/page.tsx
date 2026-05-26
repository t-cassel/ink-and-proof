import type { Metadata } from "next";
import Link from "next/link";
import { TableOfContents } from "./TableOfContents";
import styles from "./how-it-works.module.css";
import { AppHeader } from "@/components/AppHeader";

export const metadata: Metadata = {
  title: "How It Works — Ink & Proof",
  description:
    "The Ink & Proof methodology for verifying human authorship and monitoring AI use in writing.",
};

const SERIF = `var(--font-lora), 'Charter', 'Iowan Old Style', Palatino, Georgia, serif`;
const SANS = `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;

const tk = {
  bg: "#FAF8F3",
  primary: "#1A1A1A",
  muted: "#4A453C",
  muted2: "#6B6358",
  hairline: "#DDD6C5",
  accent: "#B4AC9A",
};

const tiers = [
  {
    id: "tier-hand",
    name: "Written by Hand",
    description:
      "Composed in the Ink & Proof editor. No AI assistance used during drafting, research, or editing.",
    note: "The lack of AI use in research is self-declared by the author, as it cannot be reasonably observed by an application, or could otherwise be circumvented in a multitude of ways.",
    example:
      "A personal essay drawn entirely from memory and lived experience, researched through books and interviews with no AI involvement.",
  },
  {
    id: "tier-research",
    name: "Written by Hand, AI-Assisted Research",
    description:
      "Composed in the editor. AI was used for research, fact-checking, or source-gathering; no AI-generated text appears in the final work.",
    example:
      "An analysis of Fed policy, where a writer used AI to summarize recent FOMC transcripts, but wrote every sentence themselves.",
  },
  {
    id: "tier-editing",
    name: "Written by Hand, AI-Assisted Editing",
    description:
      "Composed in the editor. AI was used for copyediting, grammar, or structural feedback on the author's own draft; no AI-generated text appears in the final work.",
    example:
      "A finished draft run through AI to catch grammatical inconsistencies and tighten passive constructions, but the ideas and prose are entirely the author's.",
  },
  {
    id: "tier-directed",
    name: "Human-Directed",
    description:
      "AI was used substantially in drafting. The author made meaningful editorial choices throughout, directed the structure and argument, and takes full authorial responsibility for the finished work.",
    example:
      "A writer prompted their LLM of choice to draft three sections on a topic they know well, rewrote substantially for voice and argument, cut two sections entirely, added an original conclusion.",
  },
];

const observations = [
  {
    label: "Session behavior",
    detail:
      "Number of distinct writing sessions, duration of each session, total cumulative writing time across all sessions.",
  },
  {
    label: "Word count evolution",
    detail:
      "Word count at the start and end of each session, growth trajectory over time—did the piece build gradually, or appear fully-formed?",
  },
  {
    label: "Edit density",
    detail:
      "Characters added vs. deleted across the draft's lifetime, ratio of deletions to final word count. Real writing involves meaningful revision; pasted text doesn't.",
  },
  {
    label: "Paste events",
    detail:
      "Size of each paste action in characters, whether any single paste exceeds 20% of the final word count (flagged as anomalous).",
  },
  {
    label: "Snapshots",
    detail:
      "Full content captures every 5 minutes per session, stored as an audit trail.",
  },
];

export default function HowItWorksPage() {
  return (
    <>
      <AppHeader />
      <div style={{ minHeight: "100vh", backgroundColor: tk.bg, color: tk.primary }}>
      {/* Header strip */}
      <header style={{ borderBottom: `0.5px solid ${tk.hairline}` }}>
        <div
          style={{
            maxWidth: 960,
            margin: "0 auto",
            padding: "14px 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Link
            href="/"
            style={{
              fontFamily: SANS,
              fontSize: 11,
              fontWeight: 500,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: tk.primary,
              textDecoration: "none",
            }}
          >
            Ink &amp; Proof
          </Link>
        </div>
      </header>

      {/* Page title */}
      <div
        style={{
          maxWidth: 960,
          margin: "0 auto",
          padding: "48px 24px 0",
        }}
      >
        <p
          style={{
            fontFamily: SANS,
            fontSize: 11,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: tk.muted2,
            marginBottom: 14,
          }}
        >
          Methodology
        </p>
        <h1
          style={{
            fontFamily: SANS,
            fontSize: "clamp(26px, 4vw, 38px)",
            fontWeight: 600,
            letterSpacing: "-0.02em",
            lineHeight: 1.15,
            color: tk.primary,
            margin: "0 0 32px",
            maxWidth: 480,
          }}
        >
          Ink &amp; Proof Methodology
        </h1>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 40, height: "0.5px", backgroundColor: tk.accent }} />
          <span style={{ fontSize: 10, color: "#8E867A" }}>◇</span>
          <div style={{ width: 40, height: "0.5px", backgroundColor: tk.accent }} />
        </div>
      </div>

      {/* Two-column layout */}
      <div className={styles.layout}>
        {/* Article */}
        <article
          style={{
            fontFamily: SERIF,
            fontSize: 17.5,
            lineHeight: 1.78,
            color: tk.primary,
          }}
        >
          {/* ── Introduction ── */}
          <section id="introduction" style={{ marginBottom: "3.5rem" }}>
            <p className={styles.dropCap} style={{ marginBottom: "1.4rem" }}>
              AI has many wonderful capabilities, and I have no doubt that only a fraction of
              them have yet to be discovered. Universally, however, we innately distrust art or
              craft that&rsquo;s made by a machine. There needs to be in each some semblance of
              the human spirit&mdash;whether we&rsquo;re reading an article, listening to a song,
              or looking at a painting, we want to know that whoever, or whatever, is on the
              other side of that creation knew the same highs and lows of existence as we do,
              otherwise there is something within us, perhaps our soul, that prevents us from
              forming a bond with that creation, or be moved by it.
            </p>
            <p style={{ marginBottom: 0 }}>
              In steps Ink &amp; Proof to reassure readers that the stamped piece of writing
              they&rsquo;re about to read is verifiably from a human, and to let them know that
              if AI was used, to what capacity. The four tiers below exist with their own
              easily-identifiable stamp, instantly passing along to a reader the knowledge of if
              and how AI was used in the creation of the piece they&rsquo;re about to read.
            </p>
          </section>

          {/* ── The Four Tiers ── */}
          <section id="tiers" style={{ marginBottom: "3.5rem" }}>
            <h2 className={styles.sectionHeading}>The Four Tiers</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
              {tiers.map((tier) => (
                <div
                  key={tier.id}
                  style={{
                    borderLeft: `2px solid ${tk.hairline}`,
                    paddingLeft: "1.25rem",
                  }}
                >
                  <p
                    style={{
                      fontFamily: SANS,
                      fontSize: 13,
                      fontWeight: 600,
                      letterSpacing: "0.02em",
                      color: tk.primary,
                      marginBottom: "0.55rem",
                    }}
                  >
                    {tier.name}
                  </p>
                  <p style={{ fontSize: 16.5, marginBottom: "0.6rem" }}>
                    {tier.description}
                    {tier.note && (
                      <span style={{ color: tk.muted, fontStyle: "italic" }}>
                        {" "}
                        (Note: {tier.note})
                      </span>
                    )}
                  </p>
                  <p
                    style={{
                      fontSize: 15,
                      fontStyle: "italic",
                      color: tk.muted2,
                      margin: 0,
                    }}
                  >
                    Ex: {tier.example}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* ── What Ink & Proof Is Not ── */}
          <section id="limitations" style={{ marginBottom: "3.5rem" }}>
            <h2 className={styles.sectionHeading}>What Ink &amp; Proof Is Not</h2>
            <p style={{ marginBottom: "1.4rem" }}>
              What Ink &amp; Proof is not is a 100% guarantee of accuracy in AI use assessment.
              We&rsquo;ve taken every reasonable measure to monitor a writer&rsquo;s work in the
              hopes of passing along an honest report of their AI use to the reader, but we fully
              acknowledge that there are loopholes that could be leveraged by a determined writer
              that could disguise, even to us, the extent of their use of AI-generated content.
              We take this misuse seriously, and make one of our primary focuses ensuring that
              this inauthentic use of our product is as inconvenient and disruptive to a
              writer&rsquo;s workflow as possible. To help discourage this kind of
              misrepresentation, writers that utilize Ink &amp; Proof, in addition to writing in
              our monitored editor, must verify their identity, and are notified upon registration
              that if they&rsquo;re found to be circumventing our policy and terms of use
              they&rsquo;ll have their previous stamps of approval tagged and be publicly
              blacklisted from using our products in the future.
            </p>
            <p style={{ marginBottom: 0 }}>
              The stamp isn&rsquo;t &ldquo;proof of no AI.&rdquo; It&rsquo;s friction plus a
              public commitment. Friction matters because most AI &ldquo;cheating&rdquo; in
              writing isn&rsquo;t adversarial&mdash;it&rsquo;s lazy. The median writer cobbling
              their Substack post together in 20 minutes with ChatGPT isn&rsquo;t going to retype
              2,000 words of AI output across three sessions over two days with realistic edit
              density just to earn a badge. The cost of cheating exceeds the cost of just
              writing.
            </p>
          </section>

          {/* ── What We Observe ── */}
          <section id="what-we-observe" style={{ marginBottom: "3.5rem" }}>
            <h2 className={styles.sectionHeading}>What We Observe</h2>
            <ul
              style={{
                listStyle: "none",
                padding: 0,
                margin: 0,
                display: "flex",
                flexDirection: "column",
                gap: "1.1rem",
              }}
            >
              {observations.map((item) => (
                <li
                  key={item.label}
                  style={{
                    borderLeft: `0.5px solid ${tk.accent}`,
                    paddingLeft: "1rem",
                  }}
                >
                  <span
                    style={{
                      fontFamily: SANS,
                      fontSize: 13,
                      fontWeight: 600,
                      color: tk.primary,
                    }}
                  >
                    {item.label}
                  </span>
                  <span style={{ fontSize: 16.5, color: tk.muted }}>
                    {" "}
                    &mdash; {item.detail}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          {/* ── Behavioral Thresholds ── */}
          <section id="thresholds" style={{ marginBottom: "3.5rem" }}>
            <h2 className={styles.sectionHeading}>Behavioral Thresholds</h2>
            <p
              style={{
                fontStyle: "italic",
                color: tk.muted2,
                fontSize: 15.5,
                marginBottom: "1.25rem",
              }}
            >
              The following thresholds apply to the top three tiers and are published openly:
            </p>
            <ul
              style={{
                listStyle: "none",
                padding: 0,
                margin: "0 0 1.5rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.65rem",
              }}
            >
              {[
                "Minimum 2 distinct sessions",
                "At least 10 minutes of writing time per 500 words of output",
                "Edit density ≥ 15% (deletions ÷ final word count)",
                "No single paste event > 20% of final word count",
              ].map((item, i) => (
                <li
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.75rem",
                    fontSize: 16.5,
                  }}
                >
                  <span
                    style={{
                      color: tk.accent,
                      flexShrink: 0,
                      marginTop: "0.22em",
                      fontSize: 8,
                    }}
                  >
                    ◆
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p
              style={{
                fontSize: 15.5,
                fontStyle: "italic",
                color: tk.muted,
                marginBottom: "1.1rem",
              }}
            >
              What it does not observe: anything outside of the editor&mdash;browser tabs,
              external tools, voice dictation apps, or a writer re-typing AI-generated text by
              hand.
            </p>
            <p style={{ fontSize: 16, color: tk.muted, margin: 0 }}>
              Everything above is supplemented by the author&rsquo;s self-declaration via the
              disclosure dialog, and the resulting proof object is cryptographically signed so
              the record can&rsquo;t be altered after the fact.
            </p>
          </section>

          {/* ── The Threat Model ── */}
          <section id="threat-model" style={{ marginBottom: "3.5rem" }}>
            <h2 className={styles.sectionHeading}>The Threat Model</h2>
            <p
              style={{
                fontStyle: "italic",
                color: tk.muted2,
                fontSize: 15.5,
                marginBottom: "1.5rem",
              }}
            >
              What kinds of cheating the system defeats and what kinds it doesn&rsquo;t.
            </p>
            <div className={styles.threatGrid}>
              <div>
                <p
                  style={{
                    fontFamily: SANS,
                    fontSize: 11,
                    fontWeight: 600,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    color: "#4A7A4A",
                    marginBottom: "0.85rem",
                  }}
                >
                  Will Catch
                </p>
                <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {[
                    "Bulk-pasting of AI-generated text into the editor",
                    "Single-session, no-revision “dumps” (fails session count and edit density checks)",
                    "Fast, unrevised drafts relative to word count (fails time-per-word threshold)",
                  ].map((item, i) => (
                    <li
                      key={i}
                      style={{
                        fontSize: 15.5,
                        color: tk.muted,
                        borderLeft: "2px solid #4A7A4A33",
                        paddingLeft: "0.9rem",
                        marginBottom: "0.75rem",
                      }}
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p
                  style={{
                    fontFamily: SANS,
                    fontSize: 11,
                    fontWeight: 600,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                    color: "#9A4A3A",
                    marginBottom: "0.85rem",
                  }}
                >
                  Will Not Catch
                </p>
                <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                  {[
                    "Retyping AI output manually (passes all behavioral checks)",
                    "AI research conducted in another tab, then written from memory",
                    "Light AI assistance the author simply doesn’t disclose",
                  ].map((item, i) => (
                    <li
                      key={i}
                      style={{
                        fontSize: 15.5,
                        color: tk.muted,
                        borderLeft: "2px solid #9A4A3A33",
                        paddingLeft: "0.9rem",
                        marginBottom: "0.75rem",
                      }}
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p style={{ fontStyle: "italic", color: tk.muted, fontSize: 16, margin: 0 }}>
              The system defeats laziness and carelessness. It doesn&rsquo;t defeat deliberate,
              patient deception.
            </p>
          </section>

          {/* ── Why We Have a Human-Directed Tier ── */}
          <section id="human-directed" style={{ marginBottom: "3.5rem" }}>
            <h2 className={styles.sectionHeading}>
              Why We Have a Human-Directed Tier
            </h2>
            <p style={{ marginBottom: "1.4rem" }}>
              Ink &amp; Proof is not anti-AI, and we acknowledge that in certain circumstances
              AI-generated output (with human review) might be useful&mdash;providing simple
              instructions to include in a product guide, succinctly summarizing something
              complex, and so on. We&rsquo;d be dismayed to find out that our favorite novel was
              written by AI; the instructions to our TV remote? We likely wouldn&rsquo;t care.
            </p>
            <p style={{ marginBottom: 0 }}>
              We don&rsquo;t want to exclude or vilify this kind of work. We simply want the
              reader to be fully aware that AI was leveraged in the actual crafting of the text
              they&rsquo;re about to read.
            </p>
          </section>

          {/* ── A Commitment ── */}
          <section id="commitment">
            <h2 className={styles.sectionHeading}>A Commitment</h2>
            <p style={{ marginBottom: "1.4rem" }}>
              When we update the methodology, we version it publicly, and old Proofs link to the
              methodology version they were certified under.
            </p>
            <p style={{ marginBottom: 0 }}>
              We remain committed to the integrity of every stamp&mdash;continually exploring new
              verification methods and writer monitoring tools to ensure that an Ink &amp; Proof
              stamp carries the strongest attestation that technology and honest methodology can
              reasonably provide.
            </p>
          </section>
        </article>

        {/* Sticky sidebar */}
        <aside className={styles.sidebar}>
          <TableOfContents />
        </aside>
      </div>

      {/* Version footer */}
      <footer style={{ borderTop: `0.5px solid ${tk.hairline}` }}>
        <div
          style={{
            maxWidth: 960,
            margin: "0 auto",
            padding: "20px 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <p
            style={{
              fontFamily: SANS,
              fontSize: 12,
              color: tk.muted2,
              margin: 0,
            }}
          >
            Methodology version 1.0 &mdash; published May 16, 2026
          </p>
          <Link
            href="/"
            style={{
              fontFamily: SANS,
              fontSize: 11,
              letterSpacing: "0.12em",
              color: tk.muted2,
              textDecoration: "none",
            }}
          >
            ← Ink &amp; Proof
          </Link>
        </div>
      </footer>
    </div>
    </>
  );
}
