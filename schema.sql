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


-- Editable Current/Past Work entries used by the public portfolio and owner dashboard.
CREATE TABLE IF NOT EXISTS portfolio_experience (
  id TEXT PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('current', 'past')),
  category VARCHAR(120) NOT NULL DEFAULT '',
  org_url TEXT NOT NULL DEFAULT '',
  description VARCHAR(2000) NOT NULL DEFAULT '',
  period VARCHAR(120) NOT NULL DEFAULT '',
  role VARCHAR(160) NOT NULL DEFAULT '',
  image_key VARCHAR(80) NOT NULL DEFAULT '',
  image_path VARCHAR(500) NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portfolio_experience_meta (
  key TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
