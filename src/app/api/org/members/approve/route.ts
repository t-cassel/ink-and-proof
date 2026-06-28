import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json() as { organizationId?: unknown; userId?: unknown };
    const { organizationId, userId } = body;

    if (typeof organizationId !== "string" || typeof userId !== "string") {
      return Response.json({ error: "organizationId and userId required." }, { status: 400 });
    }

    const { data: isAdmin } = await supabase.rpc("is_org_admin", { p_org_id: organizationId, p_uid: user.id });
    if (!isAdmin) return Response.json({ error: "Forbidden" }, { status: 403 });

    const { error } = await supabase.rpc("approve_org_member", { p_org_id: organizationId, p_user_id: userId });
    if (error) {
      return Response.json({ error: error.message }, { status: 400 });
    }

    return Response.json({ success: true });
  } catch (err) {
    console.error("[org/members/approve] error:", err);
    return Response.json({ error: "Failed to approve member." }, { status: 500 });
  }
}
