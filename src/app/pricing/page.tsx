export const dynamic = "force-dynamic";

import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getEntitlement } from "@/lib/entitlement";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SERIF, tk } from "@/components/site/tokens";
import { UpgradeButton } from "./UpgradeButton";

export default async function PricingPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let plan = "free";
  let isOrgCovered = false;
  let orgName: string | null = null;

  if (user) {
    const entitlement = await getEntitlement(supabase, user.id);
    plan = entitlement.source === "individual_paid" ? "paid" : "free";
    isOrgCovered = entitlement.source === "organization";
    orgName = entitlement.organization?.name ?? null;
  }

  const freeFeatures = [
    "3 lifetime proofs",
    "All proof tiers",
    "Public proof certificates",
    "Cryptographic verification",
  ];

  const proFeatures = [
    "Unlimited proofs",
    "All proof tiers",
    "Public proof certificates",
    "Cryptographic verification",
    "Priority support",
  ];

  return (
    <div
      style={{
        backgroundColor: tk.bg,
        fontFamily: SERIF,
        color: tk.ink,
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <SiteHeader signedIn={!!user} />

      <main style={{ flex: 1, maxWidth: 880, width: "100%", margin: "0 auto", padding: "72px 32px 88px" }}>
        {/* Heading */}
        <div style={{ textAlign: "center", maxWidth: 520, margin: "0 auto 56px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
              marginBottom: 36,
            }}
          >
            <div style={{ width: 52, height: 0.5, backgroundColor: tk.rule }} />
            <span style={{ fontSize: 11, color: tk.ghost }}>◇</span>
            <div style={{ width: 52, height: 0.5, backgroundColor: tk.rule }} />
          </div>
          <h1
            style={{
              fontFamily: SERIF,
              fontSize: "clamp(2rem, 5vw, 2.6rem)",
              fontWeight: 500,
              letterSpacing: "-0.01em",
              lineHeight: 1.2,
              margin: "0 0 18px",
            }}
          >
            Simple, honest pricing
          </h1>
          <p style={{ fontSize: 16, color: tk.dim, lineHeight: 1.7, margin: 0 }}>
            Every proof is cryptographically signed and publicly verifiable.
            Choose the plan that fits your writing.
          </p>
        </div>

        {/* Plans */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7 w-full max-w-2xl mx-auto">
          {/* Free */}
          <div
            style={{
              border: `0.5px solid ${tk.rule}`,
              borderRadius: 4,
              padding: "34px 32px 30px",
              backgroundColor: tk.paper,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div style={{ marginBottom: 26 }}>
              <p
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: tk.dim,
                  margin: "0 0 14px",
                }}
              >
                Free
              </p>
              <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                <span style={{ fontFamily: SERIF, fontSize: 40, fontWeight: 500, letterSpacing: "-0.02em" }}>$0</span>
                <span style={{ fontSize: 14, color: tk.dim }}>/month</span>
              </div>
            </div>

            <div style={{ height: 0.5, backgroundColor: tk.hairline, marginBottom: 24 }} />

            <ul style={{ listStyle: "none", padding: 0, margin: "0 0 32px", flex: 1, display: "grid", gap: 12 }}>
              {freeFeatures.map((item) => (
                <li key={item} style={{ display: "flex", gap: 10, fontSize: 15.5, lineHeight: 1.55 }}>
                  <span style={{ color: tk.rule, flexShrink: 0 }} aria-hidden="true">—</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {plan === "free" && !isOrgCovered ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "10px 0",
                  fontSize: 11,
                  fontWeight: 500,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  color: tk.dim,
                  border: `0.5px solid ${tk.hairline}`,
                  borderRadius: 3,
                }}
              >
                Current plan
              </div>
            ) : (
              <div style={{ height: 40 }} />
            )}
          </div>

          {/* Pro */}
          <div
            style={{
              border: `1px solid ${tk.ink}`,
              borderRadius: 4,
              padding: "34px 32px 30px",
              backgroundColor: tk.paper,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div style={{ marginBottom: 26 }}>
              <p
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  letterSpacing: "0.2em",
                  textTransform: "uppercase",
                  color: tk.ink,
                  margin: "0 0 14px",
                }}
              >
                Pro
              </p>
              <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                <span style={{ fontFamily: SERIF, fontSize: 40, fontWeight: 500, letterSpacing: "-0.02em" }}>$8</span>
                <span style={{ fontSize: 14, color: tk.dim }}>/month</span>
              </div>
            </div>

            <div style={{ height: 0.5, backgroundColor: tk.hairline, marginBottom: 24 }} />

            <ul style={{ listStyle: "none", padding: 0, margin: "0 0 32px", flex: 1, display: "grid", gap: 12 }}>
              {proFeatures.map((item) => (
                <li key={item} style={{ display: "flex", gap: 10, fontSize: 15.5, lineHeight: 1.55 }}>
                  <span style={{ color: tk.rule, flexShrink: 0 }} aria-hidden="true">—</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            {isOrgCovered ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "10px 0",
                  fontSize: 11,
                  fontWeight: 500,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  color: tk.dim,
                  border: `0.5px solid ${tk.hairline}`,
                  borderRadius: 3,
                }}
              >
                Covered by {orgName ?? "your institution"}
              </div>
            ) : plan === "paid" ? (
              <Link
                href="/account"
                className="site-link"
                style={{
                  display: "block",
                  textAlign: "center",
                  padding: "11px 0",
                  fontFamily: SERIF,
                  fontSize: 15,
                  fontWeight: 500,
                  color: tk.muted,
                  border: `0.5px solid ${tk.rule}`,
                  borderRadius: 3,
                  textDecoration: "none",
                  letterSpacing: "0.02em",
                }}
              >
                Manage subscription
              </Link>
            ) : user ? (
              <UpgradeButton />
            ) : (
              <Link
                href="/auth/sign-up"
                className="site-btn"
                style={{
                  display: "block",
                  textAlign: "center",
                  padding: "11px 0",
                  fontFamily: SERIF,
                  fontSize: 15,
                  fontWeight: 500,
                  backgroundColor: tk.ink,
                  color: tk.bg,
                  borderRadius: 3,
                  textDecoration: "none",
                  letterSpacing: "0.02em",
                }}
              >
                Get started
              </Link>
            )}
          </div>
        </div>

        {/* Organization plans link */}
        <p
          style={{
            marginTop: 48,
            fontSize: 15,
            color: tk.dim,
            textAlign: "center",
            lineHeight: 1.7,
          }}
        >
          For schools, departments, and teams — organization plans cover every
          writer under one bill.{" "}
          <Link
            href="/organizations"
            className="site-link"
            style={{
              color: tk.ink,
              textDecoration: "underline",
              textUnderlineOffset: 3,
              textDecorationColor: tk.rule,
            }}
          >
            Learn more
          </Link>
        </p>
      </main>

      <SiteFooter />
    </div>
  );
}
