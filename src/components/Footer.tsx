import Link from "next/link";

const SANS = `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;

export function Footer() {
  return (
    <footer
      style={{
        borderTop: "0.5px solid #DDD6C5",
        padding: "18px 32px",
        textAlign: "center",
      }}
    >
      <nav style={{ display: "inline-flex", gap: 24, flexWrap: "wrap", justifyContent: "center" }}>
        {[
          { label: "Contact", href: "/contact" },
          { label: "How It Works", href: "/how-it-works" },
          { label: "For Organizations", href: "/organizations" },
          { label: "Changelog", href: "/changelog" },
          { label: "Terms", href: "/terms" },
          { label: "Enterprise Terms", href: "/terms/organizations" },
        ].map((link) => (
          <Link
            key={link.href}
            href={link.href}
            style={{
              fontFamily: SANS,
              fontSize: 12,
              color: "#6B6358",
              textDecoration: "none",
              letterSpacing: "0.01em",
            }}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
