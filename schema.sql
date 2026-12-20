CREATE TABLE IF NOT EXISTS portfolio_vouches (
  discord_id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  avatar_url TEXT,
  message VARCHAR(500) NOT NULL
    CHECK (char_length(message) BETWEEN 5 AND 500),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS portfolio_vouches_created_at_idx
  ON portfolio_vouches (created_at DESC);

-- Private evidence that a vouch author acknowledged the applicable legal notices.
-- Existing vouches remain valid; their consent fields are NULL until a new vouch is submitted.
ALTER TABLE portfolio_vouches
  ADD COLUMN IF NOT EXISTS terms_version TEXT,
  ADD COLUMN IF NOT EXISTS privacy_version TEXT,
  ADD COLUMN IF NOT EXISTS accepted_at TIMESTAMPTZ;


-- Private moderation state. Hidden vouches remain stored for owner review but
-- are excluded from the public portfolio feed.
ALTER TABLE portfolio_vouches
  ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT TRUE;
