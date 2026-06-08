-- ─────────────────────────────────────────────
-- Google Docs import support
-- ─────────────────────────────────────────────

-- 1. Add provenance column to proofs
ALTER TABLE public.proofs
  ADD COLUMN provenance text NOT NULL DEFAULT 'native'
  CONSTRAINT proofs_provenance_check
  CHECK (provenance IN ('native', 'google_docs_import'));

-- 2. Widen drafts.status to allow 'imported'
-- The inline check in the initial schema generates the name drafts_status_check.
ALTER TABLE public.drafts
  DROP CONSTRAINT drafts_status_check;

ALTER TABLE public.drafts
  ADD CONSTRAINT drafts_status_check
  CHECK (status IN ('drafting', 'finalized', 'imported'));

-- 3. Import provenance table
CREATE TABLE public.import_provenance (
  id                      uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  draft_id                uuid        NOT NULL REFERENCES public.drafts(id) ON DELETE CASCADE,
  user_id                 uuid        NOT NULL REFERENCES public.profiles(id),
  source                  text        NOT NULL DEFAULT 'google_docs',
  google_doc_id           text        NOT NULL,
  google_doc_url          text        NOT NULL,
  google_account_email    text,
  raw_changelog           jsonb       NOT NULL,
  reconstructed_text_hash text        NOT NULL,
  scraped_text_hash       text        NOT NULL,
  reconciled              boolean     NOT NULL DEFAULT false,
  typing_features         jsonb,
  synthetic_flags         jsonb,
  created_at              timestamptz NOT NULL DEFAULT now()
);

-- 4. RLS — no public read; owner-only SELECT/INSERT/UPDATE
ALTER TABLE public.import_provenance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "import_provenance: owner select"
  ON public.import_provenance FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "import_provenance: owner insert"
  ON public.import_provenance FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "import_provenance: owner update"
  ON public.import_provenance FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
