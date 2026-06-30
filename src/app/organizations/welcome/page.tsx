export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { getStripe } from "@/lib/stripe";
import { fulfillOrgCheckout } from "@/lib/org/fulfill";

const SERIF = `var(--font-lora), 'Charter', Georgia, serif`;
const SANS = `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;

const tk = {
  bg: "#FAF8F3",
  ink: "#1A1A1A",
  muted: "#4A453C",
  dim: "#6B6358",
  hairline: "#DDD6C5",
};

export default async function OrgWelcomePage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const sessionId = typeof searchParams.session_id === "string" ? searchParams.session_id : null;
  if (!sessionId) redirect("/organizations");

  let slug: string | null = null;
  let paid = false;

  try {
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    paid = session.payment_status === "paid" || session.status === "complete";
    if (paid) {
      // Idempotent: creates the org if the webhook hasn't already.
      const result = await fulfillOrgCheckout(session);
      slug = result?.slug ?? null;
    }
  } catch (err) {
    console.error("[organizations/welcome] fulfillment error:", err);
  }

  // redirect() throws internally, so it must live outside the try/catch above.
  if (slug) {
    redirect(`/org/${slug}/admin?welcome=1`);
  }

  const message = paid
    ? "Your payment went through and we're finishing your organization setup. This usually takes only a moment."
    : "It looks like the payment wasn't completed, so no organization was created and nothing was charged.";

  return (
    <div style={{ backgroundColor: tk.bg, minHeight: "100vh", fontFamily: SERIF, color: tk.ink }}>
      <header style={{ borderBottom: `0.5px solid ${tk.hairline}`, padding: "0 32px", height: 56, display: "flex", alignItems: "center" }}>
        <Link href="/" style={{ fontFamily: SERIF, fontSize: 16, fontWeight: 500, color: tk.ink, textDecoration: "none" }}>
          Ink &amp; Proof
        </Link>
      </header>

      <main style={{ maxWidth: 520, margin: "0 auto", padding: "80px 32px", textAlign: "center" }}>
        <h1 style={{ fontFamily: SERIF, fontSize: 24, fontWeight: 500, margin: "0 0 16px" }}>
          {paid ? "Almost ready" : "Checkout not completed"}
        </h1>
        <p style={{ fontFamily: SANS, fontSize: 15, color: tk.muted, lineHeight: 1.7, margin: "0 0 28px" }}>
          {message}
        </p>

        {paid ? (
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Link
              href={`/organizations/welcome?session_id=${encodeURIComponent(sessionId!)}`}
              style={{ fontFamily: SERIF, fontSize: 15, fontWeight: 500, backgroundColor: tk.ink, color: tk.bg, padding: "11px 24px", borderRadius: 3, textDecoration: "none" }}
            >
              Refresh
            </Link>
            <Link
              href="/account"
              style={{ fontFamily: SERIF, fontSize: 15, fontWeight: 500, border: `0.5px solid ${tk.hairline}`, color: tk.muted, padding: "11px 24px", borderRadius: 3, textDecoration: "none" }}
            >
              Go to account
            </Link>
          </div>
        ) : (
          <Link
            href="/organizations/register"
            style={{ fontFamily: SERIF, fontSize: 15, fontWeight: 500, backgroundColor: tk.ink, color: tk.bg, padding: "11px 24px", borderRadius: 3, textDecoration: "none" }}
          >
            Return to registration
          </Link>
        )}

        <p style={{ fontFamily: SANS, fontSize: 13, color: tk.dim, lineHeight: 1.7, marginTop: 32 }}>
          If this doesn&apos;t resolve, write to{" "}
          <a href="mailto:hello@inkandproof.com" style={{ color: tk.ink, textDecoration: "underline" }}>
            hello@inkandproof.com
          </a>{" "}
          and we&apos;ll sort it out.
        </p>
      </main>
    </div>
  );
}
