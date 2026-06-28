import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(req: Request) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json() as { organizationId?: unknown; joinMode?: unknown };
    const { organizationId, joinMode } = body;

    if (typeof organizationId !== "string") {
      return Response.json({ error: "organizationId required." }, { status: 400 });
    }
    if (joinMode !== "auto" && joinMode !== "approve") {
      return Response.json({ error: "joinMode must be 'auto' or 'approve'." }, { status: 400 });
    }

    const { data: isAdmin } = await supabase.rpc("is_org_admin", { p_org_id: organizationId, p_uid: user.id });
    if (!isAdmin) return Response.json({ error: "Forbidden" }, { status: 403 });

    const admin = createAdminClient();
    const { error } = await admin
      .from("organizations")
      .update({ join_mode: joinMode })
      .eq("id", organizationId);

    if (error) {
      console.error("[org/settings] update error:", error);
      return Response.json({ error: "Failed to update settings." }, { status: 500 });
    }

    return Response.json({ success: true });
  } catch (err) {
    console.error("[org/settings] error:", err);
    return Response.json({ error: "Failed to update settings." }, { status: 500 });
  }
}
