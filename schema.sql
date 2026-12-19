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
