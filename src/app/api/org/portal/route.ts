import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe";

export async function POST(req: Request) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json() as { organizationId?: unknown };
    const orgId = body.organizationId;
    if (typeof orgId !== "string") {
      return Response.json({ error: "organizationId required." }, { status: 400 });
    }

    const { data: isAdmin } = await supabase.rpc("is_org_admin", { p_org_id: orgId, p_uid: user.id });
    if (!isAdmin) return Response.json({ error: "Forbidden" }, { status: 403 });

    const admin = createAdminClient();
    const { data: org } = await admin
      .from("organizations")
      .select("stripe_customer_id")
      .eq("id", orgId)
      .single();

    const customerId = (org as { stripe_customer_id: string | null } | null)?.stripe_customer_id;
    if (!customerId) {
      return Response.json({ error: "No billing account found for this organization." }, { status: 400 });
    }

    const returnUrl = process.env.NEXT_PUBLIC_SITE_URL
      ? `${process.env.NEXT_PUBLIC_SITE_URL}/org/${(await admin.from("organizations").select("slug").eq("id", orgId).single()).data?.slug}/admin`
      : `${req.headers.get("origin") ?? ""}/account`;

    const session = await getStripe().billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });

    return Response.json({ url: session.url });
  } catch (err) {
    console.error("[org/portal] error:", err);
    return Response.json({ error: "Failed to open billing portal." }, { status: 500 });
  }
}
