# TapeOut Voice

TapeOut Voice is an independent community stats website for public X accounts that post about TapeOut. Search any public X username to see counted TapeOut posts, views, likes, comments, reposts, rank, scan coverage and the post list behind the totals.

It is not run by TapeOut. The official TapeOut site is https://tapeout.net.

## Screenshots

Desktop home screen, release sprint snapshot on Dec 29, 2026. Numbers change as scans continue.

![TapeOut Voice desktop home screen](docs/screenshots/home-desktop.png)

Phone home screen, release sprint snapshot on Dec 29, 2026. Numbers change as scans continue.

![TapeOut Voice phone home screen](docs/screenshots/home-mobile.png)

## Features

- Search any public X username. There is no suggestion list.
- Counted TapeOut main posts, replies and quote posts.
- Views, likes, comments and reposts for counted posts.
- Leaderboard with sorting by views, posts, likes, comments and average views per post.
- Profile pages with rank, coverage, chart, best post and counted post list.
- Likely TapeOut posts kept separate until a reader chooses to include or exclude them.
- Paste X post links to count specific posts.
- Manual fallback by username and post link only. The server verifies author, date, title and metrics from the post before saving, and manual posts stay separate from counted totals.
- Tracking requests for usernames that should join the scan queue.
- Share card as a 1600 by 900 PNG, plus copyable share text.
- English and Chinese interface and methodology.
- Recent searches capped at two.

## How it works

The first look reads the newest public posts through free public sources. The account is then queued for a lifetime scan that pages backwards from newest to oldest. Main posts and replies are scanned as separate feeds, with quote posts included in the main feed.

Free sources used by the hosted app:

- Public Nitter compatible listing hosts for timeline pages and RSS.
- FxTwitter public endpoints for newest pages, profile totals and exact post reads.
- X syndication timeline data as a fallback.
- Public web search discovery for post IDs as a fallback.
- X post links for reader facing open on X actions.

No paid X API is used. No API key is required by the source in this package.

## Partial honesty

Partial means the scan has not proved both feeds complete and current. Lifetime complete means main posts and replies were both scanned to the first post and both newest ends are current within the freshness rule in the app.

Free public sources cannot prove literal 100 percent completeness. Deleted, private, suspended, renamed or source missed posts may be absent. Quiet accounts can stay Partial when a feed has no newer post to prove the newest end is current. The interface keeps Partial visible instead of hiding that limit.

## Release sprint note

Until before 08:00 Dhaka on Dec 29, 2026, discovery intake is frozen and scan budget is directed to counted Partial accounts nearest finish, with due stale newest end rechecks interleaved one in twelve, the bench order held for the whole scan run and a late pick keeping its bench place instead of yielding to an account whose newest end is not due, fresh-end histories within about six thousand posts of their total on the longest finish batch, keeping its longer slow-page wait even when a late start caps the budget by the time left in the run, and a feed on such a history stopped on a timeout or a source 502 retrying after one schedule cycle instead of the full failure backoff, and ordering about twenty-four hundred posts further back for seventy-five minutes after such a stop so the next fresh tier pages instead of the same head retrying every run, fresh-end histories ordering ahead of stale-end histories up to about sixty-one hundred posts nearer their finish, while a stale end still inside fourteen days orders only about sixteen hundred posts further back so a near-complete history close to the freshness line can finish and take the closest-stale recheck cycle, and a fresh-end history whose older newest end already sits six or seven days back ordering nearer still so its history can land before that end goes stale, a finish batch waiting longer for a slow page inside its own budget, and a finish batch whose first page stops on a timeout or a source 502 paging the other incomplete feed inside the same budget instead of ending the job with nothing advanced. Searched usernames still get a first look. Mention leads are still stored for later discovery. Lifetime complete accounts near the freshness boundary, older newest end six or seven days back, keep a two hour recheck cycle so a newer post is caught before the label lapses, and a complete account whose recheck stopped on a timeout or a source 502 waits thirty minutes before its next recheck place so one failing account cannot take the boundary recheck places run after run.

## Setup and run

This source is a hosted Muse TypeScript web artifact. It is not a standalone public web server package yet.

The hosted runtime provides:

- React client bundling.
- Typed server actions.
- SQLite storage through the artifact database.
- Scheduled action execution.
- The `@hatch/space-sdk` package.

Important limit: `package.json` references `@hatch/space-sdk` from a hosted local file path. That SDK is not included in this GitHub package and is not available from this repository. A plain clone outside the hosted runtime will not install or run as is until the SDK dependency is replaced or provided by the host.

Inside a compatible hosted runtime, the package scripts are:

```bash
bun run typecheck
bun run build
```

Do not add secrets to this repository. The app source reads no environment variables. See `.env.example`.

## Schedules

The hosted deployment uses two scheduled actions:

- `advanceScans` every 2 minutes. This advances lifetime scans and newest end rechecks.
- `queueKnownAccounts` every 6 hours. This runs discovery intake when intake is not frozen.

Scheduler definitions, run history and hosted account state are not included in this package.

## Architecture

- `client/src/App.tsx`: React interface, English and Chinese copy, leaderboard, profile, chart, share card, paste links, tracking form, manual fallback and methodology.
- `client/src/theme.css`: visual system and responsive layout.
- `client/src/api.ts`: typed action client.
- `server/src/actions.ts`: server actions, free source readers, scan queue, counting rules, abuse guards, board snapshot and scheduled scan work.
- `server/src/schema.ts`: Drizzle SQLite schema.
- `drizzle/`: forward SQL migrations.
- `space.json`: hosted artifact metadata.
- `icon.webp`: app icon.

More detail is in `docs/ARCHITECTURE.md`.

## Data model

- `profile_cache`: one row per scanned or queued username, with coverage, cursors, counted and likely post JSON, totals sizing and last error.
- `mention_leads`: handles mentioned by counted creators, used for later discovery.
- `tracking_requests`: usernames readers asked to track.
- `community_posts`: verified manual fallback posts, kept separate from counted totals.
- `post_decisions`: include or exclude choices for likely posts.
- `listing_state`: persisted free source pause and cooldown state.
- `board_snapshot`: last computed leaderboard payload for fast first load.

Production database rows are not included in this package. Tracking request contents, manual entries, likely decisions, sandbox rows and private user data are excluded.

## Methodology

The full reader facing methodology lives in the app in English and Chinese. A short repository summary is in `docs/METHODOLOGY.md`.

## Release hardening

Load simulations, abuse checks, pass results and NOT VERIFIED items are recorded in `docs/RELEASE-HARDENING.md`.

## GitHub package contents

The exact upload list, file sizes, exclusions, secret scan result and export limits are recorded in `docs/GITHUB-PACKAGE.md`.

## License and visibility

No license file is included yet. Repository visibility and license choice remain owner decisions.
