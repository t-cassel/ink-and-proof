import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const domain = url.searchParams.get("domain")?.toLowerCase().trim();

    if (!domain || !domain.includes(".")) {
      return Response.json({ matched: false });
    }

    const admin = createAdminClient();
    const { data } = await admin
      .from("organization_domains")
      .select("organization_id, verified, organizations(id, name, seat_limit, seats_used, plan_status, join_mode)")
      .eq("domain", domain)
      .eq("verified", true)
      .single();

    if (!data) return Response.json({ matched: false });

    const row = data as unknown as { organizations: { id: string; name: string; seat_limit: number; seats_used: number; plan_status: string; join_mode: string } | { id: string; name: string; seat_limit: number; seats_used: number; plan_status: string; join_mode: string }[] | null };
    const orgsRaw = row.organizations;
    const org = Array.isArray(orgsRaw) ? orgsRaw[0] ?? null : orgsRaw;
    if (!org) return Response.json({ matched: false });

    if (!["active", "trialing", "past_due"].includes(org.plan_status)) {
      return Response.json({ matched: false });
    }

    const seatsAvailable = org.seats_used < org.seat_limit;

    return Response.json({
      matched: true,
      orgName: org.name,
      seatsAvailable,
      joinMode: org.join_mode as "auto" | "approve",
    });
  } catch (err) {
    console.error("[org/lookup] error:", err);
    return Response.json({ matched: false });
  }
}
