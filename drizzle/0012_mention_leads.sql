CREATE TABLE mention_leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  handle_key TEXT NOT NULL,
  handle TEXT NOT NULL,
  source_key TEXT NOT NULL,
  mentions INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX mention_leads_handle_source ON mention_leads (handle_key, source_key);
--> statement-breakpoint
CREATE INDEX mention_leads_handle ON mention_leads (handle_key);
