-- Allow opaque encrypted blobs (TSE1 / AES-256-GCM) in Supabase Storage
-- and give headroom for the 20-byte header + per-chunk GCM auth tags.

UPDATE storage.buckets
SET
  file_size_limit = 209780736, -- 200 MB + 64 KB encryption framing overhead
  allowed_mime_types = (
    SELECT ARRAY(
      SELECT DISTINCT unnest(
        COALESCE(allowed_mime_types, ARRAY[]::text[]) || ARRAY['application/octet-stream']
      )
    )
  )
WHERE id = 'temp-share-files';
