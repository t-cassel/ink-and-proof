import Link from "next/link";
import { SERIF, tk } from "./tokens";

const NAV = [
  { label: "How it works", href: "/how-it-works" },
  { label: "Pricing", href: "/pricing" },
  { label: "For organizations", href: "/organizations" },
  { label: "Changelog", href: "/changelog" },
  { label: "Contact", href: "/contact" },
];

const LEGAL = [
  { label: "Terms", href: "/terms" },
  { label: "Enterprise terms", href: "/terms/organizations" },
  { label: "Sign in", href: "/auth/sign-in" },
];

/**
 * The one public-site footer: brand + navigation + legal + colophon,
 * consolidated into a single block. Replaces the per-page footers and the
 * old global legal-links footer, which used to stack on top of each other.
 */
export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer
      style={{
        backgroundColor: tk.bg,
        borderTop: `0.5px solid ${tk.hairline}`,
        fontFamily: SERIF,
      }}
    >
      <div style={{ maxWidth: 1080, margin: "0 auto", padding: "28px 32px 26px" }}>
        {/* Brand + primary nav */}
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 14,
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 500,
              letterSpacing: "0.2em",
              textTransform: "uppercase",
              color: tk.ink,
            }}
          >
            Ink &amp; Proof
          </span>

          <nav style={{ display: "flex", gap: 22, flexWrap: "wrap" }}>
            {NAV.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="site-link"
                style={{ fontSize: 13, color: tk.dim, textDecoration: "none" }}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Rule */}
        <div
          style={{
            height: 0.5,
            backgroundColor: tk.hairline,
            margin: "20px 0 16px",
          }}
        />

        {/* Legal + colophon */}
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <span style={{ fontSize: 12.5, color: tk.ghost, letterSpacing: "0.01em" }}>
            © {year} Ink &amp; Proof&ensp;·&ensp;
            <span style={{ fontStyle: "italic" }}>Set in Lora.</span>
          </span>

          <nav style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
            {LEGAL.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="site-link"
                style={{ fontSize: 12.5, color: tk.ghost, textDecoration: "none" }}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
