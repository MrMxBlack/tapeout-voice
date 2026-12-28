CREATE TABLE listing_state (
  id INTEGER PRIMARY KEY,
  paused_until INTEGER NOT NULL DEFAULT 0,
  pause_ms INTEGER NOT NULL DEFAULT 60000,
  last_refusal_at INTEGER NOT NULL DEFAULT 0,
  cautious_until INTEGER NOT NULL DEFAULT 0,
  hedge_suppressed_until INTEGER NOT NULL DEFAULT 0,
  next_start_at INTEGER NOT NULL DEFAULT 0
);
