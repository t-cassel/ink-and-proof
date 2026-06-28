-- ── Tables ─────────────────────────────────────────────────────────────────────

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  org_type text not null default 'school' check (org_type in ('school','district','company')),
  seat_limit int not null default 0 check (seat_limit >= 0),
  seats_used int not null default 0 check (seats_used >= 0),
  join_mode text not null default 'auto' check (join_mode in ('auto','approve')),
  billing_email text,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  plan_status text not null default 'pending'
    check (plan_status in ('pending','active','trialing','past_due','canceled')),
  tou_version text,
  tou_accepted_at timestamptz,
  tou_accepted_by uuid references auth.users(id),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.organization_domains (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  domain text not null unique,
  verified boolean not null default false,
  verification_token text,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','admin','member')),
  status text not null default 'active' check (status in ('active','invited','pending','removed')),
  joined_at timestamptz,
  created_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

-- Link profile → covering org (nullable; additive)
alter table public.profiles add column if not exists organization_id uuid references public.organizations(id);

-- ── Indexes ─────────────────────────────────────────────────────────────────────

create index if not exists idx_org_domains_domain on public.organization_domains(domain);
create index if not exists idx_org_members_org on public.organization_members(organization_id);
create index if not exists idx_org_members_user on public.organization_members(user_id);

-- ── updated_at trigger ──────────────────────────────────────────────────────────
-- set_updated_at() was created in the initial schema migration.

drop trigger if exists set_organizations_updated_at on public.organizations;
create trigger set_organizations_updated_at before update on public.organizations
  for each row execute function public.set_updated_at();

-- ── RLS ─────────────────────────────────────────────────────────────────────────

alter table public.organizations enable row level security;
alter table public.organization_domains enable row level security;
alter table public.organization_members enable row level security;

-- Members can read their own organization
create policy "org_select_member" on public.organizations for select
  using (id = (select organization_id from public.profiles where id = auth.uid()));

-- A user can read their own membership row
create policy "org_members_select_self" on public.organization_members for select
  using (user_id = auth.uid());

-- Members can read domains of their own org
create policy "org_domains_select_member" on public.organization_domains for select
  using (organization_id = (select organization_id from public.profiles where id = auth.uid()));

-- ── Security-definer functions ───────────────────────────────────────────────────

create or replace function public.is_org_admin(p_org_id uuid, p_uid uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.organization_members
    where organization_id = p_org_id and user_id = p_uid
      and role in ('owner','admin') and status = 'active'
  );
$$;

create or replace function public.ensure_org_membership()
returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_domain text;
  v_org_id uuid;
  v_seat_limit int;
  v_seats_used int;
  v_join_mode text;
  v_existing uuid;
begin
  if v_uid is null then return; end if;

  select organization_id into v_existing from public.profiles where id = v_uid;
  if v_existing is not null then return; end if;

  select email into v_email from auth.users where id = v_uid;
  if v_email is null then return; end if;
  v_domain := lower(split_part(v_email, '@', 2));
  if v_domain = '' then return; end if;

  select o.id, o.seat_limit, o.seats_used, o.join_mode
    into v_org_id, v_seat_limit, v_seats_used, v_join_mode
  from public.organization_domains d
  join public.organizations o on o.id = d.organization_id
  where d.domain = v_domain
    and d.verified = true
    and o.plan_status in ('active','trialing','past_due')
  limit 1
  for update of o;

  if v_org_id is null then return; end if;

  if v_join_mode = 'approve' then
    insert into public.organization_members (organization_id, user_id, role, status)
    values (v_org_id, v_uid, 'member', 'pending')
    on conflict (organization_id, user_id) do nothing;
    return;
  end if;

  if v_seats_used >= v_seat_limit then
    return;
  end if;

  insert into public.organization_members (organization_id, user_id, role, status, joined_at)
  values (v_org_id, v_uid, 'member', 'active', now())
  on conflict (organization_id, user_id) do update
    set status = 'active',
        joined_at = coalesce(public.organization_members.joined_at, now());

  update public.organizations set seats_used = seats_used + 1 where id = v_org_id;
  update public.profiles set organization_id = v_org_id where id = v_uid;
end;
$$;

create or replace function public.get_org_members(p_org_id uuid)
returns table(user_id uuid, email text, display_name text, role text, status text, joined_at timestamptz)
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_org_admin(p_org_id, auth.uid()) then raise exception 'not authorized'; end if;
  return query
    select m.user_id, u.email::text, p.display_name, m.role, m.status, m.joined_at
    from public.organization_members m
    join auth.users u on u.id = m.user_id
    left join public.profiles p on p.id = m.user_id
    where m.organization_id = p_org_id
    order by m.joined_at desc nulls last, m.created_at desc;
end;
$$;

create or replace function public.approve_org_member(p_org_id uuid, p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_seat_limit int; v_seats_used int;
begin
  if not public.is_org_admin(p_org_id, auth.uid()) then raise exception 'not authorized'; end if;
  select seat_limit, seats_used into v_seat_limit, v_seats_used
    from public.organizations where id = p_org_id for update;
  if v_seats_used >= v_seat_limit then raise exception 'no seats available'; end if;
  update public.organization_members set status = 'active', joined_at = now()
    where organization_id = p_org_id and user_id = p_user_id and status = 'pending';
  if found then
    update public.organizations set seats_used = seats_used + 1 where id = p_org_id;
    update public.profiles set organization_id = p_org_id where id = p_user_id;
  end if;
end;
$$;

create or replace function public.remove_org_member(p_org_id uuid, p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_role text; v_status text;
begin
  if not public.is_org_admin(p_org_id, auth.uid()) then raise exception 'not authorized'; end if;
  select role, status into v_role, v_status from public.organization_members
    where organization_id = p_org_id and user_id = p_user_id;
  if v_role = 'owner' then raise exception 'cannot remove owner'; end if;
  update public.organization_members set status = 'removed'
    where organization_id = p_org_id and user_id = p_user_id;
  if v_status = 'active' then
    update public.organizations set seats_used = greatest(seats_used - 1, 0) where id = p_org_id;
  end if;
  update public.profiles set organization_id = null
    where id = p_user_id and organization_id = p_org_id;
end;
$$;

grant execute on function public.ensure_org_membership() to authenticated;
grant execute on function public.is_org_admin(uuid,uuid) to authenticated;
grant execute on function public.get_org_members(uuid) to authenticated;
grant execute on function public.approve_org_member(uuid,uuid) to authenticated;
grant execute on function public.remove_org_member(uuid,uuid) to authenticated;
