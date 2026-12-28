CREATE TABLE board_snapshot (
  id INTEGER PRIMARY KEY,
  seed_key TEXT NOT NULL,
  payload TEXT NOT NULL,
  computed_at INTEGER NOT NULL
);
