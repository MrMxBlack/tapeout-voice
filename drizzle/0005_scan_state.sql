ALTER TABLE profile_cache ADD COLUMN cursor TEXT;
--> statement-breakpoint
ALTER TABLE profile_cache ADD COLUMN scan_state TEXT NOT NULL DEFAULT 'partial';
--> statement-breakpoint
ALTER TABLE profile_cache ADD COLUMN last_error TEXT;
