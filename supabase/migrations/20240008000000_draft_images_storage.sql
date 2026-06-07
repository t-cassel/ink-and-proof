-- Private bucket for author-uploaded draft images.
-- Path convention: {user_id}/{draft_id}/{uuid}.{ext}
-- Public = false — access only via signed URLs (createSignedUrl).

INSERT INTO storage.buckets (id, name, public)
VALUES ('draft-images', 'draft-images', false)
ON CONFLICT (id) DO NOTHING;

-- RLS: authenticated users may only operate within their own folder,
-- identified by the first path segment matching their uid.

CREATE POLICY "draft-images: owner insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'draft-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "draft-images: owner select"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'draft-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "draft-images: owner delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'draft-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
