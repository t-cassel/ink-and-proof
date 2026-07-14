import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Keep-alive ping for Supabase free-tier inactivity pausing.
 *
 * Supabase pauses free projects after 7 days with no database activity.
 * Vercel Cron hits this route daily (see /vercel.json) to keep the project
 * warm without needing a Pro plan upgrade.
 *
 * Protected by CRON_SECRET so it can't be triggered by random traffic.
 * Vercel automatically sends `Authorization: Bearer $CRON_SECRET` on
 * requests it originates for scheduled Cron Jobs when that env var is set.
 */
export async function GET(req: Request) {
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true });

  if (error) {
    console.error("keep-alive ping failed:", error.message);
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }

  return Response.json({ ok: true, pingedAt: new Date().toISOString() });
}
