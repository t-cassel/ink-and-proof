import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";

// Map a Stripe subscription status onto the values allowed by the
// organizations.plan_status CHECK constraint. Anything that isn't clearly
// active/trialing/past_due/pending is treated as canceled (no org coverage).
export function normalizeOrgStatus(
  stripeStatus: string
): "pending" | "active" | "trialing" | "past_due" | "canceled" {
  switch (stripeStatus) {
    case "active":
      return "active";
    case "trialing":
      return "trialing";
    case "past_due":
      return "past_due";
    case "incomplete":
      return "pending";
    default:
      // unpaid, incomplete_expired, paused, canceled
      return "canceled";
  }
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function randomSuffix(): string {
  return Math.random().toString(36).slice(2, 6);
}

async function uniqueSlug(
  admin: ReturnType<typeof createAdminClient>,
  base: string
): Promise<string> {
  const safeBase = base || "org";
  for (let i = 0; i < 8; i++) {
    const candidate = `${safeBase}-${randomSuffix()}`;
    const { data } = await admin
      .from("organizations")
      .select("id")
      .eq("slug", candidate)
      .maybeSingle();
    if (!data) return candidate;
  }
  return `${safeBase}-${Date.now().toString(36)}`;
}

/**
 * Idempotently create an organization from a *completed* Checkout Session.
 *
 * This is deliberately the only place org/owner/domain rows are created — never
 * at checkout-start — so that abandoning the Stripe payment screen leaves no
 * orphaned org and never locks a domain.
 *
 * Safe to call from both the Stripe webhook (`checkout.session.completed`) and
 * the post-checkout success page. Whichever runs first creates the org; the
 * other returns the existing slug. Race safety is guaranteed by the UNIQUE
 * constraint on organizations.stripe_subscription_id.
 *
 * Returns the org slug on success, or null if the session isn't a paid org
 * checkout or required metadata is missing.
 */
export async function fulfillOrgCheckout(
  session: Stripe.Checkout.Session
): Promise<{ slug: string } | null> {
  if (session.metadata?.type !== "org") return null;

  // Only fulfill paid / complete sessions.
  const paid = session.payment_status === "paid" || session.status === "complete";
  if (!paid || !session.subscription) return null;

  const admin = createAdminClient();
  const stripe = getStripe();

  const subscriptionId =
    typeof session.subscription === "string" ? session.subscription : session.subscription.id;

  // Idempotency fast-path: already fulfilled?
  {
    const { data: existing } = await admin
      .from("organizations")
      .select("slug")
      .eq("stripe_subscription_id", subscriptionId)
      .maybeSingle();
    if (existing) return { slug: (existing as { slug: string }).slug };
  }

  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const quantity = subscription.items.data[0]?.quantity ?? 0;

  const m = session.metadata ?? ({} as Stripe.Metadata);
  const name = (m.org_name ?? "").trim();
  const orgType = m.org_type ?? "company";
  const domain = (m.primary_domain ?? "").toLowerCase().trim();
  const billingEmail = m.billing_email ?? null;
  const touVersion = m.tou_version ?? null;
  const touAcceptedAt = m.tou_accepted_at ?? new Date().toISOString();
  const createdBy = m.created_by ?? null;

  if (!name || !createdBy) {
    console.error("[fulfillOrgCheckout] missing required metadata", {
      hasName: !!name,
      hasCreatedBy: !!createdBy,
      subscriptionId,
    });
    return null;
  }

  const customerId =
    typeof session.customer === "string" ? session.customer : session.customer?.id ?? null;

  const slug = await uniqueSlug(admin, slugify(name));
  const now = new Date().toISOString();

  // Insert the org. UNIQUE(stripe_subscription_id) makes this race-safe: if a
  // concurrent call already inserted, this errors and we re-fetch below.
  const { data: inserted, error: insertError } = await admin
    .from("organizations")
    .insert({
      name,
      slug,
      org_type: orgType,
      seat_limit: quantity,
      seats_used: 0, // owner does not consume a seat
      join_mode: "auto",
      billing_email: billingEmail,
      stripe_customer_id: customerId,
      stripe_subscription_id: subscriptionId,
      plan_status: normalizeOrgStatus(subscription.status),
      tou_version: touVersion,
      tou_accepted_at: touAcceptedAt,
      tou_accepted_by: createdBy,
      created_by: createdBy,
    })
    .select("id, slug")
    .single();

  const org = inserted as { id: string; slug: string } | null;

  if (insertError || !org) {
    // A concurrent fulfillment likely won the race — return the existing slug.
    const { data: raced } = await admin
      .from("organizations")
      .select("slug")
      .eq("stripe_subscription_id", subscriptionId)
      .maybeSingle();
    if (raced) return { slug: (raced as { slug: string }).slug };
    console.error("[fulfillOrgCheckout] org insert failed:", insertError);
    return null;
  }

  // Owner membership (owners do not consume a seat).
  await admin.from("organization_members").insert({
    organization_id: org.id,
    user_id: createdBy,
    role: "owner",
    status: "active",
    joined_at: now,
  });

  // Cover the owner immediately.
  await admin.from("profiles").update({ organization_id: org.id }).eq("id", createdBy);

  // Claim the primary domain. Tolerate a concurrent claim of the same domain
  // (UNIQUE(domain)); the org is still created and the admin can re-add it.
  if (domain) {
    const { error: domainError } = await admin.from("organization_domains").insert({
      organization_id: org.id,
      domain,
      verified: false,
      verification_token: crypto.randomUUID(),
    });
    if (domainError) {
      console.error(
        "[fulfillOrgCheckout] domain claim skipped (possibly already claimed):",
        domain,
        domainError.message
      );
    }
  }

  // Tag the subscription so future subscription.updated / .deleted events route
  // to this org via subscription.metadata.organization_id.
  try {
    await stripe.subscriptions.update(subscriptionId, {
      metadata: { type: "org", organization_id: org.id },
    });
  } catch (err) {
    console.error("[fulfillOrgCheckout] failed to tag subscription metadata:", err);
  }

  return { slug: org.slug };
}
