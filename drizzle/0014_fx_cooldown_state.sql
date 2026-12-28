ALTER TABLE listing_state ADD COLUMN fx_paused_until INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE listing_state ADD COLUMN fx_fail_streak INTEGER NOT NULL DEFAULT 0;
