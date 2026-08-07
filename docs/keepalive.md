# Supabase keep-alive

Supabase pauses Free-plan projects that see insufficient *user database
activity* over a rolling 7-day window. This document describes the three
layers that keep `ink-and-proof` (`jdzeglttufiyfjmmgwqv`) awake, and — more
usefully — how to tell when one of them has quietly stopped working.

## Why the original single-layer version failed

The first implementation (commit `5478061`, 14 Jul 2026) was one Vercel Cron
hitting `/api/keep-alive`, which did a single `head: true` count against
`profiles`. It had two failure modes, and both are silent:

1. **`CRON_SECRET` gating.** The route returned 401 unless the request carried
   `Authorization: Bearer $CRON_SECRET`. If that variable was never added to
   the Vercel environment — it has to be set by hand, and `.env.local` only
   covers local dev — every scheduled invocation 401s. Vercel records the cron
   as having run. Nothing touches the database. Nothing surfaces an error.
2. **No record of success.** Even when it worked, there was no artifact to
   inspect. "Is the keepalive running?" was unanswerable without live logs,
   and Hobby-plan runtime logs are retained for one hour.

The pause warning on 7 Aug 2026 arrived roughly three weeks after the cron was
deployed, which is consistent with it never having taken effect.

## The three layers

| Layer | Where | Frequency | Fails if |
| --- | --- | --- | --- |
| 1. `pg_cron` + `pg_net` | inside the database | every 6h (`7 */6 * * *`) | the project is already paused; `pg_net` is dropped |
| 2. Vercel Cron | `/api/keep-alive` | daily (`0 5 * * *`) | the deploy breaks; Hobby cron limits change |
| 3. GitHub Actions | `.github/workflows/keepalive.yml` | twice daily | repo has no commits for 60 days |

Layer 1 is the primary — it's the only one with no external dependency. Layers
2 and 3 are redundancy, and each writes a distinguishable `last_source` value
so you can tell which ones are actually firing.

### Layer 1 — in-database (already deployed)

`public.keepalive` is a single-row heartbeat table.
`public.keepalive_ping(source text)` is a `security definer` RPC that bumps it,
throttled to one write per 60 seconds.

The `pg_cron` job doesn't call the function directly — it POSTs to the
project's own public REST endpoint via `pg_net`, so the request leaves the box
and comes back through the API gateway. An internal `SELECT` might not count
as user activity; an authenticated PostgREST request certainly does.

```sql
select cron.schedule(
  'keepalive-internal',
  '7 */6 * * *',
  $job$
  select net.http_post(
    url     := 'https://jdzeglttufiyfjmmgwqv.supabase.co/rest/v1/rpc/keepalive_ping',
    body    := jsonb_build_object('source', 'pg_cron'),
    headers := jsonb_build_object(
      'Content-Type',  'application/json',
      'apikey',        '<anon key>',
      'Authorization', 'Bearer <anon key>'
    )
  );
  $job$
);
```

Schema lives in `supabase/migrations/20260807161000_keepalive_heartbeat.sql`
and `..._20260807161300_keepalive_ping_throttle.sql`. Both are already applied
to the remote project; they're committed so a reset doesn't lose them.

### Layer 2 — Vercel Cron

`src/app/api/keep-alive/route.ts`, scheduled by `vercel.json`. Rewritten to:

- **fail open** when `CRON_SECRET` is unset, and accept Vercel's `x-vercel-cron`
  header as an alternative to the bearer token
- call `keepalive_ping` so the heartbeat records that this layer fired
- issue three additional counts across `profiles`, `drafts`, and `proofs`

Still worth setting `CRON_SECRET` in Vercel (Settings → Environment Variables,
Production) using the value already in `.env.local` — failing open is a safety
net, not the intended configuration.

### Layer 3 — GitHub Actions

`.github/workflows/keepalive.yml`. Needs two repo secrets under
**Settings → Secrets and variables → Actions**:

| Secret | Value |
| --- | --- |
| `SUPABASE_URL` | `https://jdzeglttufiyfjmmgwqv.supabase.co` |
| `SUPABASE_ANON_KEY` | the project's anon key |

Run it once from the Actions tab after pushing to confirm HTTP 200.

## Checking on it

```sql
-- START HERE. One row per layer, with staleness. A layer that has stopped
-- shows an age far larger than its schedule; a layer that never worked is
-- absent entirely.
select * from public.keepalive_status order by source;
--  source         | last_seen            | age
--  pg_cron        | ...                  | < 6h    expected
--  vercel_cron    | ...                  | < 24h   expected
--  github_actions | ...                  | < 12h   expected (if installed)

-- Aggregate heartbeat
select last_ping_at, ping_count, last_source, now() - last_ping_at as age
from public.keepalive;

-- Did the internal cron fire, and did it succeed?
select status, return_message, start_time
from cron.job_run_details
where jobid = (select jobid from cron.job where jobname = 'keepalive-internal')
order by start_time desc limit 10;

-- Did the outbound HTTP call return 200? (pg_net prunes this every ~6h)
select id, status_code, error_msg, created
from net._http_response order by id desc limit 10;
```

If `keepalive_status` is missing a row for `vercel_cron` or `github_actions`,
that layer has never successfully run. Don't infer this from `last_source` —
the 6-hourly `pg_cron` job overwrites it and will mask a dead layer.

A scheduled Cowork task (`supabase-keepalive-check`) reads this table every
Monday at 09:00 and reports if the heartbeat has gone stale.

## Security note

`keepalive_ping` is `SECURITY DEFINER` and executable by `anon`, because the
pingers are unauthenticated. This raises a WARN in the Supabase security linter
(`0028_anon_security_definer_function_executable`) and is intentional. The
function pins `search_path`, takes one text label as its only argument, touches
exactly one fixed row, and throttles writes to one per 60 seconds.

To remove the public write surface entirely, revoke `anon`/`authenticated`
execute and switch all three pingers to the service-role key — all three run
server-side, so none of them need a browser-safe key.

## The honest limit

Supabase's inactivity heuristic is not documented precisely; the docs say only
that "a few user requests to the database each day" is typically enough. This
setup produces 5–7 authenticated requests per day, each running a real write
and several reads, which should clear the bar comfortably. It is still a
workaround for a policy Supabase chose deliberately, and they can change the
heuristic without notice.

The only mechanism with a guarantee is the Pro plan — $25/month, org-wide,
paid projects are exempt from inactivity pausing. Per the current plan that's
deferred until the first real paying checkout. This keepalive is the bridge to
that point, not a replacement for it.

## Removing it

```sql
select cron.unschedule('keepalive-internal');
drop function if exists public.keepalive_ping(text);
drop table if exists public.keepalive;
```

Then delete `src/app/api/keep-alive/`, the `crons` block in `vercel.json`, and
`.github/workflows/keepalive.yml`.
