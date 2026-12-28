ALTER TABLE profile_cache ADD COLUMN replies_cursor text;
--> statement-breakpoint
ALTER TABLE profile_cache ADD COLUMN replies_scanned integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE profile_cache ADD COLUMN replies_state text NOT NULL DEFAULT 'pending';
