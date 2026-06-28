import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import type Stripe from "stripe";

// Map a Stripe subscription status onto the values allowed by the
// organizations.plan_status CHECK constraint. Anything that isn't clearly
// active/trialing/past_due/pending is treated as canceled (no org coverage).
function normalizeOrgStatus(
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

export async function POST(req: Request) {
  const body = await req.text();
  const sig = req.headers.get("stripe-signature");

  if (!sig) {
    return Response.json({ error: "Missing stripe-signature header" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    console.error("[stripe/webhook] signature verification failed:", err);
    return Response.json({ error: "Webhook signature verification failed" }, { status: 400 });
  }

  const admin = createAdminClient();

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;

        if (session.metadata?.type === "org") {
          const orgId = session.metadata.organization_id;
          if (!orgId || !session.subscription) break;

          const stripe = getStripe();
          const subscription = await stripe.subscriptions.retrieve(session.subscription as string);
          const quantity = subscription.items.data[0]?.quantity ?? 0;

          // Copy org metadata onto the subscription so future subscription events route correctly
          await stripe.subscriptions.update(subscription.id, {
            metadata: { type: "org", organization_id: orgId },
          });

          const { error } = await admin
            .from("organizations")
            .update({
              plan_status: normalizeOrgStatus(subscription.status),
              seat_limit: quantity,
              stripe_subscription_id: subscription.id,
            })
            .eq("id", orgId);

          if (error) {
            console.error("[stripe/webhook] failed to activate org:", error);
          }
        } else if (session.mode === "subscription" && session.subscription) {
          // Individual subscriber flow
          const customerId = session.customer as string;
          const { error } = await admin
            .from("profiles")
            .update({ plan: "paid" })
            .eq("stripe_customer_id", customerId);
          if (error) {
            console.error("[stripe/webhook] failed to set plan=paid:", error);
          }
        }
        break;
      }

      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;

        if (subscription.metadata?.type === "org") {
          const orgId = subscription.metadata.organization_id;
          if (!orgId) break;
          const quantity = subscription.items.data[0]?.quantity ?? 0;
          const { error } = await admin
            .from("organizations")
            .update({
              plan_status: normalizeOrgStatus(subscription.status),
              seat_limit: quantity,
            })
            .eq("stripe_subscription_id", subscription.id);
          if (error) {
            console.error("[stripe/webhook] failed to update org subscription:", error);
          }
        }
        // No individual subscription.updated handling today.
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;

        if (subscription.metadata?.type === "org") {
          const orgId = subscription.metadata.organization_id;
          if (!orgId) break;
          // Members keep their organization_id but getEntitlement returns them to free
          // because plan_status won't be active/trialing/past_due.
          const { error } = await admin
            .from("organizations")
            .update({ plan_status: "canceled" })
            .eq("stripe_subscription_id", subscription.id);
          if (error) {
            console.error("[stripe/webhook] failed to cancel org:", error);
          }
        } else {
          // Individual subscriber flow
          const customerId = subscription.customer as string;
          const { error } = await admin
            .from("profiles")
            .update({ plan: "free" })
            .eq("stripe_customer_id", customerId);
          if (error) {
            console.error("[stripe/webhook] failed to set plan=free:", error);
          }
        }
        break;
      }
    }
  } catch (err) {
    console.error("[stripe/webhook] handler error:", err);
    return Response.json({ error: "Webhook handler failed" }, { status: 500 });
  }

  return Response.json({ received: true });
}
