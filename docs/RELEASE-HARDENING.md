# Release hardening register

Date: Dec 28, 2026, Dhaka time.

Scope: release before 08:00 Dhaka on Dec 29, 2026. Public link stays off until owner share step. Free sources only. Partial labels stay honest.

Sandbox writes do not ship to production. Load numbers below are sandbox, audit or code measurements with denominators. They are not public traffic proof.

## Measured state

Production copy measured at about 17:44 Dhaka:

- Board: 803 accounts.
- Lifetime complete: 130.
- Partial: 673.
- Counted: 52,816.
- Views: 43,981,984.
- Scanned: 218,074.
- Profile rows: 2,338.
- Tracking requests: 2,255.
- Community posts: 0.
- Post decisions: 0.
- Board snapshot payload: 471,000 bytes.
- Listing pause: clear at measure time.
- FxTwitter newest page and profile cooldowns: clear at measure time.

Pool composition at measure time:

- Incomplete histories: 507.
- History complete stale newest end Partial: 166.
- Lifetime complete: 130.
- Incomplete median remaining: about 3,907 posts.
- Incomplete within 1,000 remaining: 57.
- Tiered stale due flow: about 40.1 per hour.

Audits on Dec 28 Dhaka:

- First audit cold launch: 1,985 ms. Desktop settle: 7,601 ms. Mobile settle: 6,721 ms.
- Second audit cold launch: 5,536 ms. Desktop settle: 12,423 ms. Mobile settle: 9,710 ms and not fully settled in the audit window.
- Both audits: navigation status 200, console errors 0, broken images 0, mobile horizontal overflow 0 px.
- Sandbox board shown: 803 accounts, 673 Partial, 52,823 counted, 43,982,119 views, 218,146 scanned.

Final probe on phone viewport:

- Typing a username showed no suggestion list.
- One counted post profile opened at rank 20 of 803, Lifetime complete, 1 counted post, 9 likely posts, 48 scanned.
- Chart showed 243,462 views at 100.0 percent for the single counted post.
- Download card showed preparing status, then card downloaded as PNG status.
- Copy share text showed copied status.
- Chinese hero, search, totals and methodology rendered. Chinese sprint note showed the 08:00 Dhaka Dec 29 deadline.
- Chinese paste, tracking and manual forms rendered. Manual form asked username and post link only.
- Recent row showed one recent search after the probe search. Code caps recent at two in state, local storage and render.

## Register

