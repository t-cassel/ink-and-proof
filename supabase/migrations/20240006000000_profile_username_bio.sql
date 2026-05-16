-- ─────────────────────────────────────────────
-- Add username and bio to profiles
-- ─────────────────────────────────────────────

alter table public.profiles
  add column username text unique,
  add column bio      text;

-- Usernames must be 3–30 lowercase letters and digits only
alter table public.profiles
  add constraint username_format
    check (username is null or username ~ '^[a-z0-9]{3,30}$');

-- Index for fast lookup by username (used by public archive pages)
create unique index profiles_username_idx on public.profiles (username)
  where username is not null;
