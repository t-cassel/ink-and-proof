export const dynamic = "force-dynamic";

import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getEntitlement } from "@/lib/entitlement";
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
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border px-8 py-5 flex items-center justify-between">
        <Link
          href={user ? "/drafts" : "/"}
          className="text-xl font-semibold tracking-tight"
          style={{ fontFamily: "var(--font-lora), Georgia, serif" }}
        >
          Ink & Proof
        </Link>
        {user ? (
          <Link
            href="/account"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Account
          </Link>
        ) : (
          <Link
            href="/auth/sign-in"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Sign in
          </Link>
        )}
      </header>

      <main className="flex-1 flex flex-col items-center px-8 py-16">
        <div className="text-center mb-12 max-w-md">
          <h1
            className="text-3xl font-semibold tracking-tight mb-3"
            style={{ fontFamily: "var(--font-lora), Georgia, serif" }}
          >
            Simple, honest pricing
          </h1>
          <p className="text-sm text-muted-foreground">
            Every proof is cryptographically signed and publicly verifiable. Choose the plan that fits your writing.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-2xl">
          {/* Free */}
          <div className="border border-border rounded-lg p-8 flex flex-col">
            <div className="mb-6">
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Free</p>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-bold tracking-tight">$0</span>
                <span className="text-sm text-muted-foreground">/month</span>
              </div>
            </div>
            <ul className="space-y-3 flex-1 mb-8 text-sm">
              {freeFeatures.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-muted-foreground select-none mt-0.5">—</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            {(plan === "free" && !isOrgCovered) ? (
              <div className="w-full text-center py-2 text-xs text-muted-foreground border border-border rounded-md">
                Current plan
              </div>
            ) : (
              <div className="h-9" />
            )}
          </div>

          {/* Pro */}
          <div className="border-2 border-foreground rounded-lg p-8 flex flex-col">
            <div className="mb-6">
              <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Pro</p>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-bold tracking-tight">$8</span>
                <span className="text-sm text-muted-foreground">/month</span>
              </div>
            </div>
            <ul className="space-y-3 flex-1 mb-8 text-sm">
              {proFeatures.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="select-none mt-0.5">—</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            {isOrgCovered ? (
              <div className="w-full text-center py-2 text-xs text-muted-foreground border border-border rounded-md">
                Covered by {orgName ?? "your institution"}
              </div>
            ) : plan === "paid" ? (
              <Link
                href="/account"
                className="w-full inline-flex items-center justify-center rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-muted transition-colors"
              >
                Manage subscription
              </Link>
            ) : user ? (
              <UpgradeButton />
            ) : (
              <Link
                href="/auth/sign-up"
                className="w-full inline-flex items-center justify-center rounded-md bg-foreground text-background px-4 py-2 text-sm font-medium hover:opacity-90 transition-opacity"
              >
                Get started
              </Link>
            )}
          </div>
        </div>

        {/* Organization plans link */}
        <p className="mt-10 text-sm text-muted-foreground text-center">
          For schools, departments, and teams — organization plans cover every writer under one bill.{" "}
          <Link href="/organizations" className="underline underline-offset-2 hover:text-foreground transition-colors">
            Learn more
          </Link>
        </p>
      </main>
    </div>
  );
}