| Area | Result | Evidence |
| --- | --- | --- |
| Same username concurrent cached search | PASS | 12 of 12 concurrent cached profile calls for a one counted post account succeeded with identical result. Wall time about 13.9 seconds including tool overhead. |
| Same username concurrent cold search | PASS for honesty, NOT VERIFIED for exact source request count | 5 of 5 concurrent cold nonexistent username searches returned identical honest temporarily unavailable result. Wall time about 19.7 seconds including tool overhead. Code coalesces same search key, but exact source request count was not directly measured. |
| Different usernames concurrent cold search | PASS for honesty, NOT VERIFIED for speed | 5 of 5 concurrent different nonexistent usernames returned honest temporarily unavailable, not fake not found. Wall time about 21.3 seconds including tool overhead while source stalled. |
| Duplicate coalescing | PASS limited | Tracking duplicate test: 4 concurrent requests for one new sandbox username returned 1 new and 3 duplicate. Search and paste coalescing exist in code. Exact upstream request counts NOT VERIFIED. |
| Queue caps and fairness | NOT VERIFIED under public load | Code caps: background scan slots 7, person priority can use 2 extra slots, waiter caps person 90, visible background 60, schedule 30, waiter timeout 75 seconds. Fairness at real public scale was not simulated. |
| One slow source or account isolation | PASS limited | Cached profile calls succeeded while cold source searches stalled and returned honest unavailable. Full isolation under many slow accounts NOT VERIFIED. |
| Listing refusal degradation | NOT VERIFIED in a fresh live refusal | Code has listing gate, pace, 429 pause ladder, Retry After handling, single probe recovery, cautious window and hedge suppression. Listing pause was clear at measure time, so fresh refusal behavior was not observed in this round. |
| FxTwitter cooldown degradation | PASS for honest no save fallback, NOT VERIFIED for full cooldown timing | A real counted post manual check first returned duplicate after verification. Later exact reads failed while source window was closed and manual add saved nothing with a retry message. Separate persisted cooldowns exist in code. |
| Honest cached fallback | PASS | One counted post cached profile returned 1 counted post, 9 likely posts, scanned 48, found 10, both histories complete and an honest newest replies check failed note. |
| Database busy and concurrent writes | PASS small, NOT VERIFIED at public scale | Concurrent tracking writes deduplicated correctly in sandbox. Write slot code: 20 active, 200 waiters, 15 second wait. True public load database busy behavior NOT VERIFIED. |
| Paste link abuse caps | PASS limited | Script text, non X link and javascript link paste returned added 0, failed 0, invalid 3, profiles 0. Code caps paste input at 30,000 characters and 100 links, reports skipped links and uses a 45 second budget. A live 101 link batch was not run to avoid source abuse. |
| Manual add spam and fake metrics | PASS for fake rejection, NOT VERIFIED for valid uncounted insert | Fake manual post with script title and 1,000,000,000 typed views, likes, replies and reposts was rejected after hardening. Real counted post returned duplicate and typed metrics were not stored. Form now asks username and link only. Valid uncounted insert retest was blocked by closed exact read source window. |
| Tracking request spam | PASS limited | Duplicate concurrent requests deduplicated. Code cap is 10,000 distinct usernames, duplicates still answer at cap. Live cap boundary NOT VERIFIED. |
| Likely decision abuse | PASS for invalid target, open design risk | Invalid likely decision for a nonexistent status was rejected. Decisions are global, not per viewer, so one visitor can change totals for everyone. This is bounded to stored likely posts and reversible, but it is not fully abuse proof. |
| Huge payload guard | PASS code and measure, NOT VERIFIED largest phone render | Largest stored profile payloads measured: Blonskr posts JSON 846,146 bytes, bitcoin2themars 612,370 bytes, board payload 471,000 bytes. Board, counted, likely and community lists render in slices starting at 50. Source response reads are byte capped. Largest profile phone render timing NOT VERIFIED. |
| XSS and unsafe links | PASS code and sandbox checks, NOT VERIFIED browser exploit suite | No raw HTML injection API found in client or server source. Post titles render as React text. Script like username was rejected by schema. Script paste content was invalid and saved nothing. External links use target blank with noreferrer. |
| Invalid, private and suspended handling | PASS limited, NOT VERIFIED private live account | Nonexistent usernames returned honest temporarily unavailable while source stalled, not fake certainty. Two unknown total counted accounts later showed not found or suspended errors and were excluded from sizing. A live private account check was not run. |
| Board load under traffic | PASS audit load, NOT VERIFIED traffic scale | First audit cold launch 1,985 ms, desktop settle 7,601 ms, mobile settle 6,721 ms. Second audit cold launch 5,536 ms, desktop settle 12,423 ms, mobile settle 9,710 ms and not fully settled. Both nav 200, console errors 0, broken images 0, mobile overflow 0 px. Real public traffic scale NOT VERIFIED. |
| Background scan does not hijack UI | PASS limited | Scan schedule runs every 2 minutes and discovery every 6 hours. Audit and probe loaded board, profile, chart, card, copy, Chinese methodology and forms while schedules were enabled. Long phone interaction during heavy scan NOT VERIFIED. |
| Offline and slow network recovery | NOT VERIFIED on real device | Code listens for online event and refetches. Board repeat visits render last board from local storage and refresh behind. Real offline recovery NOT VERIFIED. |
| Phone landscape | NOT VERIFIED | No real phone landscape check was done. |
| Large font | NOT VERIFIED | No large font check was done. |
| Card PNG and copy failure fallback | PASS final probe status, NOT VERIFIED real phone | Final probe download showed preparing status, then card downloaded as PNG status. Copy showed copied status. Real phone PNG download into gallery and copy into X remain owner steps. |
| English and Chinese completeness | PASS key check and final probe | Approximate key check found 100 English keys and 100 Chinese keys with no missing keys either way. Final probe rendered Chinese hero, search, totals, methodology sprint note, paste, tracking and manual form. |
| Independent disclaimer and official footer | PASS final probe text | English and Chinese footer text says independent community tool, not run by TapeOut, and links official site https://tapeout.net. |
| Public link and schedules | PASS at check time | Public link off, share list empty. Lifetime scan enabled every 2 minutes. Discovery enabled every 6 hours. |

