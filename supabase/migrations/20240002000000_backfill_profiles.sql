-- Backfill profiles rows for any auth.users that predate the profiles table.
-- Safe to run multiple times (INSERT ... ON CONFLICT DO NOTHING).
insert into public.profiles (id, display_name)
select
  u.id,
  coalesce(
    u.raw_user_meta_data->>'display_name',
    split_part(u.email, '@', 1),
    'Anonymous'
  )
from auth.users u
where not exists (
  select 1 from public.profiles p where p.id = u.id
);
