export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getEntitlement } from "@/lib/entitlement";
import { getStripe, fulfillIndividualCheckout } from "@/lib/stripe";
import { ManageButton } from "./ManageButton";
import { ProfileForm } from "./ProfileForm";

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/sign-in");

  const { data: profile } = await supabase
    .from("profiles")
    .select("plan, stripe_customer_id, display_name, username, bio, substack_url, proofs_total, organization_id")
    .eq("id", user.id)
    .single();

  type ProfileRow = {
    plan: string;
    stripe_customer_id: string | null;
    display_name: string | null;
    username: string | null;
    bio: string | null;
    substack_url: string | null;
    proofs_total: number | null;
    organization_id: string | null;
  } | null;

  const p = profile as ProfileRow;
  let plan = p?.plan ?? "free";
  let justUpgraded = false;

  // Reconcile a just-completed Checkout Session in case the webhook is
  // delayed or never lands (see fulfillIndividualCheckout in lib/stripe.ts).
  // Idempotent and cheap: a no-op once plan is already 'paid'. We verify
  // client_reference_id matches the signed-in user before trusting the
  // session, so a copied/guessed session_id from someone else's checkout
  // can't be used to mark this account paid.
  const sessionId =
    typeof searchParams.session_id === "string" ? searchParams.session_id : null;
  if (sessionId && plan !== "paid") {
    try {
      const session = await getStripe().checkout.sessions.retrieve(sessionId);
      if (session.client_reference_id === user.id) {
        const fulfilled = await fulfillIndividualCheckout(session);
        if (fulfilled) {
          plan = "paid";
          justUpgraded = true;
        }
      } else {
        console.error(
          "[account] session_id client_reference_id mismatch; skipping reconciliation"
        );
      }
    } catch (err) {
      console.error("[account] checkout session reconciliation failed:", err);
    }
  } else if (sessionId) {
    // Webhook already landed (plan is already paid) — still show the banner.
    justUpgraded = true;
  }

  const entitlement = await getEntitlement(supabase, user.id);
  const isOrgCovered = entitlement.source === "organization";

  // Check if the user is an org admin/owner (to show the admin link)
  let orgAdminSlug: string | null = null;
  if (isOrgCovered && entitlement.organization) {
    const { data: membership } = await supabase
      .from("organization_members")
      .select("role")
      .eq("user_id", user.id)
      .eq("organization_id", entitlement.organization.id)
      .eq("status", "active")
      .maybeSingle();
    const role = (membership as { role: string } | null)?.role;
    if (role === "owner" || role === "admin") {
      orgAdminSlug = entitlement.organization.slug;
    }
  }

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://inkandproof.com";

  return (
    <main className="max-w-lg w-full mx-auto px-8 py-12">
      {justUpgraded && (
        <div className="mb-8 rounded-md border border-border bg-muted px-4 py-3 text-sm">
          You&apos;re now on Pro. Thanks for subscribing.
        </div>
      )}

      <h1
        className="text-2xl font-semibold tracking-tight mb-8"
        style={{ fontFamily: "var(--font-lora), Georgia, serif" }}
      >
        Account
      </h1>

      <div className="space-y-6">
        {/* Email */}
        <div className="border-b border-border pb-6">
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
            Email
          </p>
          <p className="text-sm">{user.email}</p>
        </div>

        {/* Plan */}
        <div className="border-b border-border pb-6">
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
            Plan
          </p>
          <div className="flex items-center gap-3">
            {isOrgCovered ? (
              <span className="text-sm font-medium">
                Covered by {entitlement.organization!.name}
              </span>
            ) : (
              <>
                <span className="text-sm font-medium">
                  {plan === "paid" ? "Pro" : "Free"}
                </span>
                {plan === "free" && (
                  <Link
                    href="/pricing"
                    className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground transition-colors"
                  >
                    Upgrade
                  </Link>
                )}
              </>
            )}
          </div>
          {isOrgCovered && orgAdminSlug && (
            <Link
              href={`/org/${orgAdminSlug}/admin`}
              className="mt-1.5 inline-block text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground transition-colors"
            >
              Manage organization
            </Link>
          )}
        </div>

        {/* Free proofs used — free plan only, not org-covered */}
        {!isOrgCovered && plan === "free" && (
          <div className="border-b border-border pb-6">
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
              Free proofs used
            </p>
            <p className="text-sm">{p?.proofs_total ?? 0} / 3</p>
          </div>
        )}

        {/* Billing — individual paid only */}
        {!isOrgCovered && plan === "paid" && (
          <div className="border-b border-border pb-6">
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-3">
              Billing
            </p>
            <ManageButton />
          </div>
        )}

        {/* Organization plans — shown only to individuals not already org-covered */}
        {!isOrgCovered && (
          <div className="border-b border-border pb-6">
            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
              Organizations
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Writing with a team or institution?{" "}
              <Link
                href="/organizations"
                className="text-foreground underline underline-offset-2 hover:text-muted-foreground transition-colors"
              >
                Ink &amp; Proof offers organization plans
              </Link>{" "}
              — one bill covers every writer.
            </p>
          </div>
        )}

        {/* Profile */}
        <div>
          <div className="flex items-baseline justify-between mb-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">
              Profile
            </p>
            {p?.username && (
              <a
                href={`/@${p.username}`}
                className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground transition-colors"
              >
                View archive →
              </a>
            )}
          </div>

          {!isOrgCovered && plan === "free" && (
            <p className="text-xs text-muted-foreground mb-4">
              Set a username now. Your public archive page unlocks on{" "}
              <Link
                href="/pricing"
                className="underline underline-offset-2 hover:text-foreground transition-colors"
              >
                Pro
              </Link>
              .
            </p>
          )}

          <ProfileForm
            displayName={p?.display_name ?? ""}
            username={p?.username ?? ""}
            bio={p?.bio ?? ""}
            substackUrl={p?.substack_url ?? ""}
            siteUrl={siteUrl}
          />
        </div>
      </div>
    </main>
  );
}