## Defects fixed in this round

- Sprint deadline extended to before 08:00 Dhaka on Dec 29, 2026 in server policy and English and Chinese methodology.
- History batch exact number refresh cap lowered during sprint.
- Board full refresh throttled during sprint while per run patch keeps totals fresh.
- Pause lane stale first ordering during sprint.
- Sizing lane counted board accounts only during sprint.
- Tracking distinct request cap added.
- Manual post verification added.
- Manual form simplified to username and post link only.
- Manual i/web link verification handle fixed in code. Live retest after fix was blocked by closed exact read source window, so that exact path remains NOT VERIFIED live.
- Community label changed from not checked to link checked.

## Open shortcomings

- 673 Partial accounts remained at the 17:44 measure.
- Quiet stale feeds cannot flip until a newer post or source proof appears.
- Incomplete median remaining was about 3,907 posts.
- Cold first data inside three seconds is NOT VERIFIED while free listing hosts stall. Scanning shell can appear immediately, data answer can take longer.
- Likely decisions are global.
- Public traffic, database busy, landscape, large font, offline and real phone card or copy behavior remain NOT VERIFIED.
- Literal 100 percent completeness cannot be proved from free sources.

## Round 426, Dec 28 about 18:45 Dhaka

- Measured production copy snapshot: board 803, Lifetime complete 128, Partial 675, counted 54,311 before the sandbox run, views 44,424,418, scanned 223,529. Incomplete histories 500, history complete stale newest end about 175, incomplete within 1,000 remaining 67, median remaining about 3,881.
- Defect found: eight Lifetime complete accounts sat with the older newest end exactly seven days back and sixteen at six days, while the sprint bench excluded every Lifetime account and stretched their recheck interval to a day, so the calendar alone would flip the eight Partial before the deadline even if a newer post existed. Fix: boundary Lifetime accounts keep the two hour cycle and ride the stale interleave. English and Chinese sprint notes name the exception.
- Sandbox advance run after the fix: 17 jobs, nearest incomplete histories leading, boundary accounts sweulim, x24seven and AmuGuning rechecked, two found a Dec 28 main post, Lifetime 128 to 132 and counted 54,311 to 54,327 in the sandbox copy. Sandbox writes do not ship; production gain NOT VERIFIED yet.
- Audit: cold launch about 3.5 seconds, desktop settle about 11.5 seconds, mobile settle about 8.4 seconds not fully settled, nav 200, console errors 0, broken images 0, mobile overflow 0 px. Phone hero, search, totals and methodology eye checked clean. Chinese toggle rendered.
- GitHub package exported to workspace/tapeout-voice-github/ preserving paths, verified exact file count, bytes and hashes against the manifest, secret scan rerun on the export. Push to the private repository is the main agent step. Hosted SDK and runtime cannot export; a plain clone will not run outside the hosted runtime yet, and README says so plainly.
- Still NOT VERIFIED: real phone PNG download into gallery, real phone copy into X, landscape, large font, offline recovery, public traffic scale, database busy at public scale, cold first data inside three seconds, MrKqyre posts after Dec 15 from free sources, boundary guard production gain, flip rate holding to the deadline.

