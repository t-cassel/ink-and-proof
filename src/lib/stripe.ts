import Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email/resend";
import ProUpgradeEmail from "@/lib/email/templates/ProUpgradeEmail";
import { render } from "@react-email/render";
import { createElement } from "react";

let stripeInstance: Stripe | null = null;

export function getStripe(): Stripe {
  if (!stripeInstance) {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error("STRIPE_SECRET_KEY is not set");
    }
    stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2026-03-25.dahlia",
    });
  }
  return stripeInstance;
}

/**
 * Idempotently mark an individual profile as paid from a *completed*,
 * subscription-mode Checkout Session (never the org flow — that's handled
 * separately by fulfillOrgCheckout).
 *
 * Mirrors the org billing pattern: safe to call from both the Stripe webhook
 * (`checkout.session.completed`) and the /account success-page reconciliation.
 * Whichever runs first flips the plan; the other is a harmless no-op UPDATE
 * (setting plan='paid' twice does nothing extra — no unique-constraint or
 * row-creation race to worry about here, unlike org creation).
 *
 * Returns true if the profile was (or already is) marked paid, false if this
 * session isn't an individual paid subscription checkout.
 */
export async function fulfillIndividualCheckout(
  session: Stripe.Checkout.Session
): Promise<boolean> {
  if (session.metadata?.type === "org") return false;
  if (session.mode !== "subscription" || !session.subscription) return false;

  const paid = session.payment_status === "paid" || session.status === "complete";
  if (!paid) return false;

  const customerId =
    typeof session.customer === "string" ? session.customer : session.customer?.id;
  if (!customerId) return false;

  const admin = createAdminClient();

  // Atomic, race-safe transition check: only the caller that actually flips
  // plan free -> paid gets a row back. Whichever of (webhook, success page)
  // runs first sends the confirmation email; the other is a silent no-op.
  const { data: transitioned, error } = await admin
    .from("profiles")
    .update({ plan: "paid" })
    .eq("stripe_customer_id", customerId)
    .neq("plan", "paid")
    .select("id, display_name")
    .maybeSingle();

  if (error) {
    console.error("[fulfillIndividualCheckout] failed to set plan=paid:", error);
    return false;
  }

  if (transitioned) {
    const row = transitioned as { id: string; display_name: string | null };
    try {
      const { data: userData } = await admin.auth.admin.getUserById(row.id);
      const email = userData?.user?.email;
      if (email) {
        const html = await render(
          createElement(ProUpgradeEmail, {
            name: row.display_name ?? undefined,
            siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "https://inkandproof.com",
          })
        );
        await sendEmail({ to: email, subject: "You're on Ink & Proof Pro", html });
      }
    } catch (err) {
      console.error("[fulfillIndividualCheckout] failed to send Pro upgrade email:", err);
    }
    return true;
  }

  // No row transitioned — either already paid (other caller won the race, or
  // a prior session already fulfilled this) or no matching customer at all.
  const { data: existing } = await admin
    .from("profiles")
    .select("plan")
    .eq("stripe_customer_id", customerId)
    .maybeSingle();

  return (existing as { plan: string } | null)?.plan === "paid";
}