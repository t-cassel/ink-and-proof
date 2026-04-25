-- ─────────────────────────────────────────────
-- Extensions
-- ─────────────────────────────────────────────
create extension if not exists "pgcrypto";


-- ─────────────────────────────────────────────
-- profiles
-- ─────────────────────────────────────────────
create table public.profiles (
  id               uuid primary key references auth.users on delete cascade,
  display_name     text        not null default '',
  substack_url     text,
  stripe_customer_id text,
  plan             text        not null default 'free' check (plan in ('free', 'paid')),
  created_at       timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles: owner select"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles: owner insert"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "profiles: owner update"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "profiles: owner delete"
  on public.profiles for delete
  using (auth.uid() = id);


-- ─────────────────────────────────────────────
-- Auto-create profile on signup
-- ─────────────────────────────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ─────────────────────────────────────────────
-- drafts
-- ─────────────────────────────────────────────
create table public.drafts (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references public.profiles on delete cascade,
  title      text        not null default 'Untitled',
  content    jsonb       not null default '{}',
  status     text        not null default 'drafting' check (status in ('drafting', 'finalized')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.drafts enable row level security;

create policy "drafts: owner select"
  on public.drafts for select
  using (auth.uid() = user_id);

create policy "drafts: owner insert"
  on public.drafts for insert
  with check (auth.uid() = user_id);

create policy "drafts: owner update"
  on public.drafts for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "drafts: owner delete"
  on public.drafts for delete
  using (auth.uid() = user_id);

-- Keep updated_at current automatically
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger drafts_updated_at
  before update on public.drafts
  for each row execute function public.set_updated_at();


-- ─────────────────────────────────────────────
-- sessions
-- ─────────────────────────────────────────────
create table public.sessions (
  id                 uuid        primary key default gen_random_uuid(),
  draft_id           uuid        not null references public.drafts on delete cascade,
  -- denormalised for policy checks without a join
  user_id            uuid        not null references public.profiles on delete cascade,
  started_at         timestamptz not null default now(),
  ended_at           timestamptz,
  duration_seconds   integer     not null default 0,
  word_count_start   integer     not null default 0,
  word_count_end     integer     not null default 0,
  edits_added        integer     not null default 0,
  edits_removed      integer     not null default 0,
  -- array of { ts, content } captured every 5 min
  snapshots          jsonb       not null default '[]'
);

alter table public.sessions enable row level security;

create policy "sessions: owner select"
  on public.sessions for select
  using (auth.uid() = user_id);

create policy "sessions: owner insert"
  on public.sessions for insert
  with check (auth.uid() = user_id);

create policy "sessions: owner update"
  on public.sessions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "sessions: owner delete"
  on public.sessions for delete
  using (auth.uid() = user_id);


-- ─────────────────────────────────────────────
-- proofs
-- ─────────────────────────────────────────────
create table public.proofs (
  id                      uuid        primary key default gen_random_uuid(),
  draft_id                uuid        not null references public.drafts on delete restrict,
  user_id                 uuid        not null references public.profiles on delete restrict,
  tier                    text        not null check (tier in (
                            'written_by_hand',
                            'ai_research',
                            'ai_editing',
                            'human_directed'
                          )),
  title                   text        not null,
  ai_disclosure           jsonb       not null default '{}',
  total_duration_seconds  integer     not null default 0,
  session_count           integer     not null default 0,
  edit_density            text,
  signature               text,
  public_id               text        not null unique,
  methodology_version     text        not null default 'v1',
  created_at              timestamptz not null default now()
);

alter table public.proofs enable row level security;

-- Owners can do everything
create policy "proofs: owner select"
  on public.proofs for select
  using (auth.uid() = user_id);

create policy "proofs: owner insert"
  on public.proofs for insert
  with check (auth.uid() = user_id);

create policy "proofs: owner update"
  on public.proofs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "proofs: owner delete"
  on public.proofs for delete
  using (auth.uid() = user_id);

-- Proofs are public certificates by design.
-- This policy allows any visitor (including anon) to SELECT proof rows — the
-- application always queries with a .eq('public_id', slug) filter, but Postgres
-- RLS cannot restrict based on WHERE predicates, so we allow full SELECT access.
-- All other operations remain owner-only via the policy above.
create policy "proofs: public read"
  on public.proofs for select
  using (true);


-- ─────────────────────────────────────────────
-- get_proofs_this_month
-- Single source of truth for free-tier quota checks.
-- Do not compute monthly proof counts any other way.
-- ─────────────────────────────────────────────
create or replace function public.get_proofs_this_month(p_user_id uuid)
returns integer
language sql
stable
as $$
  select count(*)::integer
  from public.proofs
  where user_id = p_user_id
    and created_at >= date_trunc('month', now())
    and created_at <  date_trunc('month', now()) + interval '1 month';
$$;

grant execute on function public.get_proofs_this_month(uuid) to authenticated;
