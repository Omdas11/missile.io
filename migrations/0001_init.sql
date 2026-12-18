-- missile.io on Cloudflare D1 (replaces Firestore `runs` + `leaderboard`).
-- All timestamps are integer milliseconds since the Unix epoch (server time).

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,               -- 'g:<google sub>'
  google_sub TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL DEFAULT 'Pilot',
  avatar TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,               -- opaque random token (HttpOnly cookie)
  user_id TEXT NOT NULL REFERENCES users(id),
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

-- One row per run, created by the Worker when a signed-in pilot launches.
-- started_at is server-set, so nobody can backdate a run to fake play time.
CREATE TABLE IF NOT EXISTS runs (
  run_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  difficulty TEXT NOT NULL DEFAULT 'normal',
  started_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_runs_user ON runs(user_id);

-- One row per submitted score. run_id is the primary key, so each run can
-- only ever submit once (single-use, like the old Firestore doc id rule).
CREATE TABLE IF NOT EXISTS leaderboard (
  run_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  name TEXT NOT NULL DEFAULT 'Pilot',
  avatar TEXT NOT NULL DEFAULT '',
  score INTEGER NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'normal',
  duration REAL NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_leaderboard_score ON leaderboard(score DESC);
