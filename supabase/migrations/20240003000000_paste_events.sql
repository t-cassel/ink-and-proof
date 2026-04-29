-- ─────────────────────────────────────────────
-- paste_events
--
-- Tracks every paste action in the editor.
-- pasted_length is the plain-text character count of clipboard content.
-- Used in behavioral analysis: frequent large pastes lower the tier score
-- toward ai_research / human_directed (indicates imported AI content).
-- ─────────────────────────────────────────────
create table public.paste_events (
  id             uuid        primary key default gen_random_uuid(),
  draft_id       uuid        not null references public.drafts on delete cascade,
  session_id     uuid        references public.sessions on delete set null,
  user_id        uuid        not null references public.profiles on delete cascade,
  pasted_length  integer     not null check (pasted_length >= 0),
  created_at     timestamptz not null default now()
);

alter table public.paste_events enable row level security;

create policy "paste_events: owner select"
  on public.paste_events for select
  using (auth.uid() = user_id);

create policy "paste_events: owner insert"
  on public.paste_events for insert
  with check (auth.uid() = user_id);


-- ─────────────────────────────────────────────
-- get_paste_stats
--
-- Returns aggregate paste behaviour for a single draft.
-- Called during tier assignment to weight AI-import signals.
--
-- Heuristic used in tier scoring:
--   max_paste_length >= 500  → strong signal of AI import
--   paste_count >= 10        → moderate signal of heavy reliance on pasting
-- ─────────────────────────────────────────────
create or replace function public.get_paste_stats(p_draft_id uuid)
returns table (paste_count integer, max_paste_length integer)
language sql
stable
security definer
set search_path = public
as $$
  select
    count(*)::integer            as paste_count,
    coalesce(max(pasted_length), 0)::integer as max_paste_length
  from public.paste_events
  where draft_id = p_draft_id;
$$;

grant execute on function public.get_paste_stats(uuid) to authenticated;
