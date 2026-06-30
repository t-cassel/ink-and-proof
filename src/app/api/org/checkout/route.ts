import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";
import { isPublicEmailProvider } from "@/lib/org/blocklist";

function resolveBaseUrl(req: Request): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (fromEnv && /^https?:\/\//i.test(fromEnv)) return fromEnv.replace(/\/+$/, "");
  const origin = req.headers.get("origin");
  if (origin) return origin.replace(/\/+$/, "");
  const host = req.headers.get("host");
  if (host) {
    const proto = req.headers.get("x-forwarded-proto") ?? "https";
    return `${proto}://${host}`;
  }
  throw new Error("Unable to resolve base URL");
}

export async function POST(req: Request) {
  if (!process.env.STRIPE_ORG_PRICE_ID) {
    return Response.json({ error: "Organization plans are not available yet." }, { status: 503 });
  }

  const SEAT_CAP = parseInt(process.env.ORG_SELF_SERVE_SEAT_CAP ?? "50", 10);
  const SEAT_FLOOR = parseInt(process.env.ORG_SELF_SERVE_SEAT_FLOOR ?? "3", 10);

  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json() as {
      name?: unknown;
      orgType?: unknown;
      primaryDomain?: unknown;
      seats?: unknown;
      billingEmail?: unknown;
      touVersion?: unknown;
    };

    const { name, orgType, primaryDomain, seats, billingEmail, touVersion } = body;

    if (typeof name !== "string" || !name.trim()) {
      return Response.json({ error: "Organization name is required." }, { status: 400 });
    }
    if (!["school", "district", "company"].includes(orgType as string)) {
      return Response.json({ error: "Invalid org type." }, { status: 400 });
    }
    if (typeof primaryDomain !== "string" || !primaryDomain.trim() || !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(primaryDomain)) {
      return Response.json({ error: "A valid primary domain is required." }, { status: 400 });
    }
    const domain = primaryDomain.toLowerCase().trim();
    if (isPublicEmailProvider(domain)) {
      return Response.json({ error: "That looks like a personal email provider. Please use your institution's domain." }, { status: 400 });
    }
    const seatCount = parseInt(String(seats), 10);
    if (!Number.isInteger(seatCount) || seatCount < SEAT_FLOOR) {
      return Response.json({ error: `Self-serve organizations require at least ${SEAT_FLOOR} seats. For a smaller team, individual Pro accounts are the better fit.` }, { status: 400 });
    }
    if (seatCount > SEAT_CAP) {
      return Response.json({ error: `For more than ${SEAT_CAP} seats, please use the invoicing path.`, code: "use_invoicing" }, { status: 400 });
    }
    if (typeof billingEmail !== "string" || !billingEmail.includes("@")) {
      return Response.json({ error: "A billing email is required." }, { status: 400 });
    }
    const billingEmailDomain = billingEmail.split("@")[1]?.toLowerCase().trim() ?? "";
    if (billingEmailDomain !== domain) {
      return Response.json({ error: "Billing email must use the organization's primary domain." }, { status: 400 });
    }
    if (typeof touVersion !== "string" || !touVersion) {
      return Response.json({ error: "Terms of Use acceptance is required." }, { status: 400 });
    }

    const admin = createAdminClient();
    const baseUrl = resolveBaseUrl(req);

    // Fast-fail UX check: is this domain already claimed by an existing org?
    // Domain rows are now only ever created *after* successful payment (see
    // fulfillOrgCheckout), so a hit here always means a real, paid org — never
    // a leftover from an abandoned checkout.
    const { data: existingDomain } = await admin
      .from("organization_domains")
      .select("id")
      .eq("domain", domain)
      .maybeSingle();
    if (existingDomain) {
      return Response.json({ error: "That domain is already registered with another organization." }, { status: 409 });
    }

    const now = new Date().toISOString();

    // Create the Checkout Session ONLY. No org, owner, domain, or Stripe customer
    // rows are written here — all of that happens after payment in
    // fulfillOrgCheckout, keyed off the resulting subscription. If the user
    // abandons payment, nothing is left behind and the domain stays available.
    //
    // We omit `customer` so Stripe creates the customer at completion (an
    // abandoned session therefore creates no customer either), and carry every
    // field needed to build the org in session metadata.
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [{ price: process.env.STRIPE_ORG_PRICE_ID!, quantity: seatCount }],
      customer_email: billingEmail,
      client_reference_id: user.id,
      metadata: {
        type: "org",
        org_name: name.trim(),
        org_type: orgType as string,
        primary_domain: domain,
        billing_email: billingEmail,
        seats: String(seatCount),
        tou_version: touVersion,
        tou_accepted_at: now,
        created_by: user.id,
      },
      subscription_data: {
        metadata: { type: "org" },
      },
      success_url: `${baseUrl}/organizations/welcome?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/organizations/register`,
    });

    return Response.json({ url: session.url });
  } catch (err) {
    console.error("[org/checkout] error:", err);
    return Response.json({ error: "Failed to create checkout session." }, { status: 500 });
  }
}
