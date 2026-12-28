# Methodology summary

The app contains the full methodology in English and Chinese. This file is the short repository summary.

## Search

Search accepts any public X username. There is no suggestion list. A searched account gets a first look through free public sources and is queued for lifetime scanning even when the first look is slow or temporarily unavailable.

## Feeds

Two feeds are scanned:

- Main posts, including quote posts.
- Replies.

Each feed pages backwards from newest to oldest. Cursors are stored so background runs resume instead of restarting.

## Counted posts

A post counts when a confirmed TapeOut signal appears in the post or its counted context. Context can include quoted posts, embedded posts, article title and body links, code blocks, media links, image descriptions, link preview cards, poll choices, live broadcast title or client, community context, translation details, external video links and reply thread context.

Reposts of other people never count.

## Likely posts

Weak or generic signals are marked likely. Likely posts stay out of counted totals until a reader includes them. Included likely posts join totals, chart and share card. Excluded likely posts stay out.

Likely decisions are global. That is a known design risk recorded in the hardening register.

## Partial and Lifetime complete

Partial means at least one feed is incomplete or a newest end is stale. Lifetime complete means both feeds reached the first post and both newest ends are current within the freshness rule.

Partial is not a failure label hidden from readers. It is the honest state while free sources page backwards or while a quiet feed cannot prove freshness.

## Free source limits

No paid X API is used. Free listing and exact read sources can stall, rate limit, return partial pages or close for a window. The app uses pacing, cooldowns, cached fallback and honest temporary unavailable messages instead of inventing results.

Deleted, private, suspended, renamed or source missed posts cannot be proved absent from free sources. Literal 100 percent completeness is not claimed.

## Paste links

Pasting a post link verifies that exact post and counts it for its author when the post belongs to the counted set. Paste batches are capped at 100 links. Invalid, duplicate, failed and skipped links are reported in the result summary.

## Manual fallback

Manual add is only for cases where paste does not work. The form asks for username and post link only. The server verifies author, date, title and metrics from the post before saving. Manual posts list separately and never change counted totals.

## Discovery

Outside the release sprint freeze, discovery can queue known TapeOut accounts and accounts mentioned by counted creators after verification against free sources. During the sprint freeze, mention leads are stored but new board intake pauses so scan budget finishes counted Partial accounts first.

## Disclaimer

TapeOut Voice is an independent community tool, not run by TapeOut. Official site: https://tapeout.net.
