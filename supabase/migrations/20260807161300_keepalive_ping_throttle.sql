-- 20260807161300_keepalive_ping_throttle.sql
--
-- Already applied to the remote project (jdzeglttufiyfjmmgwqv).
--
-- The RPC is anon-callable by design (the pingers are unauthenticated), so
-- throttle writes to at most one per 60s. Legitimate layers are staggered by
-- hours; this only caps write amplification if the endpoint is ever hammered.
-- The function still returns the current heartbeat on every call, so callers
-- cannot distinguish a throttled call from an accepted one.

create or replace function public.keepalive_ping(source text default 'unknown')
returns table (last_ping_at timestamptz, ping_count bigint)
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.keepalive k
     set last_ping_at = now(),
         ping_count   = k.ping_count + 1,
         last_source  = coalesce(source, 'unknown')
   where k.id = 1
     and k.last_ping_at < now() - interval '60 seconds';

  return query
  select k.last_ping_at, k.ping_count from public.keepalive k where k.id = 1;
end;
$$;

revoke all on function public.keepalive_ping(text) from public;
grant execute on function public.keepalive_ping(text) to anon, authenticated, service_role;
