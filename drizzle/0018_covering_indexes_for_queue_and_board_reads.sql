CREATE INDEX IF NOT EXISTS idx_profile_cache_queue_cover ON profile_cache (fetched_at, username_key, username, scanned, found, scan_state, replies_state, replies_scanned, replies_cursor, last_top_refresh_at, last_error, total_posts);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_profile_cache_board_cover ON profile_cache (found DESC, fetched_at DESC, username_key, username, scanned, scanned_from, scanned_to, last_top_refresh_at, scan_state, replies_scanned, posts_from, replies_from, posts_to, replies_to, replies_state, last_error, total_posts);