## Round 427, Dec 28 about 19:20 Dhaka

- Label reconciliation: 668 Partial capture versus 675 Partial snapshot measure, same denominator 803 board accounts, different times. Partial equals board minus Lifetime complete, so capture meant 135 Lifetime against 128 at snapshot measure. No denominator mismatch.
- Measured about 19:10 Dhaka: board 803, Lifetime complete 144, Partial 659, counted 55,125, views 44,468,538, scanned 227,128. Incomplete histories 488, history complete stale newest end 171, incomplete within 1,000 remaining 40, median remaining about 4,437. Stale pool by older end age: 37 at eight to fourteen days, 47 at fifteen to thirty, 62 at thirty one to ninety, 25 past ninety. Due stale plus boundary at measure time: one.
- Defect found: sixteen Lifetime accounts at six days to the freshness boundary were all overdue a recheck, some by more than a day, because the boundary guard started at seven days. Fix: guard starts at six days in recheck interval and sprint bench eligibility, English and Chinese sprint notes updated. Sandbox advance run after fix: 18 jobs, five six day boundary accounts rechecked, one nearest incomplete history completed. Sandbox writes do not ship.
- Hardening fix: likely post decision board read cap raised 5,000 to 30,000 and new decisions capped at 30,000 with an honest error, so a decision spam wave cannot silently drop older choices from board totals. Existing choice changes always work. Decisions stored: zero at measure time, so the cap boundary itself is NOT VERIFIED live.
- Cold timing: cold nonexistent username honest not found in about 10.6 seconds including tool overhead, listing source 404. Cached profile read returned full counted list. Cold first data inside three seconds NOT VERIFIED.
- Audit: cold launch about 2.6 seconds, desktop settle about 7.5 seconds, mobile settle about 5.8 seconds settled, nav 200, console errors 0, broken images 0, mobile overflow 0 px. Phone hero, search, totals and methodology sprint note eye checked clean, loaded and scrolled.
- GitHub package re-exported with updated manifest, secret scan rerun on the export. Push remains the main agent step to the private repository.
- Still NOT VERIFIED: real phone PNG download into gallery, real phone copy into X, landscape, large font, offline recovery, public traffic scale, database busy at public scale, cold first data inside three seconds, MrKqyre posts after Dec 15, boundary guard production gain, decision cap boundary live, flip rate holding to the deadline.

## Round 428, Dec 28 about 19:44 Dhaka

