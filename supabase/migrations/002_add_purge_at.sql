-- User-visible expiry stays on expires_at (10 min). purge_at controls DB/storage removal (24 hr).

ALTER TABLE files ADD COLUMN IF NOT EXISTS purge_at TIMESTAMPTZ;
ALTER TABLE messages ADD COLUMN IF NOT EXISTS purge_at TIMESTAMPTZ;

-- Backfill: retain existing rows for up to 24h from creation
UPDATE files
SET purge_at = created_at + INTERVAL '24 hours'
WHERE purge_at IS NULL;

UPDATE messages
SET purge_at = created_at + INTERVAL '24 hours'
WHERE purge_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_files_purge_at ON files(purge_at) WHERE purge_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_messages_purge_at ON messages(purge_at) WHERE purge_at IS NOT NULL;
