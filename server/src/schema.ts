import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const profileCache = sqliteTable("profile_cache", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  usernameKey: text("username_key").notNull().unique(),
  username: text("username").notNull(),
  scanned: integer("scanned").notNull(),
  scannedFrom: text("scanned_from"),
  scannedTo: text("scanned_to"),
  found: integer("found").notNull(),
  postsJson: text("posts_json").notNull(),
  fetchedAt: integer("fetched_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  cursor: text("cursor"),
  scanState: text("scan_state").notNull().default("partial"),
  repliesCursor: text("replies_cursor"),
  repliesScanned: integer("replies_scanned").notNull().default(0),
  repliesState: text("replies_state").notNull().default("pending"),
  postsFrom: text("posts_from"),
  repliesFrom: text("replies_from"),
  postsTo: text("posts_to"),
  repliesTo: text("replies_to"),
  lastError: text("last_error"),
  lastTopRefreshAt: integer("last_top_refresh_at", { mode: "timestamp_ms" }),
  totalPosts: integer("total_posts"),
});

export const listingState = sqliteTable("listing_state", {
  id: integer("id").primaryKey(),
  pausedUntil: integer("paused_until").notNull().default(0),
  pauseMs: integer("pause_ms").notNull().default(60000),
  lastRefusalAt: integer("last_refusal_at").notNull().default(0),
  cautiousUntil: integer("cautious_until").notNull().default(0),
  hedgeSuppressedUntil: integer("hedge_suppressed_until").notNull().default(0),
  nextStartAt: integer("next_start_at").notNull().default(0),
  fxPausedUntil: integer("fx_paused_until").notNull().default(0),
  fxFailStreak: integer("fx_fail_streak").notNull().default(0),
  fxProfilePausedUntil: integer("fx_profile_paused_until").notNull().default(0),
  fxProfileFailStreak: integer("fx_profile_fail_streak").notNull().default(0),
});

export const trackingRequests = sqliteTable("tracking_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull(),
  createdAt: integer("created_at").notNull(),
});

export const communityPosts = sqliteTable("community_posts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull(),
  url: text("url").notNull(),
  date: text("date").notNull(),
  title: text("title").notNull(),
  views: integer("views").notNull(),
  likes: integer("likes").notNull(),
  replies: integer("replies").notNull(),
  reposts: integer("reposts").notNull(),
  createdAt: integer("created_at").notNull(),
});

export const postDecisions = sqliteTable("post_decisions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  usernameKey: text("username_key").notNull(),
  url: text("url").notNull(),
  included: integer("included").notNull(),
  createdAt: integer("created_at").notNull(),
});

export const mentionLeads = sqliteTable("mention_leads", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  handleKey: text("handle_key").notNull(),
  handle: text("handle").notNull(),
  sourceKey: text("source_key").notNull(),
  mentions: integer("mentions").notNull().default(0),
  updatedAt: integer("updated_at").notNull(),
});

export const boardSnapshot = sqliteTable("board_snapshot", {
  id: integer("id").primaryKey(),
  seedKey: text("seed_key").notNull(),
  payload: text("payload").notNull(),
  computedAt: integer("computed_at").notNull().default(0),
});