- Parent measure about 19:20 Dhaka: board 803, Lifetime complete 147, Partial 656, counted 55,149, views 44,471,631, scanned 227,392. Sandbox copy about 19:30 Dhaka: board 803, Lifetime complete about 146, Partial about 657, counted 55,451, views 44,573,657, scanned 229,553 before sandbox jobs. Incomplete histories 484, history complete stale newest end 173, Lifetime complete about 146. Incomplete within 1,000 remaining 37, within 1,500 remaining 91, median remaining about 4,507. Stale due pool nine accounts; boundary Lifetime accounts at six or seven days twenty-four, all stamped inside the last hour. Incomplete stamps inside the last hour twenty-seven against thirty-nine Lifetime stamps, most of those boundary rechecks and fresh flips.
- Flip change: one stale place now interleaves four incomplete histories instead of three, English and Chinese sprint notes updated to one in five, and the sprint near batch reaches histories within 1,500 posts of their total instead of 1,000. Pace, gate, workers and caps unchanged. Sandbox advance run after the change: 13 jobs, three histories completed in the sandbox copy, board counted 55,514, views 44,576,007, scanned 230,102. Sandbox writes do not ship; production gain NOT VERIFIED yet.
- Cold timing: cold nonexistent username honest not found in about 9.6 seconds idle and about 16 seconds behind a scan run before the change, about 12.8 seconds after, including tool overhead. Direct host probes answered 404 in about 4.0 to 14.0 seconds on four listing hosts, one host timing out at 15 seconds, so the source itself is the floor. Person RSS race now starts at two seconds instead of three and a half. Cold first data inside three seconds remains NOT VERIFIED.
- Hardening fix: stored profile rows passed 2,338 against several 3,000 row queue windows, so a public search spam wave could push real accounts past a window and out of queue, board patch and discovery reads, and tracking requests past the oldest 3,000 were invisible to the queue although the request cap is 10,000. Queue column windows now sit at 6,000, tracking reads at 10,000, zero scanned windows at 2,000, discovery known keys at 10,000, and the starter decision read at 30,000 matching the decision cap. Live spam wave at that scale NOT VERIFIED.
- Audit before the change: cold launch about 1.2 seconds, desktop settle about 7.5 seconds, mobile settle about 6.1 seconds settled, nav 200, console errors 0, broken images 0, mobile overflow 0 px, board shown 803 accounts, 653 Partial, 55,493 counted, 44,575,046 views, 229,973 scanned in the sandbox copy.
- Deadline estimate stays about 180 to 220 Lifetime complete by 08:00 Dhaka Dec 29, estimate not promise, counting the possible nine account calendar lapse at Dec 29 06:00 Dhaka against continued flips.
- GitHub package re-exported with updated manifest and secret scan rerun on the export. Push remains the main agent step to the private repository. Public link stays off.
- Still NOT VERIFIED: real phone PNG download into gallery, real phone copy into X, landscape, large font, offline recovery, public traffic scale, database busy at public scale, cold first data inside three seconds, MrKqyre posts after Dec 15, interleave and near batch production gain, queue window spam wave live, flip rate holding to the deadline.

## Round 429 update, Dec 28 2026 Dhaka

Sandbox audit about 20:06 Dhaka: board 803, Partial 649, Lifetime complete 154, counted 55,750, views 44,640,173, scanned 231,907. Deadline estimate stays about 180 to 220 Lifetime complete by 08:00 Dhaka Dec 29, estimate not promise, with the possible nine account calendar lapse at Dec 29 06:00 Dhaka counted against continued flips.

Flip change: due stale pool measured six accounts with no boundary account due, while stale stamps ran about thirty-seven in the last hour against twenty-four incomplete stamps in the sandbox copy. One stale place now interleaves five incomplete histories, one in six, in English and Chinese methodology. Eight incomplete histories sit within 600 posts of their total; they now take a 60 second finish batch, deeper limit and wider paging window inside the same run deadline, pace and gate. Baseline sandbox advance: 14 jobs, nearest histories advanced about eight to thirty-three scanned. After the change: 19 jobs in the sandbox copy, several ending stopped on source timeouts, so production gain is NOT VERIFIED yet. Sandbox writes do not ship.

Cold search: person RSS race starts at about 1.2 seconds instead of two. A cold nonexistent username in the sandbox answered honest temporarily unavailable on source timeouts, not a fabricated not found. Cold first data inside three seconds remains NOT VERIFIED.

GitHub package re-exported with updated manifest and secret scan rerun before the next push to the private repository. Public link stays off.

Still NOT VERIFIED: real phone PNG download into gallery, real phone copy into X, landscape, large font, offline recovery, public traffic scale, cold first data inside three seconds, MrKqyre posts after Dec 15, production gain from this round, flip rate holding to the deadline.

## Round 430 update, Dec 28 2026 Dhaka

Sandbox copy about 20:19 Dhaka: board 803, Partial 645, Lifetime complete 158, counted 56,085, views 44,803,734, scanned 233,918, incomplete histories 475, stale due eleven, boundary Lifetime twenty-four with none due, stale stamps thirty-eight in the last hour against twenty-seven incomplete stamps.

