# Architecture

## Runtime shape

TapeOut Voice is a TypeScript hosted web artifact with a React client, typed server actions and SQLite storage.

The client never calls free X sources directly. All source reads, scan state and writes go through server actions. That keeps source pacing, cooldowns, queue fairness and abuse guards in one place.

## Client

Main file: `client/src/App.tsx`

Responsibilities:

- English and Chinese interface.
- Username search with no suggestion list.
- Leaderboard and sorting.
- Profile view with coverage, rank, chart, best post and post lists.
- Likely post include and exclude controls.
- Paste post links.
- Tracking request form.
- Manual fallback form with username and post link only.
- Share card PNG generation in the browser canvas.
- Copy share text with fallback status.
- Recent searches capped at two in local storage.
- Last board shown from local storage on repeat visits while fresh data loads behind it.
- Online recovery refetch after connectivity returns.

Styling lives in `client/src/theme.css`. The layout is phone first, with desktop composition as an enhancement.

## Server actions

Main file: `server/src/actions.ts`

Published actions:

- `searchProfile`: first look for any public username, cache result and queue lifetime scan.
- `advanceScans`: scheduled scan worker. Advances queued accounts within a time budget.
- `queueKnownAccounts`: scheduled discovery intake when not frozen.
- `listCachedProfiles`: leaderboard summaries and totals from stored snapshot and profile rows.
- `getCachedProfile`: one cached profile with counted and likely post lists.
- `enrichTop`: background exact pass for newest posts.
- `continueScan`: continue one account scan from stored cursors.
- `addPostLinks`: verify and count pasted X post links.
- `setDecision`: save include or exclude choice for a likely post.
- `listDecisions`: decisions for one account.
- `listAllDecisions`: all decisions for board totals.
- `listCommunity`: manual posts and tracking request summary.
- `requestTracking`: save a tracking request.
- `addCommunityPost`: verify a manual post link and save it separately from counted totals.

## Free source layer

The server reads public data through free sources only:

- Nitter compatible listing hosts for main timeline and replies pages.
- The same listing hosts for RSS fallback.
- FxTwitter for newest page, profile total sizing and exact single post reads.
- X syndication timeline data as fallback.
- Public web search discovery for post IDs as fallback.

Source protection includes:

- Listing gate with normal and cautious widths.
- Person searches can use extra slots ahead of background work.
- Listing pace after refusals.
- HTTP 429 pause ladder with Retry After handling where present.
- Single probe recovery after pause.
- Hedge suppression after refusals.
- Separate persisted cooldowns for FxTwitter newest page, exact reads and profile reads.
- Byte capped source response reads.
- Same username search coalescing.
- Same post exact read coalescing.
- Same paste batch coalescing by status IDs.

## Scan queue

Each account has main feed and replies feed state. A scan pages backwards from newest to oldest and stores cursors so work resumes across runs.

During the release sprint until before 08:00 Dhaka on Dec 29, 2026:

- Discovery intake is frozen.
- Background budget goes to counted Partial accounts.
- Incomplete histories nearest finish come first.
- Due history complete stale newest end rechecks interleave one in eight, and the bench holds that order for the whole scan run so a refresh cannot seat another stale place first.
- Fresh-end incomplete histories within about 6,000 posts of their total take the 60 second finish batch, retry a timeout or source 502 stop after one schedule cycle, and order ahead of stale-end histories up to about 6,100 posts nearer their finish, while a stale end still inside fourteen days orders only about 1,600 posts further back; a fresh-end history whose older newest end sits six or seven days back orders nearer still. Within 1,500 they also take the longer near batch.
- Stale recheck interval is tiered by older newest end age: 2, 4, 8 and 24 hours.
- Lifetime complete accounts are not rechecked except those near the freshness boundary, older newest end six or seven days back, on a two hour cycle.
- Found zero, likely only and waiting work pauses.
- Searched usernames still get a first look.
- Each run patches changed accounts into the stored board snapshot.

After the sprint deadline, normal discovery, floors, caps and refresh cadence return in code.

## Counting

A post counts when the post itself, quoted post, embedded post, article content, links, media descriptions, poll choices, live broadcast details, community context or thread context shows a confirmed TapeOut signal. Weak or generic signals become likely and stay out of totals until included.

Reposts of other people do not count. A reply in a TapeOut thread can count even when the reply text has no keyword.

The exact signal list is intentionally large and lives in `server/src/actions.ts` and the methodology copy in `client/src/App.tsx`. Public X handles appear there as counting signals and seed or starter accounts. They are public project data, not credentials or private user data.

## Data model

Schema file: `server/src/schema.ts`

Tables:

- `tracking_requests`: requested usernames and creation time.
- `profile_cache`: username key, display username, scanned count, date ranges, found count, post JSON, cursors, feed states, progress dates, last error, last top refresh and total post sizing.
- `post_decisions`: username key, post URL and included flag.
- `mention_leads`: mentioned handle, mentioning account and mention count.
- `listing_state`: persisted listing pause, cautious window, hedge suppression, pace clock and FxTwitter cooldown state.
- `community_posts`: verified manual fallback posts kept separate from counted totals.
- `board_snapshot`: seed key, leaderboard payload JSON and computed time.

Migrations live in `drizzle/` and must be applied in filename order by the hosted runtime.

## Abuse and load guards

- Username schema accepts only valid X username shape.
- X post URL schema accepts only X or Twitter status URLs.
- Paste input is capped at 30,000 characters and 100 links per batch.
- Manual posts require verified author match and verified metrics.
- Manual caps: 500 per account and 5,000 total.
- Tracking cap: 10,000 distinct usernames.
- Likely decisions only apply to stored likely posts for that account.
- Scan slots, waiter caps and waiter timeout bound background and person work.
- Write slot and keyed locks bound concurrent writes.
- Board and post lists render in slices starting at 50.
- Post titles render as React text. No raw HTML injection path is used.
- External links open with `target="_blank"` and `rel="noreferrer"`.

Known design risk: likely include and exclude decisions are global, not per viewer. The interface says an included likely post joins every total. The choice is bounded to stored likely posts and reversible, but one visitor can change totals for everyone.

## Hosted limits

This repository does not include the hosted runtime, scheduler definitions, production database, run history, share state or `@hatch/space-sdk`. A plain clone will not run outside a compatible hosted runtime until those pieces are provided or replaced.
