CREATE TABLE post_decisions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username_key TEXT NOT NULL,
  url TEXT NOT NULL,
  included INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(username_key, url)
);
