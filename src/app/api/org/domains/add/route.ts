import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isPublicEmailProvider } from "@/lib/org/blocklist";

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

    const normalizedDomain = domain.toLowerCase().trim();
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(normalizedDomain)) {
      return Response.json({ error: "Invalid domain format." }, { status: 400 });
    }
    if (isPublicEmailProvider(normalizedDomain)) {
      return Response.json({ error: "Personal email providers cannot be used as org domains." }, { status: 400 });
    }

    const { data: isAdmin } = await supabase.rpc("is_org_admin", { p_org_id: organizationId, p_uid: user.id });
    if (!isAdmin) return Response.json({ error: "Forbidden" }, { status: 403 });

    const admin = createAdminClient();
    const token = crypto.randomUUID();

    const { error } = await admin.from("organization_domains").insert({
      organization_id: organizationId,
      domain: normalizedDomain,
      verified: false,
      verification_token: token,
    });

    if (error) {
      if (error.code === "23505") {
        return Response.json({ error: "That domain is already registered with an organization." }, { status: 409 });
      }
      console.error("[org/domains/add] insert error:", error);
      return Response.json({ error: "Failed to add domain." }, { status: 500 });
    }

    return Response.json({
      success: true,
      domain: normalizedDomain,
      txtRecord: `ink-proof-verification=${token}`,
      instructions: `Add a TXT record to ${normalizedDomain} with the value: ink-proof-verification=${token}`,
    });
  } catch (err) {
    console.error("[org/domains/add] error:", err);
    return Response.json({ error: "Failed to add domain." }, { status: 500 });
  }
}
