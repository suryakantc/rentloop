-- RentLoop Storage policies for the existing buckets:
--   product images: public downloads; authenticated uploads to the caller's UUID folder.
--   tryon-private: authenticated CRUD limited to the caller's UUID folder.
--
-- This migration does not create, rename, or update buckets. The preflight
-- checks fail closed if a bucket's expected visibility changed or if existing
-- client-role policies could overlap these rules. Review and reconcile any
-- reported policy before applying this migration.

DO $rentloop_storage_preflight$
DECLARE
  conflicting_policies text;
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM storage.buckets
    WHERE id = 'product images'
      AND name = 'product images'
      AND public = true
  ) THEN
    RAISE EXCEPTION
      'Expected existing public Storage bucket "product images" was not found or is not public.';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM storage.buckets
    WHERE id = 'tryon-private'
      AND name = 'tryon-private'
      AND public = false
  ) THEN
    RAISE EXCEPTION
      'Expected existing private Storage bucket "tryon-private" was not found or is not private.';
  END IF;

  SELECT string_agg(format('%I (%s)', policyname, cmd), ', ')
    INTO conflicting_policies
  FROM pg_policies
  WHERE schemaname = 'storage'
    AND tablename = 'objects'
    AND roles && ARRAY['anon'::name, 'authenticated'::name, 'public'::name]
    AND (
      cmd = 'ALL'
      OR (
        cmd = 'SELECT'
        AND (
          position('product images' IN coalesce(qual, '')) > 0
          OR position('tryon-private' IN coalesce(qual, '')) > 0
          OR coalesce(qual, '') !~* 'bucket_id'
        )
      )
      OR (
        cmd = 'INSERT'
        AND (
          position('product images' IN coalesce(with_check, '')) > 0
          OR position('tryon-private' IN coalesce(with_check, '')) > 0
          OR coalesce(with_check, '') !~* 'bucket_id'
        )
      )
      OR (
        cmd = 'UPDATE'
        AND (
          position('product images' IN coalesce(qual, '')) > 0
          OR position('tryon-private' IN coalesce(qual, '')) > 0
          OR position('product images' IN coalesce(with_check, '')) > 0
          OR position('tryon-private' IN coalesce(with_check, '')) > 0
          OR coalesce(qual, '') !~* 'bucket_id'
          OR coalesce(with_check, '') !~* 'bucket_id'
        )
      )
      OR (
        cmd = 'DELETE'
        AND (
          position('product images' IN coalesce(qual, '')) > 0
          OR position('tryon-private' IN coalesce(qual, '')) > 0
          OR coalesce(qual, '') !~* 'bucket_id'
        )
      )
    );

  IF conflicting_policies IS NOT NULL THEN
    RAISE EXCEPTION
      'Potentially overlapping Storage policies found: %. Review storage.objects policies before applying the RentLoop migration.',
      conflicting_policies;
  END IF;
END;
$rentloop_storage_preflight$;

-- Public bucket downloads are served by the bucket's public setting; no
-- public SELECT policy is added, so anonymous object listing stays restricted.
-- Product images must be stored below the caller's UUID folder, for example:
-- <user-uuid>/<product-uuid>/<filename>.
CREATE POLICY "RentLoop users upload own product images"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'product images'
    AND (storage.foldername(name))[1] = (select auth.uid()::text)
  );

-- Private try-on objects are fully accessible only within the caller's UUID folder.
CREATE POLICY "RentLoop users view own try-on images"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'tryon-private'
    AND (storage.foldername(name))[1] = (select auth.uid()::text)
  );

CREATE POLICY "RentLoop users upload own try-on images"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'tryon-private'
    AND (storage.foldername(name))[1] = (select auth.uid()::text)
  );

CREATE POLICY "RentLoop users update own try-on images"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'tryon-private'
    AND (storage.foldername(name))[1] = (select auth.uid()::text)
  )
  WITH CHECK (
    bucket_id = 'tryon-private'
    AND (storage.foldername(name))[1] = (select auth.uid()::text)
  );

CREATE POLICY "RentLoop users delete own try-on images"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'tryon-private'
    AND (storage.foldername(name))[1] = (select auth.uid()::text)
  );
