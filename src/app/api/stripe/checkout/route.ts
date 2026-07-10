import { createClient } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe";

/**
 * Resolve the base URL for Stripe redirect URLs.
 * Prefer NEXT_PUBLIC_SITE_URL when it's a valid absolute http(s) URL,
 * otherwise fall back to the origin the request actually came from. This
 * covers apex/www variants and a missing/misconfigured env var so checkout
 * never breaks on an invalid success_url.
 */
function resolveBaseUrl(req: Request): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (fromEnv && /^https?:\/\//i.test(fromEnv)) {
    return fromEnv.replace(/\/+$/, "");
  }
  const origin = req.headers.get("origin");
  if (origin) return origin.replace(/\/+$/, "");
  const host = req.headers.get("host");
  if (host) {
    const proto = req.headers.get("x-forwarded-proto") ?? "https";
    return `${proto}://${host}`;
  }
  throw new Error("Unable to resolve base URL for checkout redirect");
}

export async function POST(req: Request) {
  try {
    const baseUrl = resolveBaseUrl(req);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { data: profile } = await supabase
      .from("profiles")
      .select("stripe_customer_id, plan")
      .eq("id", user.id)
      .single();

    type ProfileRow = { stripe_customer_id: string | null; plan: string } | null;
    const p = profile as ProfileRow;

    if (p?.plan === "paid") {
      return Response.json({ error: "Already subscribed" }, { status: 400 });
    }

    let customerId = p?.stripe_customer_id ?? null;

    if (!customerId) {
      const customer = await getStripe().customers.create({
        email: user.email!,
        metadata: { supabase_user_id: user.id },
      });
      customerId = customer.id;
      await supabase
        .from("profiles")
        .update({ stripe_customer_id: customerId })
        .eq("id", user.id);
    }

    const session = await getStripe().checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [{ price: process.env.STRIPE_PRICE_ID!, quantity: 1 }],
      client_reference_id: user.id,
      success_url: `${baseUrl}/account?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/pricing`,
    });

    return Response.json({ url: session.url });
  } catch (err) {
    console.error("[stripe/checkout] error:", err);
    return Response.json({ error: "Failed to create checkout session" }, { status: 500 });
  }
}