Flip change superseding round 429 one in six: stale ordering penalty four hundred to twelve hundred, so all thirty head incomplete places are fresh-end histories within 1,500 remaining instead of seventeen; one stale place interleaves seven incomplete histories, one in eight, English and Chinese methodology updated. Boundary accounts sort ahead of stale tops by older end age, keeping first claim on stale places inside their two-hour cycle. Pace, gate, workers, finish batch within 600, near batch within 1,500 and 1.2 second RSS race unchanged. Sandbox advance after: 20 jobs, fresh head histories advanced about twelve to nineteen scanned, counted 56,086, scanned 234,026 in the sandbox copy. Sandbox writes do not ship.

Cold nonexistent username honest not found in about 10.4 seconds including tool overhead. Audit: nav 200, console errors 0, broken images 0, mobile overflow 0, cold launch about 3.4 seconds. Probe: English and Chinese methodology one in eight, no suggestion list on typing, RECENT cap two in code, one-post profile Lifetime complete on board.

GitHub package re-exported with regenerated manifest and secret scan rerun on the export. Push remains the main agent step to the private repository. Public link stays off.

Still NOT VERIFIED: real phone PNG download into gallery, real phone copy into X, landscape, large font, offline recovery, public traffic scale, database busy at public scale, cold first data inside three seconds, MrKqyre posts after Dec 15, production gain from this round, flip rate holding to the deadline.

## Round 431 update, Dec 28 2026 Dhaka

Production about 21:00 Dhaka: board 803, Partial 639, Lifetime complete 164, counted 56,723, views 44,903,354, scanned 238,882. Deadline estimate stays about 180 to 220 Lifetime complete by 08:00 Dhaka Dec 29, estimate not promise, with the possible nine account calendar lapse at Dec 29 06:00 Dhaka counted against continued flips.

Flip defect found and fixed: at about 20:46 Dhaka only nine stale tops were due, every older end at least fifteen days back, with no boundary Lifetime account due, yet stale stamps ran forty-six in the last hour against twenty-six incomplete stamps although the bench interleaves one stale place in eight. The bench refresh every twenty seconds rebuilt the interleave from the head with claimed accounts excluded, so each refresh seated a fresh stale place first and the short stale job claimed it while incomplete histories were still paging. During the sprint the bench now holds its order for the whole ninety-second run; claimed accounts still leave it at once, the pause lane keeps its ten-second refresh, and pace, gate, workers and caps are unchanged. English and Chinese methodology name the held order. Baseline sandbox advance before the fix: 10 jobs, all incomplete histories. After the fix: 16 jobs, fourteen incomplete histories and two history-complete rechecks, the one-in-eight share the bench promises. Sandbox writes do not ship; production gain NOT VERIFIED yet.

Cold search: a cold nonexistent username answered honest not found in about 12.4 seconds including tool overhead. Cold first data inside three seconds remains NOT VERIFIED. Hardening recheck in sandbox: script username rejected by schema, script and javascript paste returned added 0 and invalid 1, nothing saved.

Audit: nav 200, console errors 0, broken images 0, mobile overflow 0, cold launch about 4.0 seconds, desktop settle about 8.7 seconds, mobile settle about 7.0 seconds. Probe at phone width: typing a username showed no suggestion list, English and Chinese methodology show the held bench order, Chinese hero clean, Partial totals honest with 641 of 803 Partial in the sandbox capture.

GitHub package re-exported with updated manifest and secret scan rerun before the next push to the private repository. Public link stays off, share list empty.

Still NOT VERIFIED: real phone PNG download into gallery, real phone copy into X, landscape, large font, offline recovery, public traffic scale, database busy at public scale, cold first data inside three seconds, MrKqyre posts after Dec 15, production gain from this round, flip rate holding to the deadline.

## Round 438 update, Dec 28 2026 Dhaka

Sandbox copy about 23:40 Dhaka: board 803, Partial 618, Lifetime complete 185, counted 58,609, views 45,200,664, scanned 255,053. Deadline estimate stays about 180 to 220 Lifetime complete by 08:00 Dhaka Dec 29, estimate not promise, with the possible calendar lapse at Dec 29 06:00 Dhaka counted against continued flips.

