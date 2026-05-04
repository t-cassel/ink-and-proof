-- 1. Add monthly proof counter to profiles.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS proofs_this_month int NOT NULL DEFAULT 0;

-- 2. Atomic increment called after each proof insert.
CREATE OR REPLACE FUNCTION public.increment_proofs_this_month(p_user_id uuid)
RETURNS void
LANGUAGE sql
AS $$
  UPDATE public.profiles
  SET proofs_this_month = proofs_this_month + 1
  WHERE id = p_user_id;
$$;

GRANT EXECUTE ON FUNCTION public.increment_proofs_this_month(uuid) TO authenticated;

-- 3. Monthly reset via pg_cron.
--
-- To enable:
--   1. Supabase dashboard → Database → Extensions → enable pg_cron
--   2. Run the statement below once:
--
-- SELECT cron.schedule(
--   'reset-monthly-proofs',
--   '0 0 1 * *',
--   'UPDATE public.profiles SET proofs_this_month = 0'
-- );
