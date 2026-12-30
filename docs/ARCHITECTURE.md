# Architecture

A TypeScript web artifact: a React client in `client/`, server
actions in `server/src/actions.ts`, the schema in
`server/src/schema.ts`, and Drizzle SQL migrations in `drizzle/`.

## Actions

- `advanceScans`: scheduled background scan that pages stored
  accounts backwards, alternating main posts and replies.
- `queueKnownAccounts`: scheduled discovery check over accounts
  mentioned in already counted public posts. No bundled account
  list is used.
- `listCachedProfiles`: leaderboard summaries from stored scans.
- `getCachedProfile`: one stored profile with its counted post list.
- `enrichTop`: background exact-metrics pass after a first look.
- `continueScan`: continues one account's lifetime scan.

There are no visitor submission actions and no handle lookup. The
client offers a filter over listed accounts, the leaderboard,
profiles, charts, share card download and copy, and the methodology
section only. Public posts only.

## Storage

Scanned profiles and their counted public posts are stored in the
artifact database. A leaderboard snapshot is cached so the first
screen loads quickly and refreshes behind when stale.
