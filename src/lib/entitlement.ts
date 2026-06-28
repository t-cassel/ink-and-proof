import type { SupabaseClient } from "@supabase/supabase-js";

export type Entitlement = {
  unlimited: boolean;
  source: "individual_paid" | "organization" | "free";
  freeProofsUsed: number;
  freeProofsRemaining: number;
  organization?: { id: string; name: string; slug: string };
};

const FREE_LIMIT = 3;

export async function getEntitlement(
  supabase: SupabaseClient,
  userId: string
): Promise<Entitlement> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("plan, proofs_total, organization_id")
    .eq("id", userId)
    .single();

  const p = profile as {
    plan: string;
    proofs_total: number | null;
    organization_id: string | null;
  } | null;
  const used = p?.proofs_total ?? 0;

  if (p?.organization_id) {
    const { data: org } = await supabase
      .from("organizations")
      .select("id, name, slug, plan_status")
      .eq("id", p.organization_id)
      .single();
    const o = org as {
      id: string;
      name: string;
      slug: string;
      plan_status: string;
    } | null;
    if (o && ["active", "trialing", "past_due"].includes(o.plan_status)) {
      return {
        unlimited: true,
        source: "organization",
        freeProofsUsed: used,
        freeProofsRemaining: 0,
        organization: { id: o.id, name: o.name, slug: o.slug },
      };
    }
  }

  if (p?.plan === "paid") {
    return {
      unlimited: true,
      source: "individual_paid",
      freeProofsUsed: used,
      freeProofsRemaining: 0,
    };
  }

  return {
    unlimited: false,
    source: "free",
    freeProofsUsed: used,
    freeProofsRemaining: Math.max(FREE_LIMIT - used, 0),
  };
}
