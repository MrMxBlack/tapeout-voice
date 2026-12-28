CREATE INDEX IF NOT EXISTS idx_post_decisions_user_id ON post_decisions (username_key, id DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_community_posts_url ON community_posts (url);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_community_posts_user ON community_posts (lower(username));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_tracking_requests_user ON tracking_requests (lower(username));
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_profile_cache_found ON profile_cache (found DESC, fetched_at DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_profile_cache_scanned ON profile_cache (scanned, fetched_at);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_profile_cache_fetched ON profile_cache (fetched_at);
