import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Keep-alive ping for Supabase free-tier inactivity pausing.
 *
 * Supabase pauses free projects that see insufficient *user database activity*
 * over a rolling 7-day window. Vercel Cron hits this route daily (see
 * /vercel.json) to keep the project warm without a Pro upgrade.
 *
 * Two things this route learned the hard way:
 *
 * 1. It used to hard-401 whenever CRON_SECRET was missing from the Vercel
 *    environment. That turns a forgotten env var into a silently dead
 *    keepalive — the cron fires, gets a 401, and never touches the database.
 *    Auth now fails OPEN: the route is harmless (reads plus one throttled
 *    write to a dedicated heartbeat row), so an unset secret must not be
 *    allowed to disable it.
 *
 * 2. A single `head: true` count is one query per day. The threshold isn't
 *    documented, but Supabase describes "a few user requests to the database
 *    each day" as typical. This now issues several distinct queries and
 *    records the ping in public.keepalive so the layer is observable rather
 *    than merely assumed to be working.
 *
 * This is one of three layers. The others are a pg_cron job inside the
 * database (every 6h) and an optional GitHub Actions workflow. See
 * docs/keepalive.md.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

function isAuthorized(req: Request): boolean {
  // Vercel sets this header on requests it originates for scheduled Cron Jobs.
  if (req.headers.get("x-vercel-cron")) return true;

  const secret = process.env.CRON_SECRET;

  // Fail open. See note 1 above — a missing secret must degrade to "runs
  // anyway", not to "silently stops running".
  if (!secret) return true;

  return req.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const startedAt = Date.now();

  try {
    // 1. Record the heartbeat. Throttled server-side to one write per 60s.
    const { data: ping, error: pingError } = await supabase.rpc(
      "keepalive_ping",
      { source: "vercel_cron" },
    );

    if (pingError) {
      console.error("keep-alive: rpc keepalive_ping failed:", pingError.message);
      return Response.json(
        { ok: false, stage: "rpc", error: pingError.message },
        { status: 500 },
      );
    }

    // 2. A few more distinct reads across real tables, so the project
    //    registers genuine query volume rather than a single ping.
    const [profiles, drafts, proofs] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("drafts").select("id", { count: "exact", head: true }),
      supabase.from("proofs").select("id", { count: "exact", head: true }),
    ]);

    const readError =
      profiles.error?.message ??
      drafts.error?.message ??
      proofs.error?.message ??
      null;

    if (readError) {
      console.error("keep-alive: table read failed:", readError);
      return Response.json(
        { ok: false, stage: "read", error: readError },
        { status: 500 },
      );
    }

    console.log(
      `keep-alive ok in ${Date.now() - startedAt}ms — profiles=${profiles.count} drafts=${drafts.count} proofs=${proofs.count}`,
    );

    return Response.json({
      ok: true,
      pingedAt: new Date().toISOString(),
      durationMs: Date.now() - startedAt,
      heartbeat: Array.isArray(ping) ? ping[0] : ping,
      counts: {
        profiles: profiles.count,
        drafts: drafts.count,
        proofs: proofs.count,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("keep-alive: unexpected failure:", message);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
