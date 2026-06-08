import type { Metadata } from "next";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { CHANGELOG } from "@/lib/changelog";
import type { ChangeType } from "@/lib/changelog";

export const metadata: Metadata = {
  title: "Changelog — Ink & Proof",
  description:
    "A complete record of updates and improvements to Ink & Proof, versioned and public.",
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

function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function BadgeLabel({ type }: { type: ChangeType }) {
  const base = {
    fontFamily: SANS,
    fontSize: 9,
    fontWeight: 600,
    letterSpacing: "0.1em",
    textTransform: "uppercase" as const,
    padding: "2px 6px",
    borderRadius: 2,
    display: "inline-block",
    flexShrink: 0,
    marginTop: 2,
  };

  const variants: Record<ChangeType, React.CSSProperties> = {
    feature: { ...base, backgroundColor: tk.primary, color: tk.bg },
    improvement: {
      ...base,
      backgroundColor: "transparent",
      color: tk.primary,
      border: `1px solid ${tk.primary}`,
    },
    fix: { ...base, backgroundColor: "#E8E4DC", color: tk.muted },
    methodology: { ...base, backgroundColor: tk.accent, color: tk.primary },
  };

  return <span style={variants[type]}>{type}</span>;
}

export default function ChangelogPage() {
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
            maxWidth: 680,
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
            Product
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
            }}
          >
            Changelog
          </h1>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 48,
            }}
          >
            <div style={{ width: 40, height: "0.5px", backgroundColor: tk.accent }} />
            <span style={{ fontSize: 10, color: "#8E867A" }}>◇</span>
            <div style={{ width: 40, height: "0.5px", backgroundColor: tk.accent }} />
          </div>

          {/* Versioning note */}
          <p
            style={{
              fontFamily: SERIF,
              fontSize: 15.5,
              fontStyle: "italic",
              color: tk.muted2,
              lineHeight: 1.7,
              margin: "0 0 56px",
            }}
          >
            This page is updated with every product release. Versioning follows semantic
            convention: major releases reflect methodology changes, minor releases introduce new
            features, patches address fixes and improvements.
          </p>
        </div>

        {/* Changelog entries */}
        <div
          style={{
            maxWidth: 680,
            margin: "0 auto",
            padding: "0 24px 80px",
          }}
        >
          {CHANGELOG.map((entry, index) => (
            <div key={entry.version}>

              {/* Version + date label */}
              <p
                style={{
                  fontFamily: SANS,
                  fontSize: 11,
                  letterSpacing: "0.14em",
                  textTransform: "uppercase",
                  color: tk.muted2,
                  margin: "0 0 10px",
                }}
              >
                v{entry.version} &mdash; {formatDate(entry.date)}
              </p>

              {/* Release title — sectionHeading style */}
              <h2
                style={{
                  fontFamily: SANS,
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  color: tk.muted2,
                  marginTop: 0,
                  marginBottom: "1.5rem",
                }}
              >
                {entry.title}
              </h2>

              {/* Optional summary */}
              {entry.summary && (
                <p
                  style={{
                    fontFamily: SERIF,
                    fontSize: 17,
                    fontStyle: "italic",
                    color: tk.muted,
                    lineHeight: 1.72,
                    margin: "0 0 1.5rem",
                  }}
                >
                  {entry.summary}
                </p>
              )}

              {/* Changes list */}
              <ul
                style={{
                  listStyle: "none",
                  padding: 0,
                  margin: "0 0 0.5rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.85rem",
                }}
              >
                {entry.changes.map((change, i) => (
                  <li
                    key={i}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                    }}
                  >
                    <BadgeLabel type={change.type} />
                    <span
                      style={{
                        fontFamily: SERIF,
                        fontSize: 16,
                        lineHeight: 1.72,
                        color: tk.primary,
                      }}
                    >
                      {change.description}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Divider between entries */}
              {index < CHANGELOG.length - 1 && (
                <div
                  style={{
                    borderTop: `0.5px solid ${tk.hairline}`,
                    margin: "2.5rem 0",
                  }}
                />
              )}
            </div>
          ))}
        </div>

        {/* Footer */}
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
              Updated with every release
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