Flip defect found and fixed: baseline sandbox advance sixteen jobs, four incomplete histories at zero on a first-page timeout, three of them holding an incomplete other feed the job never touched while about half the finish budget sat unspent. A sprint finish batch whose first page stops on a timeout or a source 502 now pages the other incomplete feed inside the same budget, once, unless that feed waits on a lagging newest end. English and Chinese methodology updated. Advance after: fifteen jobs, thirteen incomplete histories progressing, only zero main-complete, counted 58,645, scanned 255,711 in the sandbox copy. Sandbox writes do not ship.

Cold nonexistent username honest temporarily unavailable before the fix and honest not found after it. Hardening recheck: script username rejected by schema, script and javascript paste added 0 and invalid 1.

GitHub package re-exported with regenerated manifest and secret scan rerun on the export. Push remains the main agent step to the private repository. Public link stays off.

Still NOT VERIFIED: real phone PNG download into gallery, real phone copy into X, landscape, large font, offline recovery, public traffic scale, database busy at public scale, cold first data inside three seconds, MrKqyre posts after Dec 15, production gain from this round, flip rate holding to the deadline.

## Round 439 update, Dec 29 2026 Dhaka

Sandbox copy about 00:00 Dhaka: board 803, Partial 615, Lifetime complete 188, counted 58,776, views 45,206,212, scanned 257,728. Deadline estimate stays about 180 to 220 Lifetime complete by 08:00 Dhaka Dec 29, estimate not promise, with the possible nine account calendar lapse at Dec 29 06:00 Dhaka counted against continued flips.

Flip defects found and fixed: thirty-three fresh-end histories between 4,000 and 6,000 remaining, every one fetched over six hours ago at a median past sixteen hours, while forty-five stale-end histories ordered ahead of them under the forty-one hundred penalty. The stale ordering penalty now stands at sixty-one hundred and the finish batch, one-cycle retry and timeout ordering penalty reach the same 6,000 line; a fresh-end history whose older newest end sits six or seven days back orders three hundred fifty and seven hundred posts nearer so it can land before that end goes stale. English and Chinese methodology updated. Baseline sandbox advance sixteen jobs; after the fix thirteen jobs on a degraded source, six-day boundary history picked and progressing, counted 58,804, scanned 257,895 in the sandbox copy. Sandbox writes do not ship.

Cold nonexistent username honest not found. Hardening recheck: script username rejected by schema, script and javascript paste added 0 and invalid 1.

GitHub package re-exported with regenerated manifest and secret scan rerun on the export. Push remains the main agent step to the private repository. Public link stays off.

Still NOT VERIFIED: real phone PNG download into gallery, real phone copy into X, landscape, large font, offline recovery, public traffic scale, database busy at public scale, cold first data inside three seconds, MrKqyre posts after Dec 15, production gain from this round, flip rate holding to the deadline.

## Round 444 update, Dec 29 2026 Dhaka

Sandbox copy about 02:15 Dhaka: board 803, Partial 606, Lifetime complete 197, counted 60,342, views 45,524,049, scanned 268,317 after the baseline advance. Estimate stays about 180 to 220 Lifetime complete by 08:00 Dhaka Dec 29, not a promise, possible nine account calendar lapse at 06:00 Dhaka counted against flips. Sandbox writes do not ship.

Flip defect found and fixed: thirty-seven stale-end incomplete histories with their older newest end eight to fourteen days back, eleven within fifteen hundred posts of their total at a median fetched age past sixteen hours, nearest three at zero, three and five remaining, sat behind fresh-end histories six thousand posts out under the flat sixty-one hundred stale ordering penalty, although one finish batch can complete them and their newest end then rechecks on the two-hour closest-stale cycle. A stale end inside fourteen days now adds sixteen hundred to the ordering distance; older stale ends keep sixty-one hundred, bench interleave, pace, gate and workers unchanged, normal order after the deadline. English and Chinese methodology and README name it. Advance after the fix: fifteen jobs, the three near-complete close-stale histories picked and landing history-complete, counted 60,418, scanned 268,468 in the sandbox copy.

