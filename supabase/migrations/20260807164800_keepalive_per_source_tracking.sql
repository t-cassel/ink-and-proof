-- 20260807164800_keepalive_per_source_tracking.sql
--
-- Already applied to the remote project (jdzeglttufiyfjmmgwqv).
--
-- Problem this fixes: `last_source` records only whichever layer pinged most
-- recently. The pg_cron job runs every 6h, so it overwrites the field and
-- masks a dead Vercel or GitHub layer — exactly the kind of silent failure
-- that let the original keepalive sit broken for three weeks.
--
-- Now each source gets its own last-seen timestamp in a jsonb map, readable
-- via public.keepalive_status.

alter table public.keepalive
  add column if not exists sources jsonb not null default '{}'::jsonb;

drop function if exists public.keepalive_ping(text);

create function public.keepalive_ping(source text default 'unknown')
returns table (last_ping_at timestamptz, ping_count bigint, sources jsonb)
language plpgsql
security definer
set search_path = public
as $$
declare
  src text := coalesce(nullif(source, ''), 'unknown');
begin
  update public.keepalive k
     set last_ping_at = now(),
         ping_count   = k.ping_count + 1,
         last_source  = src,
         sources      = k.sources || jsonb_build_object(src, now())
   where k.id = 1
     and k.last_ping_at < now() - interval '60 seconds';

  return query
  select k.last_ping_at, k.ping_count, k.sources
  from public.keepalive k where k.id = 1;
end;
$$;

revoke all on function public.keepalive_ping(text) from public;
grant execute on function public.keepalive_ping(text) to anon, authenticated, service_role;

-- One row per layer, with staleness. This is the table to read when asking
-- "which layers are actually alive?"
create or replace view public.keepalive_status as
select
  s.key                                   as source,
  (s.value #>> '{}')::timestamptz         as last_seen,
  now() - (s.value #>> '{}')::timestamptz as age
from public.keepalive k, jsonb_each(k.sources) s
where k.id = 1;

grant select on public.keepalive_status to anon, authenticated, service_role;
