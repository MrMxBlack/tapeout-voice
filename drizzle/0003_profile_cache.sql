CREATE TABLE profile_cache (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username_key TEXT NOT NULL UNIQUE,
  username TEXT NOT NULL,
  scanned INTEGER NOT NULL,
  scanned_from TEXT,
  scanned_to TEXT,
  found INTEGER NOT NULL,
  posts_json TEXT NOT NULL,
  fetched_at INTEGER NOT NULL
);
