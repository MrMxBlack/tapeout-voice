CREATE INDEX IF NOT EXISTS idx_profile_cache_queue ON profile_cache (scan_state, replies_state, fetched_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_profile_cache_top_refresh ON profile_cache (last_top_refresh_at, fetched_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_community_posts_status ON community_posts (substr(url, instr(url, '/status/') + 8));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_post_decisions_status ON post_decisions (username_key, substr(url, instr(url, '/status/') + 8));
