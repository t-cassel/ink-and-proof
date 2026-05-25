-- Change free-tier quota from per-month to lifetime.
--
-- The pg_cron reset job described in 20240005000000_proofs_quota.sql was
-- commented out and never activated, so there is no cron job to drop.

-- 1. Rename the counter column.
ALTER TABLE public.profiles
  RENAME COLUMN proofs_this_month TO proofs_total;

-- 2. Replace the increment function (old name dropped atomically).
DROP FUNCTION IF EXISTS public.increment_proofs_this_month(uuid);

CREATE OR REPLACE FUNCTION public.increment_proofs_total(p_user_id uuid)
RETURNS void
LANGUAGE sql
AS $$
  UPDATE public.profiles
  SET proofs_total = proofs_total + 1
  WHERE id = p_user_id;
$$;

GRANT EXECUTE ON FUNCTION public.increment_proofs_total(uuid) TO authenticated;

-- 3. Drop the old monthly-window helper (counted from the proofs table;
--    unused in application code — quota checks read the column directly).
DROP FUNCTION IF EXISTS public.get_proofs_this_month(uuid);
