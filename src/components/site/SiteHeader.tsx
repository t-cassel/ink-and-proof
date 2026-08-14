import Link from "next/link";
import { Wordmark } from "@/components/Wordmark";
import { SERIF, tk } from "./tokens";

type SiteHeaderProps = {
  /** When true, shows an "Account" link instead of Sign in / Start for free. */
  signedIn?: boolean;
};

/**
 * The one public-site header. Sticky, cream, hairline rule — matches the
 * homepage design language. Every marketing page should render this instead
 * of hand-rolling its own <header>.
 */
export function SiteHeader({ signedIn = false }: SiteHeaderProps) {
  const navLink = {
    fontFamily: SERIF,
    fontSize: 14,
    color: tk.dim,
    textDecoration: "none",
  } as const;

  return (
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
      <Link
        href="/"
        className="site-link"
        style={{ color: tk.ink, textDecoration: "none" }}
        aria-label="Ink & Proof home"
      >
        <Wordmark fontSize={16} />
      </Link>

      <nav style={{ display: "flex", alignItems: "center", gap: 26 }}>
        <Link href="/how-it-works" className="site-link site-nav-wide" style={navLink}>
          How it works
        </Link>
        <Link href="/pricing" className="site-link" style={navLink}>
          Pricing
        </Link>
        <Link href="/organizations" className="site-link site-nav-wide" style={navLink}>
          For organizations
        </Link>

        {signedIn ? (
          <Link href="/account" className="site-link" style={navLink}>
            Account
          </Link>
        ) : (
          <>
            <Link href="/auth/sign-in" className="site-link" style={navLink}>
              Sign in
            </Link>
            <Link
              href="/auth/sign-up"
              className="site-btn"
              style={{
                fontFamily: SERIF,
                fontSize: 13,
                fontWeight: 500,
                backgroundColor: tk.ink,
                color: tk.bg,
                padding: "8px 18px",
                borderRadius: 3,
                textDecoration: "none",
                letterSpacing: "0.03em",
              }}
            >
              Start for free
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