Cold nonexistent username honest not found; cold first data inside three seconds NOT VERIFIED. Hardening recheck: script username rejected by schema, script and javascript paste added 0 and invalid 1.

GitHub package re-exported with regenerated manifest and secret scan rerun on the export. Push remains the main agent step to the private repository. Public link stays off, share list empty.

Still NOT VERIFIED: real phone PNG download into gallery, real phone copy into X, landscape, large font, offline recovery, public traffic scale, database busy at public scale, cold first data inside three seconds, MrKqyre posts after Dec 15, production gain from this round, flip rate holding to the deadline.

## Round 445 update, Dec 29 2026 Dhaka

Release audit, no ordering tweak. Sandbox copy about 02:28 Dhaka: board 803, Partial 606, Lifetime complete 197, counted 60,596, views 45,542,996, scanned 269,891. Production separate, advancing on schedule, sandbox writes do not ship. Public link off, share empty, owner step only.

Checks measured: cold nonexistent honest temporarily unavailable on timeouts, no fake not found, no suggestion list on typing. Cold zero-found real account found 0 Partial, 26 scanned of 74,709. Cached one-post Lifetime profile, card preview same numbers, copy succeeded, download succeeded, copy fallback in code not triggered in probe. Leaderboard row opened Partial profile honestly. Chinese hero, navigation, totals clean; Chinese script and javascript paste 0 posts, 1 invalid, nothing saved. Script username rejected, manual mismatched username rejected, tracking duplicate true case-insensitive. RECENT cap two in code.

Schedules: lifetime every two minutes and discovery every six hours enabled once each; last twenty lifetime runs seventeen succeeded, one running, three failed including worker overloaded 02:26 Dhaka. Sandbox advance fourteen jobs, two complete, 605 Partial, 198 Lifetime, counted 60,631, scanned 270,120, sandbox only.

Audit nav 200, console errors 0, broken images 0, mobile overflow 0, cold launch about 10.5 seconds in harness. GitHub package re-exported, manifest regenerated, secret scan rerun, push is the main agent step to the private repository.

Still NOT VERIFIED: real phone PNG into gallery, real phone copy into X, landscape, large font, offline recovery, public traffic scale, database busy at public scale, cold first data inside three seconds, MrKqyre posts after Dec 15, production gain, flip rate to deadline.

## Round 450 update, Dec 29 2026 Dhaka

Final audit preparation. Theme refinement CSS only: ivory editorial leaderboard band, navy methodology band, warm add panel, teal profile, plum navy hero with gold top rule. Probe defects fixed: legacy transparent rules held the bands unpainted and the board heading dark on dark; id selectors now carry the bands, phone leaderboard and Chinese hero eye checked.

Sprint start production about 17:44 Dhaka Dec 28: board 803, Lifetime 130, Partial 673, counted 52,816, views 43,981,984, scanned 218,074. Now sandbox about 04:43 Dhaka Dec 29: board 803, Partial 598, Lifetime 205, counted 61,739, views 46,054,010, scanned 282,968. Net about plus 75 Lifetime flips. Sandbox writes do not ship.

Checks: cold nonexistent honest temporarily unavailable on timeouts, script username rejected, script and javascript paste added 0 invalid 2, manual mismatched username rejected, tracking duplicate true case-insensitive, audit nav 200 console errors 0 overflow 0, schedules lifetime every two minutes and discovery every six hours enabled once each, public link null share empty owner step only.

GitHub package re-exported, manifest regenerated, secret scan rerun on the export. Push waiting on a system approval card, not claimed as pushed. Public link stays off.

Still NOT VERIFIED: real phone PNG into gallery, real phone copy into X, landscape, large font, offline recovery, public traffic scale, database busy at public scale, cold first data inside three seconds, MrKqyre posts after Dec 15, production gain, flip rate to deadline.
