CREATE TABLE IF NOT EXISTS post_decisions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username_key TEXT NOT NULL,
  url TEXT NOT NULL,
  included INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(username_key, url)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS mention_leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  handle_key TEXT NOT NULL,
  handle TEXT NOT NULL,
  source_key TEXT NOT NULL,
  mentions INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS mention_leads_handle_source ON mention_leads (handle_key, source_key);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS mention_leads_handle ON mention_leads (handle_key);
