CREATE TABLE IF NOT EXISTS listings (
  user_id TEXT PRIMARY KEY,      -- Kick user id (proves who owns it)
  handle TEXT NOT NULL,          -- Kick username, taken from Kick, never typed
  avatar TEXT,
  size TEXT NOT NULL,
  vibes TEXT NOT NULL,           -- JSON array
  games TEXT NOT NULL,           -- JSON array
  schedule TEXT,
  about TEXT,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  handle TEXT NOT NULL,
  avatar TEXT,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  listing_user_id TEXT NOT NULL,
  reason TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reviews (
  streamer_id TEXT NOT NULL,     -- Kick user id of the streamer being reviewed
  reviewer_id TEXT NOT NULL,     -- Kick user id of the reviewer (signed in)
  reviewer_handle TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body TEXT,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (streamer_id, reviewer_id)
);
