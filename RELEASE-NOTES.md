# Release notes

## Dec 28, 2026 release sprint

Deadline: release ready before 08:00 Dhaka on Dec 29, 2026.

### Measured board state used for this sprint

Measured from the production copy at about 17:44 Dhaka on Dec 28, 2026:

- Board: 803 accounts.
- Lifetime complete: 130 accounts.
- Partial: 673 accounts.
- Counted TapeOut posts: 52,816.
- Counted views: 43,981,984.
- Scanned posts: 218,074.

Audit capture at about 18:14 Dhaka showed the sandbox copy at 803 accounts, 673 Partial, 52,823 counted posts, 43,982,119 views and 218,146 scanned. Sandbox writes do not ship to production.

### Sprint policy

- Discovery intake frozen until before 08:00 Dhaka on Dec 29, 2026.
- Scan budget directed to counted Partial accounts.
- Incomplete histories nearest finish first, with due history complete stale newest end rechecks interleaved one in four.
- Tiered stale recheck interval: 2 hours inside 14 days, then 4, 8 and 24 hours by older newest end age.
- Fresh both ends incomplete histories get ordering advantage over equally near stale end histories.
- Near incomplete histories within 1,000 posts of total get a longer batch.
- History batch exact number refreshes for old posts are capped lower during sprint so judgement reads and newest end rechecks keep source capacity.
- Stored board full refresh is throttled during sprint because each scan run patches changed accounts into the snapshot.
- Sizing work during sprint is counted board accounts only.
- Lifetime complete accounts on the freshness boundary keep a two hour recheck cycle and ride the stale interleave, so the calendar alone does not flip them Partial before the deadline when a newer post exists.
- Found zero, likely only and waiting background work pauses during sprint.
- Searched usernames still get a first look.
- Partial labels remain honest.
- Public link stays off until the owner share step.
- Free sources only.

### Release hardening fixes

- Manual post add now verifies the post link before saving.
- Manual form asks only for username and post link.
- Stored manual author, date, title and metrics come from the verified post, never typed values.
- Manual community list caps: 500 per account and 5,000 total.
- Tracking requests cap: 10,000 distinct usernames. Duplicates still answer normally at cap.
- Community label now says link checked in English and Chinese.

### Deadline estimate

Estimate, not promise: about 180 to 220 Lifetime complete accounts by 08:00 Dhaka on Dec 29, 2026.

Basis: 130 Lifetime complete at about 17:44 Dhaka, flips about 5 per hour and decaying, cheapest fresh incomplete pool and due stale pool support roughly 50 to 90 more flips if free sources keep answering. Quiet stale feeds, incomplete median remaining near 3,907 posts and source stalls can pull the result below the range. Literal completeness remains unprovable from free sources.

### Remaining owner steps

- Real phone PNG download into gallery test.
- Real phone copy into X test.
- Public share step.
- GitHub repository visibility and license choice before any public push.

### NOT VERIFIED

- Real phone PNG download into gallery.
- Real phone copy into X.
- Phone landscape.
- Large font.
- Offline recovery on a real device.
- Cold first data inside three seconds while free listing hosts stall.
- Public release traffic at real scale.
- Database busy behavior under true public load.
- Tiered stale interval production gain over a longer window.
- Flip rate holding to the deadline.

### Round 426 measure, Dec 28 about 18:45 Dhaka

Production copy board snapshot: 803 accounts, Lifetime complete 128, Partial 675, counted 54,327 after one sandbox advance run, views 44,426,862, scanned 223,607. Eight Lifetime accounts sat on the seven day freshness boundary and sixteen more at six days. Sandbox advance run after the boundary guard: 17 jobs, nearest incomplete histories leading, three boundary accounts rechecked, Lifetime 128 to 132 in the sandbox copy. Sandbox writes do not ship. Deadline estimate stays about 180 to 220 Lifetime complete by 08:00 Dhaka Dec 29, estimate not promise. Audit cold launch about 3.5 seconds, desktop settle about 11.5 seconds, mobile settle about 8.4 seconds not fully settled, nav 200, console errors 0, broken images 0, mobile overflow 0. GitHub package exported to the workspace export folder and verified file by file before push to the private repository.
