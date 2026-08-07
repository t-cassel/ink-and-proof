-- 20260807161000_keepalive_heartbeat.sql
--
-- Already applied to the remote project (jdzeglttufiyfjmmgwqv). Committed here
-- so the schema is reproducible and does not silently disappear on a reset.
--
-- Purpose: prevent Supabase free-tier auto-pause by generating real API +
-- database activity on a schedule.

create extension if not exists pg_net with schema extensions;

create table if not exists public.keepalive (
  id            smallint primary key default 1,
  last_ping_at  timestamptz not null default now(),
  ping_count    bigint      not null default 0,
  last_source   text        not null default 'init',
  constraint keepalive_singleton check (id = 1)
);

insert into public.keepalive (id) values (1) on conflict (id) do nothing;

alter table public.keepalive enable row level security;

drop policy if exists keepalive_public_read on public.keepalive;
create policy keepalive_public_read on public.keepalive for select using (true);

create or replace function public.keepalive_ping(source text default 'unknown')
returns table (last_ping_at timestamptz, ping_count bigint)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  update public.keepalive k
     set last_ping_at = now(),
         ping_count   = k.ping_count + 1,
         last_source  = coalesce(source, 'unknown')
   where k.id = 1
  returning k.last_ping_at, k.ping_count;
end;
$$;

revoke all on function public.keepalive_ping(text) from public;
grant execute on function public.keepalive_ping(text) to anon, authenticated, service_role;
grant select on public.keepalive to anon, authenticated, service_role;

comment on table public.keepalive is
  'Heartbeat row for anti-pause keepalive. Updated by public.keepalive_ping().';
comment on function public.keepalive_ping(text) is
  'Anti-pause heartbeat. Called via POST /rest/v1/rpc/keepalive_ping by pg_cron (internal) and external cron (Vercel/GitHub).';

-- Internal scheduler: every 6 hours, call our own public REST endpoint so the
-- request traverses the API gateway rather than staying inside the database.
-- Registered separately via cron.schedule('keepalive-internal', '7 */6 * * *', ...).
-- See docs/keepalive.md for the exact statement.
