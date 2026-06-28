export const runtime = "nodejs";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveTxt } from "dns/promises";

export async function POST(req: Request) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json() as { organizationId?: unknown; domain?: unknown };
    const { organizationId, domain } = body;

    if (typeof organizationId !== "string" || typeof domain !== "string") {
      return Response.json({ error: "organizationId and domain required." }, { status: 400 });
    }

    const { data: isAdmin } = await supabase.rpc("is_org_admin", { p_org_id: organizationId, p_uid: user.id });
    if (!isAdmin) return Response.json({ error: "Forbidden" }, { status: 403 });

    const admin = createAdminClient();
    const { data: domainRow } = await admin
      .from("organization_domains")
      .select("id, verification_token, verified")
      .eq("organization_id", organizationId)
      .eq("domain", domain.toLowerCase())
      .single();

    if (!domainRow) {
      return Response.json({ error: "Domain not found for this organization." }, { status: 404 });
    }

    if ((domainRow as { verified: boolean }).verified) {
      return Response.json({ verified: true });
    }

    const token = (domainRow as { verification_token: string | null }).verification_token;
    if (!token) {
      return Response.json({ error: "Verification token missing. Please re-add the domain." }, { status: 400 });
    }

    const expectedRecord = `ink-proof-verification=${token}`;

    // Check for superadmin manual override
    const superadmins = (process.env.SUPERADMIN_USER_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    if (superadmins.includes(user.id)) {
      await admin.from("organization_domains").update({ verified: true, verified_at: new Date().toISOString() }).eq("id", (domainRow as { id: string }).id);
      return Response.json({ verified: true });
    }

    // DNS TXT lookup
    let txtRecords: string[] = [];
    try {
      const results = await resolveTxt(domain.toLowerCase());
      txtRecords = results.flat();
    } catch {
      return Response.json({ verified: false, txtRecord: expectedRecord, error: "DNS lookup failed. The record may not have propagated yet." });
    }

    if (txtRecords.includes(expectedRecord)) {
      await admin
        .from("organization_domains")
        .update({ verified: true, verified_at: new Date().toISOString() })
        .eq("id", (domainRow as { id: string }).id);
      return Response.json({ verified: true });
    }

    return Response.json({ verified: false, txtRecord: expectedRecord });
  } catch (err) {
    console.error("[org/domains/verify] error:", err);
    return Response.json({ error: "Verification failed." }, { status: 500 });
  }
}
