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

async function uniqueSlug(admin: ReturnType<typeof createAdminClient>, base: string): Promise<string> {
  for (let i = 0; i < 8; i++) {
    const candidate = `${base}-${randomSuffix()}`;
    const { data } = await admin.from("organizations").select("id").eq("slug", candidate).maybeSingle();
    if (!data) return candidate;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function POST(req: Request) {
  if (!process.env.STRIPE_ORG_PRICE_ID) {
    return Response.json({ error: "Organization plans are not available yet." }, { status: 503 });
  }

  const SEAT_CAP = parseInt(process.env.ORG_SELF_SERVE_SEAT_CAP ?? "50", 10);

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
    if (!Number.isInteger(seatCount) || seatCount < 1) {
      return Response.json({ error: "Seats must be a positive integer." }, { status: 400 });
    }
    if (seatCount > SEAT_CAP) {
      return Response.json({ error: `For more than ${SEAT_CAP} seats, please use the invoicing path.`, code: "use_invoicing" }, { status: 400 });
    }
    if (typeof billingEmail !== "string" || !billingEmail.includes("@")) {
      return Response.json({ error: "A billing email is required." }, { status: 400 });
    }
    if (typeof touVersion !== "string" || !touVersion) {
      return Response.json({ error: "Terms of Use acceptance is required." }, { status: 400 });
    }

    const admin = createAdminClient();
    const baseUrl = resolveBaseUrl(req);

    // Check domain isn't already claimed
    const { data: existingDomain } = await admin
      .from("organization_domains")
      .select("id")
      .eq("domain", domain)
      .maybeSingle();
    if (existingDomain) {
      return Response.json({ error: "That domain is already registered with another organization." }, { status: 409 });
    }

    const slug = await uniqueSlug(admin, slugify(name.trim()));

    // Create Stripe customer for the org
    const customer = await getStripe().customers.create({
      email: billingEmail as string,
      metadata: { type: "org", created_by: user.id },
    });

    const now = new Date().toISOString();

    // Insert org row
    const { data: org, error: orgError } = await admin
      .from("organizations")
      .insert({
        name: (name as string).trim(),
        slug,
        org_type: orgType as string,
        seat_limit: 0, // set by webhook after payment
        seats_used: 0, // owner does not consume a seat
        join_mode: "auto",
        billing_email: billingEmail as string,
        stripe_customer_id: customer.id,
        plan_status: "pending",
        tou_version: touVersion as string,
        tou_accepted_at: now,
        tou_accepted_by: user.id,
        created_by: user.id,
      })
      .select("id, slug")
      .single();

    if (orgError || !org) {
      console.error("[org/checkout] org insert error:", orgError);
      return Response.json({ error: "Failed to create organization." }, { status: 500 });
    }

    // Insert owner membership (owners do not consume a seat; seats_used stays 0)
    await admin.from("organization_members").insert({
      organization_id: org.id,
      user_id: user.id,
      role: "owner",
      status: "active",
      joined_at: now,
    });

    // Cover the owner immediately
    await admin.from("profiles").update({ organization_id: org.id }).eq("id", user.id);

    // Insert unverified primary domain with a verification token
    await admin.from("organization_domains").insert({
      organization_id: org.id,
      domain,
      verified: false,
      verification_token: crypto.randomUUID(),
    });

    // Create Stripe Checkout Session
    const session = await getStripe().checkout.sessions.create({
      customer: customer.id,
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [{ price: process.env.STRIPE_ORG_PRICE_ID!, quantity: seatCount }],
      metadata: { type: "org", organization_id: org.id },
      client_reference_id: org.id,
      success_url: `${baseUrl}/org/${org.slug}/admin?welcome=1`,
      cancel_url: `${baseUrl}/organizations/register`,
    });

    return Response.json({ url: session.url });
  } catch (err) {
    console.error("[org/checkout] error:", err);
    return Response.json({ error: "Failed to create checkout session." }, { status: 500 });
  }
}
