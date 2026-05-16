import { createClient } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe";

export async function POST() {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { data: profile } = await supabase
      .from("profiles")
      .select("stripe_customer_id")
      .eq("id", user.id)
      .single();

    const customerId = (profile as { stripe_customer_id: string | null } | null)
      ?.stripe_customer_id;

    if (!customerId) {
      return Response.json({ error: "No billing account found" }, { status: 400 });
    }

    const session = await getStripe().billingPortal.sessions.create({
      customer: customerId,
      return_url: `${process.env.NEXT_PUBLIC_SITE_URL}/account`,
    });

    return Response.json({ url: session.url });
  } catch (err) {
    console.error("[stripe/portal] error:", err);
    return Response.json({ error: "Failed to open billing portal" }, { status: 500 });
  }
}