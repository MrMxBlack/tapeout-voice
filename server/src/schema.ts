import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const trackingRequests = sqliteTable("tracking_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  username: text("username").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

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
  // Round 190: the account's total post count as the listing
  // page's own profile header reports it (the Tweets stat),
  // read off pages the scan already fetches. Null until a
  // listing page has been read; it only ever sizes the
  // remaining history, never certifies completeness.
  totalPosts: integer("total_posts"),
});

export const postDecisions = sqliteTable("post_decisions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  usernameKey: text("username_key").notNull(),
  url: text("url").notNull(),
  included: integer("included").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

// Handles mentioned by a counted creator in any scanned post,
// TapeOut or not (round 80). Discovery used to see only mentions
// inside stored TapeOut posts, so a creator named by several
// board accounts in ordinary posts never entered the pool and
// the clean candidate list dried up while intake capacity sat
// unused. One row per mentioned handle per mentioning account;
// discovery qualifies on distinct mentioning accounts, so
// re-reading a page cannot inflate a lead past the bar.
export const mentionLeads = sqliteTable("mention_leads", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  handleKey: text("handle_key").notNull(),
  handle: text("handle").notNull(),
  sourceKey: text("source_key").notNull(),
  mentions: integer("mentions").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

// Round 187: the listing source's rate-limit state (pause,
// ladder, cautious window, hedge suppression, pace clock)
// lived only in process memory, so every publish reload
// forgot a refusal the source had just sent and the next
// run burst four workers into it again. One row carries
// that state across reloads; timestamps are epoch ms.
export const listingState = sqliteTable("listing_state", {
  id: integer("id").primaryKey(),
  pausedUntil: integer("paused_until").notNull().default(0),
  pauseMs: integer("pause_ms").notNull().default(60000),
  lastRefusalAt: integer("last_refusal_at").notNull().default(0),
  cautiousUntil: integer("cautious_until").notNull().default(0),
  hedgeSuppressedUntil: integer("hedge_suppressed_until").notNull().default(0),
  nextStartAt: integer("next_start_at").notNull().default(0),
  // Round 189: the FxTwitter newest page answers in
  // windows and then 404/500 for every account. Its
  // failure streak and cooldown persist beside the
  // listing state, so a publish reload or the next
  // scheduled run does not spend four more paced
  // attempts rediscovering a closed window.
  fxPausedUntil: integer("fx_paused_until").notNull().default(0),
  fxFailStreak: integer("fx_fail_streak").notNull().default(0),
  // Round 194: the FxTwitter profile read that sizes an
  // account's total post count answers in its own window,
  // separate from the newest page and the single-status
  // read, so its failure streak and cooldown persist
  // beside theirs instead of borrowing them.
  fxProfilePausedUntil: integer("fx_profile_paused_until").notNull().default(0),
  fxProfileFailStreak: integer("fx_profile_fail_streak").notNull().default(0),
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
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

// Round 226: persisted leaderboard snapshot. The board
// summaries lived only in process memory, so every publish
// reload re-read and re-parsed every stored post list
// before the first screen could show totals or rows, and
// the capture sat in loading placeholders. One row holds
// the last computed board payload; reads return it at
// once and refresh behind when stale.
export const boardSnapshot = sqliteTable("board_snapshot", {
  id: integer("id").primaryKey(),
  seedKey: text("seed_key").notNull(),
  payload: text("payload").notNull(),
  computedAt: integer("computed_at").notNull().default(0),
});
