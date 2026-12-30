import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { api, type ApiResponse } from "./api";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";

const FIELDS = actionFields<typeof Actions>();

type Post = { username: string; date: string; title: string; url: string; views: number; likes: number; replies: number; reposts: number; bookmarks: number; tier?: "confirmed"|"likely"; signal?: string; kind?: "post"|"reply" };
type Profile = { username:string; posts:Post[]; count:number; views:number; likes:number; replies:number; reposts:number; bookmarks:number; avg:number; engagement:number; best:Post; from:string; to:string; rankViews:number };
function avgOf(views:number,count:number){ if(!count) return 0; const a=views/count; return a<1000?Math.round(a*10)/10:Math.round(a); }
type Coverage = { scanned:number; found?:number; scannedFrom:string|null; scannedTo:string|null; fetchedAt:string|null; source:"scanned"; provider?:string|null; scanState?:"partial"|"complete"|"stopped";
  postsScanned?:number; repliesScanned?:number; postsFrom?:string|null; repliesFrom?:string|null; postsTo?:string|null; repliesTo?:string|null; repliesState?:string; mainState?:string; message?:string|null; totalPosts?:number|null };
type ScanResult = { scanned:number; found:number; scannedFrom:string|null; scannedTo:string|null; fetchedAt:string|null; provider:string|null;
  scanState:"partial"|"complete"|"stopped"; postsScanned:number; repliesScanned:number;
  postsFrom:string|null; repliesFrom:string|null; postsTo?:string|null; repliesTo?:string|null; repliesState:string; mainState:string; message?:string|null; totalPosts?:number|null };
type CovInput = Omit<ScanResult,"found"|"provider"> & { found?:number; provider?:string|null };
function covFrom(r:CovInput): Coverage {
  return { scanned:r.scanned, found:r.found, scannedFrom:r.scannedFrom, scannedTo:r.scannedTo, fetchedAt:r.fetchedAt,
    source:"scanned", provider:r.provider, scanState:r.scanState, postsScanned:r.postsScanned,
    repliesScanned:r.repliesScanned, postsFrom:r.postsFrom, repliesFrom:r.repliesFrom,
    postsTo:r.postsTo, repliesTo:r.repliesTo, repliesState:r.repliesState, mainState:r.mainState, message:r.message, totalPosts:r.totalPosts };
}
function statusIdOf(url:string){ return url.match(/status\/(\d+)/)?.[1] ?? url.toLowerCase(); }
function dedupeClient(posts:Post[]): Post[] {
  const byId=new Map<string,Post>();
  for(const x of posts){ const id=statusIdOf(x.url);
    const prev=byId.get(id);
    if(!prev) byId.set(id,x);
    else byId.set(id,{...prev,
      tier:prev.tier==="likely"&&x.tier!=="likely"?"confirmed":prev.tier,
      signal:prev.tier==="likely"&&x.tier!=="likely"?x.signal:prev.signal,
      views:Math.max(prev.views,x.views),likes:Math.max(prev.likes,x.likes),
      replies:Math.max(prev.replies,x.replies),reposts:Math.max(prev.reposts,x.reposts),
      bookmarks:Math.max(prev.bookmarks,x.bookmarks)}); }
  return [...byId.values()];
}
function newerFirst(a:Post,b:Post){
  const byDate=b.date.localeCompare(a.date);
  if(byDate) return byDate;
  const ia=statusIdOf(a.url), ib=statusIdOf(b.url);
  return ib.length-ia.length || ib.localeCompare(ia);
}
function profileFromPosts(username:string, rawPosts:Post[]): Profile {
  const posts=dedupeClient(rawPosts);
  const sorted=[...posts].sort(newerFirst);
  const sum=(k:keyof Post)=>posts.reduce((acc,x)=>acc+(x[k] as number),0);
  const views=sum("views"),likes=sum("likes"),replies=sum("replies"),reposts=sum("reposts");
  const dates=posts.map(x=>x.date).sort();
  const best=[...posts].sort((a,b)=>b.views-a.views||newerFirst(a,b))[0] ?? {username,date:"",title:"",url:"https://x.com/"+username,views:0,likes:0,replies:0,reposts:0,bookmarks:0};
  return {username,posts:sorted,count:posts.length,views,likes,replies,reposts,bookmarks:sum("bookmarks"),
    avg:avgOf(views,posts.length),engagement:likes+replies+reposts,best,
    from:dates[0]??"",to:dates[dates.length-1]??"",rankViews:0};
}
const fmt = (n:number) => n.toLocaleString("en-US");
function fmtDate(iso:string, lang:string){
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString(lang==="zh" ? "zh-CN" : "en-US", { month:"short", day:"numeric", year:"numeric" });
}
function fmtDateShort(iso:string, lang:string){
  const d = new Date(`${iso}T00:00:00`);
  if(lang==="zh") return `${d.getMonth()+1}月${d.getDate()}日`;
  return d.toLocaleDateString("en-US", { month:"short", day:"numeric" });
}
function fmtAvgExact(p:Profile,digits=2){
  if(!p.count) return "0";
  const exact = p.views/p.count;
  if(digits>=4) return exact.toLocaleString("en-US",{minimumFractionDigits:0,maximumFractionDigits:digits});
  if(exact>=1000) return fmt(Math.round(exact));
  return exact.toFixed(digits).replace(/0+$/,"").replace(/\.$/,"");
}
function signalText(signal:string, lang:Lang){
  if(lang!=="zh") return signal;
  return signal
    .replace("reply in TapeOut thread","TapeOut 帖子下的回复")
    .replace("quoted post","引用帖")
    .replace("quoted @","引用 @")
    .replace("embedded @","嵌入 @")
    .replace("reply to @","回复 @")
    .replace("onchain circuit","链上电路")
    .replace("circuit processor","电路处理器")
    .replace("onchain CPU","链上 CPU")
    .replace("onchain computer","链上计算机")
    .replace("X Layer + circuit/processor","X Layer + 电路/处理器")
    .replace("NAND gate","NAND 门");
}
function scrollBehavior(): ScrollBehavior {
  try{ return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"; }
  catch{ return "smooth"; }
}
function rangeLabel(p:Profile, lang:string){
  if(!p.from || !p.to) return "";
  return p.from===p.to ? fmtDate(p.from,lang) : `${fmtDate(p.from,lang)} – ${fmtDate(p.to,lang)}`;
}

const T = {
  en: {
    tagline:"How much has each account posted about TapeOut?",
    sub:"Look up any public X handle. Public posts only. We scan their main posts, replies and quotes from newest to oldest, keep everything about TapeOut, and total the views, likes and comments. Totals grow as the lifetime scan pages backwards, even with this page closed.",
    searchLabel:"Public X handle to look up", placeholder:"@publichandle", search:"Search",
    tracked:"TapeOut posts counted", trackedOne:"TapeOut post counted", trackedOnly:"counted posts only", views:"views", likes:"likes", comments:"comments",
    reposts:"reposts", posts:"posts", postOne:"post", avg:"avg views per post", engagement:"likes + comments + reposts", engagementShort:"engagement",
    leaderboard:"Leaderboard", bestPost:"Most viewed post", viewPost:"open on X",
    viewsPerPost:"Views, post by post", allPosts:"Counted posts", rank:"rank",
    download:"Download card (PNG)", copyText:"Copy share text", copied:"Copied. The text is ready to paste with the card attached.",
    shareCard:"Share card", shareSub:"1600 × 900 PNG with a stamped seal showing the date and scan state. It shows the same numbers as this page.",
    notTracked:"has no counted TapeOut posts yet",
    notTrackedSub:"No TapeOut posts have been counted for this account yet. The lifetime scan keeps paging backwards in the background, even with this page closed, and this profile fills in if TapeOut posts are found.",
    emptyAccountSub:"This account has not posted yet, so there is nothing to count. The newest end is rechecked in the background, and a first TapeOut post will appear here.",
    methodology:"How the counting works",
    methodBody:[
      "Search works for any public X username and queues that account for a full lifetime scan. The first look reads the newest posts through a free public listing source, so a first look usually answers in seconds, labelled partial with its scanned counts; when the free source is slow it can take longer or fail for the moment, and the username stays queued for the background scan either way. After that the scan keeps paging backwards from newest to oldest, alternating between main posts (quotes included) and replies so both histories arrive, until each feed reaches the account's first post.",
      "A post counts when its text, hashtags, article, quoted post, links, media description or thread clearly names TapeOut or a TapeOut ecosystem project or product. Reposts of other accounts do not count. Weak or generic words on their own are marked Likely and stay out of the totals unless you include them; the choice is saved.",
      "Until main posts and replies have both been scanned back to the first post, and the newest end is current, every total is labelled Partial. Partial means this is what has been found so far, not the whole history. Each profile shows how many posts were scanned, how far back the scan reached, and when it was last updated. A profile earns Lifetime complete only when both feeds are finished and fresh at the newest end.",
      "A free source can lag behind for one account while others are current. When that happens the profile says so, shows the newest post the scan has seen, and stays Partial instead of guessing. If you know a newer post, paste its link in Add a post and it will be counted immediately. A post with no TapeOut signal at all can only be added that way.",
      "Post dates are shown in UTC, so a post made near midnight in your timezone may show the neighbouring date, and monthly totals follow the UTC month. Views, likes and comments keep changing after a post is counted. Rechecking an account refreshes its newest posts; older counted posts keep the numbers from when they were counted, and pasting a post link again refreshes that one post. If a counted post is later deleted on X, it stays in the list with its last seen numbers and its link will show it is gone.",
    ],
    footer:"An independent community tool, not run by TapeOut. Numbers come from public X pages through free listing sources. It only reads public posts and adds up their public numbers. If a number looks wrong, the post list on each profile shows exactly what was counted.",
    plainTitle:"What this site is, plainly",
    plainLead:"A public scoreboard for public posts, nothing more. It adds up numbers that are already public on X, the way anyone could by opening those posts one by one. Every number comes from a post that is already public.",
    plainRows:[["Reads","Public X posts only: main posts, replies and quotes that anyone can open. Every counted post on a profile links back to the original post on X, so any number here can be checked at the source."],
      ["Only public","Every counted number comes from a post that is already public on X, and each profile links to the original post so the source can be opened and checked."],
      ["What the order means","It sells nothing and promises no reward, and a place on the leaderboard is only arithmetic on public numbers, not an endorsement."],
      ["Stores","The public handle, each counted post's link, date, title and public views, likes, comments and reposts, plus scan progress. A tracking request stores the handle and the time it was asked for, and requested handles are not listed on this page."],
      ["Why an account is listed","An account appears when its public TapeOut posts have been counted: after a search here, a pasted post link, a tracking request, or a mention in an already counted post. Listing is not a claim about the person, only a count of their public posts about TapeOut."],
      ["If a number looks wrong","Open the profile: every counted post is listed with its link. Weak signals wait in Likely and stay out of the totals unless you include them. A missing post can be added by pasting its public link in Add a post."]],
    back:"All accounts",
    scanning:"Scanning…", scanned:"posts scanned", scannedOfTotal:"{n} of {total} posts scanned", found:"TapeOut posts found", foundOne:"TapeOut post found", coverage:"Scan coverage", scannedShort:"scanned",
    lastUpdated:"updated", refresh:"Check for new posts", retry:"Try again",
    scanFailed:"The latest stored result could not be loaded just now. Nothing was guessed. Try again in a few minutes.",
    noTapeOut:"No TapeOut posts in the posts scanned so far.",
    likely:"Likely TapeOut", include:"Include", exclude:"Leave out", included:"included in totals",
    confirmedTotal:"Counted total", includingLikely:"If likely posts are included",
    partialBadge:"Partial", lifetimeBadge:"Lifetime complete",
    partialLine:"Still scanning older posts, so this total will grow.",
    staleCompleteLine:"Older history is fully scanned. The newest end is stale, so this stays Partial until newer posts are seen.",
    cardStaleLine:"History complete · newest end stale · Partial",
    queuedTopNote:"Older history is done. The newest end is rechecked in the background.",
    lifetimeLine:"Main posts and replies have both been scanned back to the first post.",
    stoppedLine:"The scan stopped partway. It resumes from where it left off.",
    continueScan:"Continue scanning now", scannedBackTo:"scan has reached",
    replyPost:"reply", repliesFound:"of them replies",
    mainFeed:"main posts", repliesFeed:"replies", backTo:"back to", pendingFeed:"not started yet",
    rankByViews:"by views", showMore:"Show more posts", viewsPerMonth:"Views by month",
    newestSeen:"Newest post the scan has seen",
    staleNote:"The newest post the scan has seen for this account is from {date}. If there are newer TapeOut posts, the listing source may be lagging for this account.",
    countedAcross:"{posts} TapeOut posts counted across {accounts} accounts so far.",
    sortBy:"Sort by",
    checkingNew:"Checking for newer posts in the background…",
    boardSearch:"Search the leaderboard", boardSearchPh:"Filter listed accounts",
    boardEmpty:"No account on the leaderboard matches that search yet. Clear it to see every listed account, or search the username above to scan it.",
    sortedBy:"Sorted by {label}, highest first. Tap an account to open its profile.",
    postSearch:"Filter these posts", postSearchPh:"Word in the post title",
    postSort:"Sort posts", newest:"Newest first", mostViews:"Most views", mostLikes:"Most likes", mostComments:"Most comments",
    noPostMatch:"No counted post matches that filter.",
    showing:"Showing {shown} of {total}",
    engRate:"engagement per 100 views", activeMonths:"active months", activeMonth:"active month",
    sourcesTitle:"Where the numbers come from",
    sourcesBody:"Post lists come from a free public listing source that mirrors public X timelines. Views, likes, comments and reposts for each counted post are then read from the public post page through FxTwitter. When a source is down or lagging for one account, the page says so and shows the newest post seen, instead of filling the gap with a guess.",
    signalsTitle:"What counts as a TapeOut post",
    signalsBody:"A post is confirmed when it clearly names TapeOut, its official site, or a TapeOut ecosystem project or product. A reply inside a TapeOut thread counts too. Weak or generic words on their own are marked Likely and stay out of the totals unless you include them; the choice is saved.",
    navBoard:"Leaderboard", navAdd:"Add a post", navHow:"How counting works",
    totalViews:"views counted in all", signalLabel:"signal",
    cardScanned:"{n} posts scanned so far", sections:"Sections", accountsWord:"accounts",
    sealNote:"Sealed", independentCard:"Independent community tool, not official TapeOut",
    queuedNote:"The background scan keeps paging backwards until both feeds reach the first post, even with this page closed.",
    scanProgress:"Scan progress", feedComplete:"complete", feedScanning:"scanning", feedStopped:"stopped, will resume", foundLabel:"found",
    headerNote:"Independent community stats",
    cardCert:"Certificate of counted TapeOut posts", cardBest:"Most viewed counted post",
    downloaded:"Card downloaded as a PNG, ready to attach to an X post.",
    loadingData:"Loading the latest counted totals…",
    dataError:"The latest totals could not be loaded. Showing what is already on this page.",
    retryLoad:"Load again", copyFallback:"Copy did not work here. Select this text and copy it:",
    noCountedYet:"No counted posts yet. Likely posts below are waiting for a choice.",
    likelyFoundLine:"{n} likely TapeOut post found · {views} views · {likes} likes · {comments} comments if included. Not counted yet: choose Include below and it joins every total, the chart and the card.",
    cooldown:"Refreshed recently. Please wait a few minutes before refreshing again.",
    cachedNote:"The live scan failed just now, showing the last saved result.",
    repliesCheckFailed:"Newest main posts were checked, but the newest replies check failed just now. It will retry in the background.",
    showMoreAccounts:"Show more accounts", likelyWaiting:"likely posts are waiting below, not in these totals yet", saveFailed:"That could not be saved just now. Nothing changed. Try again in a moment.",
    languageLabel:"Language", viewsPerDay:"Views by day",
    officialSite:"TapeOut official site: tapeout.net",
    loadingProfile:"Loading this account's counted posts…",
    firstLook:"Newest posts with listing numbers, labelled partial. Exact post-page numbers and article-only posts, then older history follow in the background and update this page.",
    exactUpdating:"Exact numbers updating in the background…",
    newestSeenShort:"newest seen",
    avgShort:"avg views", preparingCard:"Preparing the card…", copying:"Copying…", waitingTop:"The listing source has not served the newest posts yet. This stays Partial and retries in the background.",
    totalsPartial:"Partial totals: scans are still paging backwards, so these numbers will grow.",
    totalsLifetime:"Every listed account is lifetime complete.",
    scannedTotal:"{n} posts scanned in all", partialAccounts:"{n} of {total} accounts Partial",
    clearFilter:"Clear filter",
    countedFound:"{counted} counted + {likely} likely = {found} found",
    likelyExplain:"Weak signals only, so these stay out of the totals until you include them. Including one is saved and moves every total, the chart and the card at once.",
    likelyWaitingCount:"{n} waiting", likelyIncludedCount:"{n} included",
    chartShare:"{n}%", chartShareNote:"percent of counted views", clearPostSearch:"Clear post filter",
    methodLead:"Three things to know: totals are Partial until both feeds finish, weak signals wait in Likely, and a lagging source is named instead of guessed around.",
    methodScanTitle:"Search and the lifetime scan", methodCountsTitle:"What counts",
    methodPartialTitle:"Partial, lifetime and gaps", methodLagTitle:"When the source lags",
    methodDatesTitle:"Dates and changing numbers",
    methodDetailSummary:"Read the full Partial and lifetime rules",
    signalsDetailSummary:"Read the confirmed and likely signal rules",
    countedRange:"counted posts", countedRangeOne:"counted post", scanReached:"scan reached", newestSeenLabel:"newest seen",
    feedState:"state", feedScanned:"scanned", feedOldest:"oldest", feedNewest:"newest",
    shareCaption:"Rank #{rank} by views · {count} counted posts · {range} · {scanned} scanned · {state}",
    shareCaptionOne:"Rank #{rank} by views · {count} counted post · {range} · {scanned} scanned · {state}",
    boardSummary:"{accounts} accounts · {partial} Partial",
    heroFacts:"Main posts, replies and quotes · newest to oldest",
    publicOnly:"Public posts only.",
    heroFacts2:"Partial until both feeds finish",
    backToTop:"Back to search",
    rankOf:"of {n} accounts", boardTotals:"{posts} counted posts · {views} views · {scanned} scanned",
    chartCaption:"{count} counted posts · {range} · {state}",
    chartCaptionOne:"{count} counted post · {range} · {state}",
    statCaption:"{count} counted posts · {scanned} scanned · {state}",
    statCaptionOne:"{count} counted post · {scanned} scanned · {state}", scanReachedOldest:"reached back to",
    pasteTitle:"Paste post links",
    pasteBody:"One link or many, one per line. Views, likes, comments, date and title are filled in for you, and the posts join that account's profile and the leaderboard. Press Ctrl+Enter to add.",
    pasteLabel:"Post links to add, one per line", pastePh:"https://x.com/username/status/1234567890",
    pasteButton:"Add these links", pasteAdding:"Adding…",
    pasteAdded:"{n} post added for {accounts}. It has joined that profile and the leaderboard.",
    pasteAddedMany:"{n} posts added for {accounts}. They have joined those profiles and the leaderboard.",
    pasteFailed:"These links could not be read just now and were not added: {links}",
    pasteInvalid:"Paste at least one X post link first.",
    trackTitle:"Ask for tracking",
    trackBody:"Queue a public account by its handle and the background scan will work through its public history. Requested handles are not listed on this page.",
    trackLabel:"Public X handle", trackButton:"Save request", trackSaving:"Saving…",
    trackSaved:"Saved. @{username} is queued for the background scan.",
    trackAlready:"@{username} was already requested and stays queued for the background scan.",
    trackCount:"{n} tracking requests saved. Requested handles stay off this page.",
    trackCountOne:"1 tracking request saved. Requested handles stay off this page.",
    handTitle:"Add a post by hand",
    handBody:"Only needed if pasting the link above does not work. Enter the public post link only: the author, date, title and metrics are verified from the post before saving. Hand-added posts are listed separately and never change the counted totals.",
    handLabel:"X post link", handButton:"Add post", handAdding:"Verifying…",
    handAdded:"Added below: @{username}, {date}, {views} views. Counted totals did not change.",
    handListTitle:"Hand-added posts",
    searchInvalid:"Type a public X username first, like @Blonskr.",
    searchingFor:"Searching @{username}…",
    searchQueued:"The first look could not finish just now. @{username} stays queued and the background scan will pick it up; try again in a few minutes.",
    methodLedger:[["Partial","Both feeds have not finished, or the newest end is stale. Totals will grow."],
      ["Likely","Weak signals only. Left out of every total until you include them."],
      ["Lifetime complete","Main posts and replies both scanned to the first post, and both newest ends current within a week."]],
  },
  zh: {
    tagline:"每个账号到底发了多少 TapeOut 帖子？",
    sub:"查询任意公开 X 账号。仅公开帖子。我们从最新到最早扫描其主帖、回复和引用帖，保留所有与 TapeOut 相关的内容，并汇总浏览、点赞和评论。总计会随终身扫描向更早翻页而增长，关闭本页后后台也会继续。",
    searchLabel:"要查询的公开 X 账号", placeholder:"@publichandle", search:"搜索",
    tracked:"已计入的 TapeOut 帖子", trackedOne:"已计入的 TapeOut 帖子", trackedOnly:"仅限已计入帖子", views:"浏览", likes:"点赞", comments:"评论",
    reposts:"转发", posts:"帖子", postOne:"帖子", avg:"平均每帖浏览", engagement:"点赞+评论+转发", engagementShort:"互动",
    leaderboard:"排行榜", bestPost:"浏览量最高的帖子", viewPost:"在 X 打开",
    viewsPerPost:"每帖浏览量", allPosts:"已计入帖子", rank:"排名",
    download:"下载卡片（PNG）", copyText:"复制分享文案", copied:"已复制。发到 X 并附上卡片即可。",
    shareCard:"分享卡片", shareSub:"1600 × 900 PNG，带显示日期和扫描状态的印章，数字与本页一致。",
    notTracked:"暂无已计入的 TapeOut 帖子",
    notTrackedSub:"该账号暂无已计入的 TapeOut 帖子。终身扫描会在后台继续向更早翻页，关闭本页也会继续；找到 TapeOut 帖子后此主页会随之更新。",
    emptyAccountSub:"该账号尚未发帖，因此暂无可计入的内容。后台会复查最新一端，第一条 TapeOut 帖子出现后会显示在这里。",
    methodology:"计数方式",
    methodBody:[
      "搜索适用于任意公开 X 用户名，并会把该账号加入完整的终身扫描队列。初次查看通过免费公开列表来源读取最新帖子，通常几秒内返回，标注为部分并显示已扫描数量；免费来源缓慢时可能需要更久或暂时失败，无论如何该用户名都会留在后台扫描队列中。之后扫描会从最新到最早持续向更早翻页，在主帖（包含引用帖）和回复之间交替，直到两个列表都到达该账号的第一帖。",
      "当帖子正文、话题、文章、引用帖、链接、媒体说明或帖子串明确提到 TapeOut 或 TapeOut 生态项目与产品时，该帖计入。转发他人帖子不计入。单独的弱信号或通用词会标为可能相关，在你选择计入前不进入总计，选择会被保存。",
      "在主帖和回复都扫描到第一帖、且最新一端保持更新之前，所有总计都标注为部分。部分的意思是这是目前找到的，不是全部历史。每个主页都显示已扫描数量、扫描到达的日期和最后更新时间。只有两个列表都扫完且最新一端新鲜时，才标注终身完整。",
      "免费来源可能对单个账号滞后，其他账号却是最新的。出现这种情况时主页会明确说明，显示扫描见到的最新帖子，并保持部分标注，不会猜测。如果你知道更新的帖子，在添加帖子中粘贴其链接即可立即计入。完全没有 TapeOut 信号的帖子只能通过这种方式添加。",
      "帖子日期按 UTC 显示，因此在你所在时区午夜附近发布的帖子可能显示相邻日期，每月总计也按 UTC 月份计算。浏览、点赞和评论在计入后仍会变化。重新检查账号会刷新其最新帖子；更早的已计入帖子保留计入时的数字，再次粘贴帖子链接可刷新那一帖。若已计入帖子之后在 X 上被删除，它会保留在列表中并显示最后见到的数字，其链接会显示帖子已不存在。",
    ],
    footer:"独立社区工具，并非 TapeOut 官方。数字来自免费列表来源的 X 公开页面。它只读取公开帖子，并汇总其公开数字。如觉数字有误，每个主页的帖子列表都列明了计入的每一帖。",
    plainTitle:"说清楚：这个网站是什么",
    plainLead:"这只是一个公开帖子的公开记分板，仅此而已。它把 X 上已经公开的数字加起来，就像任何人逐条打开那些帖子自己数一样。每个数字都来自已经公开的帖子。",
    plainRows:[["读取","仅公开 X 帖子：任何人都能打开的主帖、回复和引用帖。主页上每条已计入帖子都链接回 X 上的原帖，这里的每个数字都能在源头核对。"],
      ["仅公开","每个已计入的数字都来自 X 上已经公开的帖子，每个主页都链接到原帖，可以打开源头核对。"],
      ["排名含义","它不卖任何东西，不承诺任何奖励，排行榜上的位置只是公开数字的算术，不是背书。"],
      ["保存","公开账号名、每条已计入帖子的链接、日期、标题和公开的浏览、点赞、评论与转发，以及扫描进度。跟踪请求只保存账号名和请求时间，被请求的账号名不会列在本页。"],
      ["账号为何上榜","当一个账号的公开 TapeOut 帖子被计入后，它就会出现：源于在本页搜索、粘贴帖子链接、跟踪请求，或在已计入帖子中被提及。上榜不是对这个人的评价，只是统计其关于 TapeOut 的公开帖子。"],
      ["数字看起来不对时","打开主页：每条已计入帖子都列有链接。弱信号在可能相关中等待，在你选择计入前不进入总计。缺失的帖子可以在添加帖子中粘贴其公开链接补上。"]],
    back:"全部账号",
    scanning:"扫描中…", scanned:"已扫描帖子", scannedOfTotal:"已扫描 {n} / {total} 条帖子", found:"找到的 TapeOut 帖子", foundOne:"找到的 TapeOut 帖子", coverage:"扫描覆盖", scannedShort:"已扫描",
    lastUpdated:"更新于", refresh:"检查新帖子", retry:"重试",
    scanFailed:"暂时无法加载最新保存的结果。没有编造任何数字。请稍后再试。",
    noTapeOut:"已扫描的帖子中未找到 TapeOut 帖子。",
    likely:"可能相关", include:"计入", exclude:"不计入", included:"已计入总计",
    confirmedTotal:"已计入总计", includingLikely:"若计入可能相关帖子",
    partialBadge:"部分", lifetimeBadge:"终身完整",
    partialLine:"仍在扫描更早的帖子，总计还会增长。",
    staleCompleteLine:"更早的历史已全部扫完。最新一端已滞后，在见到更新帖子前仍标注为部分。",
    cardStaleLine:"历史已扫完 · 最新一端滞后 · 部分",
    queuedTopNote:"更早的历史已完成。最新一端会在后台复查。",
    lifetimeLine:"主帖和回复都已扫描到第一帖。",
    stoppedLine:"扫描中途停止，将从中断处继续。",
    continueScan:"立即继续扫描", scannedBackTo:"扫描已到达",
    replyPost:"回复", repliesFound:"条为回复",
    mainFeed:"主帖", repliesFeed:"回复", backTo:"已扫至", pendingFeed:"尚未开始",
    rankByViews:"浏览排名", showMore:"显示更多帖子", viewsPerMonth:"每月浏览量",
    newestSeen:"扫描见到的最新帖子",
    staleNote:"扫描见到的该账号最新帖子是 {date}。如果已有更新的 TapeOut 帖子，列表来源可能对该账号滞后。",
    countedAcross:"目前已在 {accounts} 个账号中计入 {posts} 条 TapeOut 帖子。",
    sortBy:"排序",
    checkingNew:"正在后台检查更新的帖子…",
    boardSearch:"搜索排行榜", boardSearchPh:"筛选已列出的账号",
    boardEmpty:"排行榜上暂无匹配该搜索的账号。清除后可看到全部账号，或在上方搜索该用户名进行扫描。",
    sortedBy:"按{label}排序，从高到低。点按账号打开主页。",
    postSearch:"筛选这些帖子", postSearchPh:"帖子标题中的词",
    postSort:"帖子排序", newest:"最新优先", mostViews:"浏览最多", mostLikes:"点赞最多", mostComments:"评论最多",
    noPostMatch:"没有已计入帖子匹配该筛选。",
    showing:"显示 {shown} / {total}",
    engRate:"每 100 浏览的互动", activeMonths:"活跃月份", activeMonth:"活跃月份",
    sourcesTitle:"数字来源",
    sourcesBody:"帖子列表来自免费公开列表来源，该来源镜像 X 公开时间线。每条已计入帖子的浏览、点赞、评论和转发随后通过 FxTwitter 从公开帖子页读取。来源对单个账号停机或滞后时，本页会明确说明并显示见到的最新帖子，不会用猜测填补。",
    signalsTitle:"什么算 TapeOut 帖子",
    signalsBody:"当帖子明确提到 TapeOut、其官方网站，或 TapeOut 生态项目与产品时，该帖计入。TapeOut 帖子串中的回复也计入。单独的弱信号或通用词会标为可能相关，在你选择计入前不进入总计，选择会被保存。",
    navBoard:"排行榜", navAdd:"添加帖子", navHow:"计数方式",
    totalViews:"全部已计入浏览", signalLabel:"信号",
    cardScanned:"目前已扫描 {n} 条帖子", sections:"栏目", accountsWord:"个账号",
    sealNote:"已盖章", independentCard:"独立社区工具，并非 TapeOut 官方",
    queuedNote:"后台扫描会持续向更早翻页，直到主帖和回复都到达第一帖，即使关闭本页也会继续。",
    scanProgress:"扫描进度", feedComplete:"已完成", feedScanning:"扫描中", feedStopped:"已停止，将继续", foundLabel:"已找到",
    headerNote:"独立社区统计",
    cardCert:"已计入 TapeOut 帖子证明", cardBest:"浏览量最高的已计入帖子",
    downloaded:"卡片已下载为 PNG，可附到 X 帖子中。",
    loadingData:"正在加载最新计入总计…",
    dataError:"最新总计无法加载，正在显示本页已有内容。",
    retryLoad:"重新加载", copyFallback:"此处无法自动复制，请选中以下文字复制：",
    noCountedYet:"暂无已计入帖子。下方可能相关帖子正在等待选择。",
    likelyFoundLine:"已找到 {n} 条可能相关的 TapeOut 帖子 · 若计入为 {views} 浏览 · {likes} 点赞 · {comments} 评论。尚未计入：在下方选择计入后，它会进入所有总计、图表和卡片。",
    cooldown:"刚刷新过，请等几分钟再刷新。",
    cachedNote:"实时扫描刚刚失败，正在显示上次保存的结果。",
    repliesCheckFailed:"最新主帖已检查，但最新回复检查刚刚失败，后台会重试。",
    showMoreAccounts:"显示更多账号", likelyWaiting:"条可能相关帖子在下方等待，尚未计入这些总计", saveFailed:"暂时无法保存，数字没有变化，请稍后再试。",
    languageLabel:"语言", viewsPerDay:"每日浏览量",
    officialSite:"TapeOut 官方网站：tapeout.net",
    loadingProfile:"正在加载该账号已计入的帖子…",
    firstLook:"最新帖子使用列表数字，标注为部分。精确的帖子页数字、仅文章信号的帖子以及更早历史会在后台跟进并更新本页。",
    exactUpdating:"正在后台更新精确数字…",
    newestSeenShort:"最新",
    avgShort:"平均浏览", preparingCard:"正在准备卡片…", copying:"正在复制…", waitingTop:"列表来源尚未提供最新帖子。此账号仍标注为部分，后台会重试。",
    totalsPartial:"部分总计：扫描仍在向更早翻页，这些数字还会增长。",
    totalsLifetime:"榜上每个账号都已终身完整。",
    scannedTotal:"共已扫描 {n} 条帖子", partialAccounts:"{total} 个账号中 {n} 个为部分",
    clearFilter:"清除筛选",
    countedFound:"{counted} 条已计入 + {likely} 条可能相关 = 共找到 {found} 条",
    likelyExplain:"只有弱信号，因此在你选择计入前不进入总计。计入一条会被保存，并同时改变所有总计、图表和卡片。",
    likelyWaitingCount:"{n} 条等待中", likelyIncludedCount:"{n} 条已计入",
    chartShare:"{n}%", chartShareNote:"百分比为占已计入浏览的比例", clearPostSearch:"清除帖子筛选",
    methodLead:"三件要知道的事：两个列表都扫完前总计都是部分，弱信号在可能相关中等待，来源滞后时会明确说明而不是猜测。",
    methodScanTitle:"搜索与终身扫描", methodCountsTitle:"什么计入",
    methodPartialTitle:"部分、终身与缺口", methodLagTitle:"来源滞后时",
    methodDatesTitle:"日期与变化的数字",
    methodDetailSummary:"阅读完整部分与终身规则",
    signalsDetailSummary:"阅读已确认与可能相关信号规则",
    countedRange:"已计入帖子", countedRangeOne:"已计入帖子", scanReached:"扫描已到达", newestSeenLabel:"最新",
    feedState:"状态", feedScanned:"已扫描", feedOldest:"最旧到达", feedNewest:"最新",
    shareCaption:"浏览排名第 {rank} · {count} 条已计入帖子 · {range} · 已扫描 {scanned} 条 · {state}",
    shareCaptionOne:"浏览排名第 {rank} · {count} 条已计入帖子 · {range} · 已扫描 {scanned} 条 · {state}",
    boardSummary:"{accounts} 个账号 · {partial} 个部分",
    heroFacts:"主帖、回复与引用帖 · 从最新到最早",
    publicOnly:"仅公开帖子。",
    heroFacts2:"两个列表都扫完前为部分",
    backToTop:"回到搜索",
    rankOf:"共 {n} 个账号", boardTotals:"{posts} 条已计入帖子 · {views} 浏览 · 已扫描 {scanned} 条",
    chartCaption:"{count} 条已计入帖子 · {range} · {state}",
    chartCaptionOne:"{count} 条已计入帖子 · {range} · {state}",
    statCaption:"{count} 条已计入帖子 · 已扫描 {scanned} 条 · {state}",
    statCaptionOne:"{count} 条已计入帖子 · 已扫描 {scanned} 条 · {state}", scanReachedOldest:"扫描已到达",
    pasteTitle:"粘贴帖子链接",
    pasteBody:"一个或多个链接，每行一个。浏览、点赞、评论、日期和标题会自动填入，帖子会加入该账号的主页和排行榜。按 Ctrl+Enter 添加。",
    pasteLabel:"要添加的帖子链接，每行一个", pastePh:"https://x.com/username/status/1234567890",
    pasteButton:"添加这些链接", pasteAdding:"添加中…",
    pasteAdded:"已为 {accounts} 添加 {n} 条帖子，已加入其主页和排行榜。",
    pasteAddedMany:"已为 {accounts} 添加 {n} 条帖子，已加入其主页和排行榜。",
    pasteFailed:"以下链接暂时无法读取，未添加：{links}",
    pasteInvalid:"请先粘贴至少一个 X 帖子链接。",
    trackTitle:"请求跟踪",
    trackBody:"按账号名将公开账号加入队列，后台扫描会处理其公开历史。被请求的账号名不会列在本页。",
    trackLabel:"公开 X 账号", trackButton:"保存请求", trackSaving:"保存中…",
    trackSaved:"已保存。@{username} 已加入后台扫描队列。",
    trackAlready:"@{username} 已被请求过，仍在后台扫描队列中。",
    trackCount:"已保存 {n} 个跟踪请求。被请求的账号名不会列在本页。",
    trackCountOne:"已保存 1 个跟踪请求。被请求的账号名不会列在本页。",
    handTitle:"手动添加帖子",
    handBody:"仅在上方粘贴链接不起作用时需要。只输入公开帖子链接：保存前会从帖子核实作者、日期、标题和数据。手动添加的帖子单独列出，永不改变已计入总计。",
    handLabel:"X 帖子链接", handButton:"添加帖子", handAdding:"核实中…",
    handAdded:"已添加至下方：@{username}，{date}，{views} 浏览。已计入总计没有变化。",
    handListTitle:"手动添加的帖子",
    searchInvalid:"请先输入公开 X 用户名，例如 @Blonskr。",
    searchingFor:"正在搜索 @{username}…",
    searchQueued:"初次查看暂时无法完成。@{username} 仍在队列中，后台扫描会处理；请几分钟后再试。",
    methodLedger:[["部分","两个列表尚未扫完，或最新一端已滞后。总计还会增长。"],
      ["可能相关","只有弱信号。在你选择计入前不进入任何总计。"],
      ["终身完整","主帖和回复都已扫描到第一帖，且两个列表的最新一端都在一周内。"]],
  },
} as const;
type Lang = keyof typeof T;
type TabKey = "views"|"posts"|"likes"|"comments"|"avg";

function fill(s:string, vars:Record<string,string|number>){
  return Object.entries(vars).reduce((acc,[k,v])=>acc.replace(`{${k}}`,String(v)),s);
}
function normalizeInput(value:string){
  return value.normalize("NFKC").replace(/[\u200b-\u200d\ufeff\u00ad]/g,"");
}
function parseUsernameInput(value:string){
  return normalizeInput(value).trim()
    .replace(/^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\//i,"")
    .replace(/[/?#].*$/,"").replace(/^@/,"");
}
function isStaleTop(iso:string|null|undefined){
  if(!iso) return false;
  const today=new Date().toISOString().slice(0,10);
  const diffDays=Math.round((Date.parse(`${today}T00:00:00Z`)-Date.parse(`${iso}T00:00:00Z`))/86400000);
  return diffDays>7;
}
function isHistoryComplete(cov:{scanState?:string}|null|undefined){
  return cov?.scanState==="complete";
}
function isDisplayComplete(cov:{scanState?:string;scanned?:number;fetchedAt?:string|null;scannedTo:string|null;postsTo?:string|null;repliesTo?:string|null}|null|undefined){
  if(cov?.scanState==="complete" && cov.scanned===0 && !cov.scannedTo)
    return !!cov.fetchedAt && Date.now()-Date.parse(cov.fetchedAt)<=7*24*60*60*1000;
  return cov?.scanState==="complete" && !!cov.scannedTo && !isStaleTop(cov.scannedTo)
    && !isStaleTop(cov.postsTo ?? cov.scannedTo)
    && !isStaleTop(cov.repliesTo ?? cov.scannedTo);
}
function Badge({complete,lang}:{complete:boolean;lang:Lang}){
  const t=T[lang];
  return (
    <span className="badge-pill inline-block shrink-0 border px-2.5 py-1 text-[0.6875rem] font-bold uppercase leading-none tracking-[0.1em]"
      style={complete
        ? {borderColor:"var(--accent)",color:"var(--accent)"}
        : {borderColor:"var(--warn)",color:"var(--warn)",background:"var(--warn-bg)",transform:"rotate(-0.8deg)"}}>
      {complete ? t.lifetimeBadge : t.partialBadge}
    </span>
  );
}

function ScanProgress({cov,found,lang,scanning,counted,likely}:{cov:Coverage;found:number;lang:Lang;scanning:boolean;counted?:number;likely?:number}){
  const t=T[lang];
  const complete=isDisplayComplete(cov);
  const feed=(label:string,count:number,from:string|null|undefined,state:string|undefined,to?:string|null)=>(
    <div className="border-t pt-3" style={{borderColor:"var(--border)"}}>
      <p className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="text-sm font-bold">{label}</span>
        <span className="text-xs font-bold uppercase tracking-[0.08em]" style={{color:state==="complete"?"var(--accent)":"var(--warn)"}}>
          {state==="complete"?t.feedComplete:state==="stopped"?t.feedStopped:count>0||state==="partial"?t.feedScanning:t.pendingFeed}
        </span>
      </p>
      <dl className="num mt-2 grid grid-cols-3 gap-x-3 text-sm">
        <div><dt className="text-[0.6875rem] font-bold uppercase tracking-[0.08em]" style={{color:"var(--dim)"}}>{t.feedScanned}</dt>
          <dd className="mt-0.5 font-semibold">{fmt(count)}</dd></div>
        <div><dt className="text-[0.6875rem] font-bold uppercase tracking-[0.08em]" style={{color:"var(--dim)"}}>{t.feedOldest}</dt>
          <dd className="mt-0.5">{from?`${fmtDateShort(from,lang)}, ${from.slice(0,4)}`:"—"}</dd></div>
        <div><dt className="text-[0.6875rem] font-bold uppercase tracking-[0.08em]" style={{color:"var(--dim)"}}>{t.feedNewest}</dt>
          <dd className="mt-0.5">{to?`${fmtDateShort(to,lang)}, ${to.slice(0,4)}`:"—"}</dd></div>
      </dl>
    </div>
  );
  return (
    <div className="scan-panel mt-5 border px-4 py-4 sm:px-5" style={{borderColor:"var(--border)",borderTopColor:"var(--text)",background:"var(--surface)"}}
      aria-label={t.scanProgress}>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="text-sm font-bold uppercase tracking-[0.08em]">{t.scanProgress}</span>
        <Badge complete={complete} lang={lang} />
        <span className="num text-sm" style={{color:"var(--dim)"}}>
          {cov.totalPosts!=null && cov.totalPosts>cov.scanned
            ? fill(t.scannedOfTotal,{n:fmt(cov.scanned),total:fmt(cov.totalPosts)})
            : <>{fmt(cov.scanned)} {t.scanned}</>} · {fmt(found)} {found===1?t.foundOne:t.found}
          {scanning && <> · {t.scanning}</>}
        </span>
      </p>
      {counted!==undefined && likely!==undefined && likely>0 && counted+likely===found && (
        <p className="num mt-1.5 text-sm font-semibold">
          {fill(t.countedFound,{counted:fmt(counted),likely:fmt(likely),found:fmt(found)})}
        </p>
      )}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {feed(t.mainFeed,cov.postsScanned??0,cov.postsFrom,cov.mainState,cov.postsTo)}
        {feed(t.repliesFeed,cov.repliesScanned??0,cov.repliesFrom,cov.repliesState,cov.repliesTo)}
      </div>
      <p className="num mt-3 text-sm leading-relaxed" style={{color:"var(--dim)"}}>
        {cov.scannedTo && !cov.postsTo && !cov.repliesTo && <>{t.newestSeen}: {fmtDate(cov.scannedTo,lang)}. </>}
        {cov.scannedFrom && !cov.postsFrom && !cov.repliesFrom && <>{t.scannedBackTo.charAt(0).toUpperCase()+t.scannedBackTo.slice(1)} {fmtDate(cov.scannedFrom,lang)}. </>}
        {cov.fetchedAt && <>{t.lastUpdated} {new Date(cov.fetchedAt).toLocaleString(lang==="zh"?"zh-CN":"en-US",{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"})}.</>}
      </p>
      {!complete && !isHistoryComplete(cov) && <p className="mt-1 text-sm leading-relaxed" style={{color:"var(--dim)"}}>{t.queuedNote}</p>}
    </div>
  );
}

function drawSeal(ctx: CanvasRenderingContext2D, cx:number, cy:number, r:number, lang:Lang, lifetime:boolean){
  const ink = lifetime ? "#2ee6a8" : "#ff8a3c";
  const sans="-apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
  const serif="Georgia, 'Times New Roman', 'Songti SC', serif";
  const now=new Date();
  const dateStr = lang==="zh"
    ? `${now.getFullYear()}年${now.getMonth()+1}月${now.getDate()}日`
    : now.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}).toUpperCase();
  ctx.save();
  ctx.translate(cx,cy);
  ctx.rotate(-0.21);
  ctx.globalAlpha=0.92;
  ctx.strokeStyle=ink; ctx.fillStyle=ink;
  const ring=(radius:number,width:number,alpha:number,dx:number,dy:number)=>{
    ctx.save(); ctx.globalAlpha=alpha; ctx.lineWidth=width;
    ctx.beginPath(); ctx.arc(dx,dy,radius,0,Math.PI*2); ctx.stroke(); ctx.restore();
  };
  ring(r,6,0.9,0,0); ring(r-2,3,0.45,1.5,-1); ring(r-13,2.5,0.85,0,0); ring(r-15,1.5,0.4,-1,1.5);
  ctx.save(); ctx.globalAlpha=0.55; ctx.lineWidth=2.5; ctx.setLineDash([0.1,6]); ctx.lineCap="round";
  ctx.beginPath(); ctx.arc(0,0,r-44,0,Math.PI*2); ctx.stroke(); ctx.restore();
  const ringText = lang==="zh" ? "TAPEOUT VOICE · 独立社区工具 · " : "TAPEOUT VOICE · INDEPENDENT COMMUNITY · ";
  ctx.textAlign="center"; ctx.textBaseline="middle";
  const textR=r-27;
  let ringSize=17; ctx.font=`700 ${ringSize}px ${sans}`;
  const ringWidth=[...ringText].reduce((a,ch)=>a+ctx.measureText(ch).width+2.5,0);
  if(ringWidth>Math.PI*2*textR){ ringSize=Math.max(10,Math.floor(ringSize*(Math.PI*2*textR)/ringWidth)); ctx.font=`700 ${ringSize}px ${sans}`; }
  let angle=-Math.PI/2;
  for(const ch of ringText){
    const w=ctx.measureText(ch).width;
    const step=(w+2.5)/textR;
    ctx.save();
    ctx.rotate(angle+step/2);
    ctx.translate(0,-textR);
    ctx.fillText(ch,0,0);
    ctx.restore();
    angle+=step;
  }
  ctx.save(); ctx.translate(0,-40); ctx.lineWidth=3.5; ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(-34,-11); ctx.lineTo(-14,-11); ctx.moveTo(-34,11); ctx.lineTo(-14,11); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-14,-17); ctx.lineTo(2,-17);
  ctx.arc(2,0,17,-Math.PI/2,Math.PI/2); ctx.lineTo(-14,17); ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.arc(24,0,4.5,0,Math.PI*2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(28.5,0); ctx.lineTo(40,0); ctx.stroke();
  ctx.restore();
  const fitText=(text:string,weight:number,size:number,family:string,maxWidth:number)=>{
    let s=size; ctx.font=`${weight} ${s}px ${family}`;
    while(ctx.measureText(text).width>maxWidth && s>10){ s-=1; ctx.font=`${weight} ${s}px ${family}`; }
  };
  const state = lang==="zh" ? (lifetime?"终身完整":"部分") : (lifetime?"LIFETIME":"PARTIAL");
  ctx.textAlign="center"; ctx.textBaseline="middle";
  fitText(state,700,lang==="zh"?30:27,serif,104);
  ctx.fillText(state,0,4);
  fitText(dateStr,600,19,sans,100);
  ctx.fillText(dateStr,0,38);
  fitText(lang==="zh"?"扫描状态":"scan state",400,15,sans,84);
  ctx.globalAlpha=0.85;
  ctx.fillText(lang==="zh"?"扫描状态":"scan state",0,62);
  ctx.globalAlpha=0.92;
  ctx.save();
  ctx.beginPath(); ctx.arc(0,0,r,0,Math.PI*2); ctx.clip();
  let seed=1234567;
  const rand=()=>{ seed=(seed*1103515245+12345)%2147483648; return seed/2147483648; };
  ctx.fillStyle="#03100b";
  for(let i=0;i<640;i++){
    const a=rand()*Math.PI*2, d=Math.sqrt(rand())*r;
    ctx.globalAlpha=0.05+rand()*0.22;
    ctx.fillRect(Math.cos(a)*d,Math.sin(a)*d,1+rand()*2.6,1+rand()*2.6);
  }
  ctx.fillStyle=ink;
  for(let i=0;i<46;i++){
    const a=rand()*Math.PI*2, d=r-4-rand()*12;
    ctx.globalAlpha=0.25+rand()*0.5;
    ctx.beginPath(); ctx.arc(Math.cos(a)*d,Math.sin(a)*d,0.8+rand()*2.2,0,Math.PI*2); ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

function drawCard(canvas: HTMLCanvasElement, p: Profile, lang: Lang, lifetime=false, rank=p.rankViews, scannedCount: number|null=null, staleComplete=false){
  const ctx = canvas.getContext("2d"); if(!ctx) return;
  const t = T[lang]; const W=1600,H=900; canvas.width=W; canvas.height=H;
  const ink="#f2ebd9", dim="#a9bfae", line="#1e4636", accent="#2ee6a8", warn="#ffb03a", paper="#03100b", deep="#020b07", brass="#ff8a3c";
  const sans="-apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
  const serif="Georgia, 'Times New Roman', 'Songti SC', 'SimSun', serif";
  const mono="ui-monospace, 'SF Mono', Menlo, Consolas, monospace";
  ctx.fillStyle=paper; ctx.fillRect(0,0,W,H);
  ctx.strokeStyle="rgba(46,230,168,0.08)"; ctx.lineWidth=1;
  for(let x=56;x<W;x+=56){ ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke(); }
  for(let y=56;y<H;y+=56){ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }
  ctx.strokeStyle=brass; ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(46,842); ctx.lineTo(560,842); ctx.lineTo(560,796); ctx.stroke();
  ctx.beginPath(); ctx.arc(560,788,7,0,Math.PI*2); ctx.stroke();
  ctx.strokeStyle=accent;
  ctx.beginPath(); ctx.moveTo(W-46,250); ctx.lineTo(W-300,250); ctx.lineTo(W-300,300); ctx.stroke();
  ctx.beginPath(); ctx.arc(W-300,308,7,0,Math.PI*2); ctx.stroke();
  let seed=987654321;
  const rand=()=>{ seed=(seed*1103515245+12345)%2147483648; return seed/2147483648; };
  for(let i=0;i<500;i++){
    ctx.globalAlpha=0.025+rand()*0.05;
    ctx.fillStyle=rand()>0.5?"#cbbd97":"#fffdf6";
    ctx.fillRect(rand()*W,rand()*H,1+rand()*2,1+rand()*1.4);
  }
  for(let i=0;i<40;i++){
    ctx.globalAlpha=0.03+rand()*0.045; ctx.strokeStyle="#b7a67f"; ctx.lineWidth=1;
    const x=rand()*W,y=rand()*H,a=rand()*Math.PI,l=4+rand()*9;
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l); ctx.stroke();
  }
  ctx.globalAlpha=1;
  ctx.strokeStyle=deep; ctx.lineWidth=3; ctx.strokeRect(30,30,W-60,H-60);
  ctx.strokeStyle=brass; ctx.lineWidth=1.5; ctx.strokeRect(46,46,W-92,H-92);
  ctx.fillStyle=deep; ctx.fillRect(46,46,W-92,150);
  ctx.fillStyle=brass; ctx.fillRect(104,84,18,18);
  ctx.fillStyle=brass; ctx.fillRect(46,196,W-92,5);
  ctx.fillStyle=ink; ctx.fillRect(46,208,W-92,1.5);
  ctx.fillStyle=brass; ctx.fillRect(W-236,H-53,190,7);
  ctx.strokeStyle=brass; ctx.lineWidth=3;
  for(const [cx,cy,dx,dy] of [[30,30,1,1],[W-30,30,-1,1],[30,H-30,1,-1],[W-30,H-30,-1,-1]] as const){
    ctx.beginPath(); ctx.moveTo(cx+dx*26,cy); ctx.lineTo(cx,cy); ctx.lineTo(cx,cy+dy*26); ctx.stroke();
  }
  ctx.save(); ctx.globalAlpha=0.5; ctx.strokeStyle=brass; ctx.lineWidth=5;
  ctx.beginPath(); ctx.moveTo(1160,238); ctx.lineTo(1330,238);
  ctx.arc(1330,330,92,-Math.PI/2,Math.PI/2); ctx.lineTo(1160,422); ctx.closePath(); ctx.stroke();
  ctx.strokeStyle=accent; ctx.lineWidth=5;
  ctx.beginPath(); ctx.arc(1452,330,30,0,Math.PI*2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1482,330); ctx.lineTo(1546,330); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1108,282); ctx.lineTo(1160,282); ctx.moveTo(1108,378); ctx.lineTo(1160,378); ctx.stroke();
  ctx.restore();
  const L=104,R=W-104;
  ctx.fillStyle="#f2ebd9"; ctx.font=`700 38px ${serif}`; ctx.textAlign="left"; ctx.textBaseline="alphabetic";
  ctx.fillText("TapeOut Voice", L+34, 122);
  ctx.fillStyle="#a9bfae"; ctx.font=`600 21px ${sans}`;
  try{ (ctx as unknown as {letterSpacing:string}).letterSpacing="3px"; }catch{ /* older canvas */ }
  ctx.fillText(lang==="zh"?"独立社区统计":"INDEPENDENT COMMUNITY STATS", L+34, 160);
  try{ (ctx as unknown as {letterSpacing:string}).letterSpacing="0px"; }catch{ /* older canvas */ }
  ctx.textAlign="right"; ctx.fillStyle="#f2ebd9"; ctx.font=`400 27px ${sans}`;
  ctx.fillText(new Date().toLocaleDateString(lang==="zh"?"zh-CN":"en-US",{month:"short",day:"numeric",year:"numeric"}), R, 122);
  ctx.font=`600 21px ${sans}`; ctx.fillStyle="#ff8a3c";
  ctx.fillText(lang==="zh"?"并非 TapeOut 官方":"NOT OFFICIAL TAPEOUT", R, 160);
  ctx.textAlign="left";

  ctx.fillStyle=accent; ctx.font=`700 24px ${sans}`;
  ctx.fillText(lang==="zh"?t.cardCert:t.cardCert.toUpperCase(), L, 252);
  const nameText=`@${p.username}`;
  let nameSize=122; ctx.font=`700 ${nameSize}px ${serif}`;
  while(ctx.measureText(nameText).width>R-L-250 && nameSize>42){ nameSize-=6; ctx.font=`700 ${nameSize}px ${serif}`; }
  ctx.fillStyle=ink; ctx.fillText(nameText, L, 372);
  const rankText=`#${rank}`;
  ctx.save();
  ctx.strokeStyle=brass; ctx.lineWidth=3;
  ctx.beginPath(); ctx.arc(R-92,318,82,0,Math.PI*2); ctx.stroke();
  ctx.strokeStyle=line; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.arc(R-92,318,70,0,Math.PI*2); ctx.stroke();
  ctx.strokeStyle=accent; ctx.lineWidth=2; ctx.setLineDash([1,7]); ctx.lineCap="round";
  ctx.beginPath(); ctx.arc(R-92,318,76,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle=accent; ctx.textAlign="center";
  let rankSize=64; ctx.font=`700 ${rankSize}px ${mono}`;
  while(ctx.measureText(rankText).width>118 && rankSize>30){ rankSize-=4; ctx.font=`700 ${rankSize}px ${mono}`; }
  ctx.fillText(rankText, R-92, 338);
  ctx.font=`600 19px ${sans}`; ctx.fillStyle=dim;
  ctx.fillText(lang==="zh"?"浏览排名":"BY VIEWS", R-92, 368);
  ctx.restore(); ctx.textAlign="left";

  ctx.font=`600 33px ${sans}`; ctx.fillStyle=ink;
  const range=rangeLabel(p,lang);
  const countLine = lang==="zh"
    ? `${fmt(p.count)} 条已计入 TapeOut 帖子${range?` · ${range}`:""}`
    : `${fmt(p.count)} TapeOut ${p.count===1?"post":"posts"} counted${range?` · ${range}`:""}`;
  let countSize=33;
  while(ctx.measureText(countLine).width>R-L-230 && countSize>20){ countSize-=1; ctx.font=`600 ${countSize}px ${sans}`; }
  ctx.fillText(countLine, L, 436);
  ctx.font=`600 27px ${sans}`; ctx.fillStyle=lifetime?accent:warn;
  ctx.fillText(lifetime?t.lifetimeLine:staleComplete?t.cardStaleLine:t.partialLine, L, 480);

  const stats: [string,string][] = [
    [fmt(p.views), t.views],[fmt(p.likes), t.likes],
    [fmt(p.replies), t.comments],[fmt(p.best.views), lang==="zh"?"最佳帖子浏览":"most viewed post"],
  ];
  const colW=(R-L)/4;
  ctx.strokeStyle=ink; ctx.lineWidth=2.5;
  ctx.beginPath(); ctx.moveTo(L,528); ctx.lineTo(R,528); ctx.stroke();
  stats.forEach(([v,label],i)=>{
    const x=L+i*colW;
    if(i>0){ ctx.strokeStyle=line; ctx.lineWidth=1.5;
      ctx.beginPath(); ctx.moveTo(x-26,552); ctx.lineTo(x-26,664); ctx.stroke(); }
    let vSize=68; ctx.font=`700 ${vSize}px ${mono}`;
    while(ctx.measureText(v).width>colW-58 && vSize>28){ vSize-=4; ctx.font=`700 ${vSize}px ${mono}`; }
    ctx.fillStyle=i===0?accent:ink; ctx.fillText(v, x, 622);
    ctx.font=`600 22px ${sans}`; ctx.fillStyle=dim;
    try{ (ctx as unknown as {letterSpacing:string}).letterSpacing="2px"; }catch{ /* older canvas */ }
    ctx.fillText(lang==="zh"?label:label.toUpperCase(), x, 658);
    try{ (ctx as unknown as {letterSpacing:string}).letterSpacing="0px"; }catch{ /* older canvas */ }
  });
  ctx.strokeStyle=line; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(L,692); ctx.lineTo(R,692); ctx.stroke();

  if(p.count>0){
    ctx.font=`700 21px ${sans}`; ctx.fillStyle=accent;
    ctx.fillText(lang==="zh"?t.cardBest:t.cardBest.toUpperCase(), L, 734);
    let bestTitle=p.best.title.replace(/\s+/g," ").trim();
    ctx.font=`italic 700 34px ${serif}`;
    while([...bestTitle].length>8 && ctx.measureText(bestTitle).width>1010) bestTitle=[...bestTitle].slice(0,-2).join("").trimEnd();
    if(bestTitle!==p.best.title.replace(/\s+/g," ").trim()) bestTitle=`${bestTitle}…`;
    ctx.fillStyle=ink; ctx.fillText(bestTitle, L, 776);
    ctx.font=`400 24px ${sans}`; ctx.fillStyle=dim;
    ctx.fillText(`${fmtDate(p.best.date,lang)} · ${fmt(p.best.views)} ${t.views} · ${fmt(p.best.likes)} ${t.likes} · ${fmt(p.best.replies)} ${t.comments}`, L, 812);
  }
  const footerText = scannedCount!==null
    ? `${fill(t.cardScanned,{n:fmt(scannedCount)})} · ${t.trackedOnly}`
    : t.trackedOnly;
  let footSize=25; ctx.font=`400 ${footSize}px ${sans}`; ctx.fillStyle=dim;
  while(ctx.measureText(footerText).width>1010 && footSize>18){ footSize-=1; ctx.font=`400 ${footSize}px ${sans}`; }
  ctx.fillText(footerText, L, 838);
  drawSeal(ctx, 1424, 772, 80, lang, lifetime);
}

export function App(){
  const [lang,setLangState] = useState<Lang>(()=>{ try{ return localStorage.getItem("tapeout-voice-lang")==="zh"?"zh":"en"; }catch{ return "en"; } });
  function setLang(l:Lang){ setLangState(l); try{ localStorage.setItem("tapeout-voice-lang",l); }catch{ /* private mode */ }
    setNotice("");
    setShareNotice(""); setCopyFallback(""); setProfileNotice(null); }
  useEffect(()=>{ document.documentElement.lang = lang==="zh"?"zh-CN":"en"; },[lang]);
  const t = T[lang];
  const [selected,setSelected] = useState<string|null>(null);
  const [notFound,setNotFound] = useState<string|null>(null);
  const [notFoundInfo,setNotFoundInfo] = useState<ScanResult|null>(null);
  const [tab,setTab] = useState<TabKey>("views");
  const [notice,setNotice] = useState("");
  const [shareNotice,setShareNotice] = useState("");
  const [profileNotice,setProfileNotice] = useState<{username:string;text:string}|null>(null);
  const [copyFallback,setCopyFallback] = useState("");
  const cardRef = useRef<HTMLCanvasElement|null>(null);
  const profileHeadingRef = useRef<HTMLHeadingElement|null>(null);
  const panelHeadingRef = useRef<HTMLHeadingElement|null>(null);
  const [query,setQuery] = useState("");
  const [boardFilter,setBoardFilter] = useState("");
  const [pasteLinks,setPasteLinks] = useState("");
  const [pasteNotice,setPasteNotice] = useState("");
  const [trackInput,setTrackInput] = useState("");
  const [trackNotice,setTrackNotice] = useState("");
  const [handUrl,setHandUrl] = useState("");
  const [handNotice,setHandNotice] = useState("");
  const deferredBoardFilter = useDeferredValue(boardFilter);
  const [boardLimit,setBoardLimit] = useState(50);
  const [likelyLimit,setLikelyLimit] = useState(50);
  const [postFilter,setPostFilter] = useState("");
  const deferredPostFilter = useDeferredValue(postFilter);
  const [postSort,setPostSort] = useState<"date"|"views"|"likes"|"comments">("date");
  const queryClient = useQueryClient();
  useEffect(()=>{
    const onOnline=()=>queryClient.invalidateQueries();
    window.addEventListener("online",onOnline);
    return ()=>window.removeEventListener("online",onOnline);
  },[queryClient]);
  const interactedRef = useRef(false);
  const navSeqRef = useRef(0);
  const cachedProfiles = useQuery({ queryKey:["cachedProfiles"],
    queryFn:async()=>{ const fresh=await api.listCachedProfiles({});
      try{ localStorage.setItem("tapeout-voice-board",JSON.stringify(fresh)); }catch{ /* quota */ }
      return fresh; },
    initialData:(): ApiResponse<typeof api,"listCachedProfiles">|undefined=>{ try{ const v=JSON.parse(localStorage.getItem("tapeout-voice-board")??"null");
      return v && Array.isArray(v.profiles) && v.profiles.length ? v : undefined; }catch{ return undefined; } },
    initialDataUpdatedAt:0, staleTime:15000, retry:1,
    refetchInterval:60000 });
  const addPostState = useQuery({ queryKey:["addPostState"],
    queryFn:()=>api.getAddPostState({}), staleTime:30000, retry:1 });
  const savedDecisions = useQuery({
    queryKey:["postDecisions",selected?.toLowerCase() ?? ""],
    queryFn:()=>api.getPostDecisions({username:selected ?? ""}),
    enabled:!!selected, staleTime:30000, retry:1 });
  const [live,setLive] = useState<{profile:Profile;coverage:Coverage}|null>(null);
  const [scanError,setScanError] = useState<string|null>(null);
  const [exactFor,setExactFor] = useState<string[]>([]);
  const [pendingOpen,setPendingOpen] = useState<string|null>(null);
  const [localDecisions,setLocalDecisions] = useState<Record<string,boolean>>({});
  const noticeRef = useRef("");
  noticeRef.current = notice;
  const langRef = useRef(lang);
  langRef.current = lang;
  const suppressProfileFocusRef = useRef(false);
  const suppressPanelFocusRef = useRef(false);
  const replaceHistoryRef = useRef(true);
  function scrollLater(id:string,delay=80){
    const seq=navSeqRef.current;
    setTimeout(()=>{ if(seq!==navSeqRef.current) return;
      const el=document.getElementById(id); if(!el) return;
      const far=Math.abs(el.getBoundingClientRect().top)>window.innerHeight*2;
      el.scrollIntoView({behavior:far?"auto":scrollBehavior(),block:"start"}); },delay);
  }
  const clearTransientNotice=()=>{
    const cur=noticeRef.current; if(!cur) return;
    if(cur===t.checkingNew || cur===t.scanning || cur.includes(t.loadingProfile)) setNotice("");
  };
  const clearProfileNotices=()=>{ setShareNotice(""); setCopyFallback(""); };

  const profile = live && selected && live.profile.username.toLowerCase()===selected.toLowerCase() ? live.profile : null;
  const coverage: Coverage|null = profile && live ? live.coverage : null;
  const { decisionMap, likelyPosts, chosenProfile, includingLikelyProfile } = useMemo(()=>{
    const decisionMap = new Map<string,boolean>();
    if(profile) for(const d of savedDecisions.data?.decisions ?? [])
      decisionMap.set(statusIdOf(d.url),d.included);
    if(profile) for(const [k,v] of Object.entries(localDecisions)){
      const [user,id]=k.split(":");
      if(user===profile.username.toLowerCase() && id) decisionMap.set(id,v);
    }
    const confirmedPosts = profile ? profile.posts.filter(x=>x.tier!=="likely") : [];
    const likelyPosts = profile ? profile.posts.filter(x=>x.tier==="likely") : [];
    const chosenPosts = profile ? [...confirmedPosts, ...likelyPosts.filter(x=>decisionMap.get(statusIdOf(x.url)))] : [];
    const chosenProfile = profile ? profileFromPosts(profile.username, chosenPosts.length?chosenPosts:confirmedPosts) : null;
    const includingLikelyProfile = profile ? profileFromPosts(profile.username, profile.posts) : null;
    return { decisionMap, likelyPosts, chosenProfile, includingLikelyProfile };
  },[profile,localDecisions,savedDecisions.data]);
  const selectedRef = useRef<string|null>(null);
  selectedRef.current = selected;
  const notFoundRef = useRef<string|null>(null);
  notFoundRef.current = notFound;
  const scanSeq = useRef(0);
  const openSeq = useRef(0);
  const openInFlight = useRef(new Map<string,Promise<Awaited<ReturnType<typeof api.getCachedProfile>>>>());
  const decisionMut = useMutation({
    mutationFn:(v:{username:string;url:string;included:boolean})=>api.setPostDecision(v),
    onSuccess:(_r,v)=>{
      queryClient.invalidateQueries({queryKey:["postDecisions",v.username.toLowerCase()]});
      queryClient.invalidateQueries({queryKey:["cachedProfiles"]});
    },
    onError:()=>setNotice(T[langRef.current].saveFailed),
  });
  function decidePost(username:string,url:string,included:boolean){
    setLocalDecisions(prev=>({...prev,[`${username.toLowerCase()}:${statusIdOf(url)}`]:included}));
    decisionMut.mutate({username,url,included});
  }
  function openProfile(name:string,keepProfileNotice=false){ interactedRef.current=true; navSeqRef.current+=1;
    scanSeq.current+=1; openSeq.current+=1; setPendingOpen(null);
    if(selectedRef.current?.toLowerCase()!==name.toLowerCase()) clearProfileNotices();
    if(!keepProfileNotice) setProfileNotice(null);
    setSelected(name); setNotFound(null); setNotFoundInfo(null); setScanError(null); setNotice("");
    scrollLater("profile"); }
  function invalidatePendingNavigation(){
    interactedRef.current=true; navSeqRef.current+=1;
    scanSeq.current+=1; openSeq.current+=1;
    setPendingOpen(null);
    setProfileNotice(null);
    clearTransientNotice();
  }
  const continueMut = useMutation({
    mutationFn:(v:{username:string;manual?:boolean})=>api.continueScan({username:v.username,manual:!!v.manual}),
    onMutate:(v)=>{ if(v.manual)
      setProfileNotice(cur=>cur&&cur.username.toLowerCase()===v.username.toLowerCase()?null:cur); },
    onSuccess:(r,v)=>{
      const tt=T[langRef.current];
      queryClient.invalidateQueries({queryKey:["cachedProfiles"]});
      const current = selectedRef.current ?? notFoundRef.current;
      if(current?.toLowerCase()!==r.username.toLowerCase()) return;
      if(r.found>0){
        const prof=profileFromPosts(r.username, r.posts as Post[]);
        if(selectedRef.current?.toLowerCase()!==r.username.toLowerCase()){
          suppressProfileFocusRef.current=true; replaceHistoryRef.current=true; clearProfileNotices();
        }
        setLive({profile:prof,coverage:covFrom(r)});
        setSelected(r.username); setNotFound(null); setNotFoundInfo(null);
      } else if(r.scanned>0){
        setNotFoundInfo(r);
      }
      const continueText=r.message?.includes("replies check failed")?tt.repliesCheckFailed:r.message?.includes("has not served")?tt.waitingTop:tt.stoppedLine;
      if(r.message && v.manual) setProfileNotice({username:r.username,text:continueText});
      else if(r.message && (!noticeRef.current || noticeRef.current===tt.checkingNew || noticeRef.current===tt.stoppedLine || noticeRef.current===tt.waitingTop || noticeRef.current===tt.repliesCheckFailed))
        setNotice(continueText);
    },
    onError:(_e,v)=>{
      const tt=T[langRef.current];
      const current = selectedRef.current ?? notFoundRef.current;
      if(current?.toLowerCase()!==v.username.toLowerCase()) return;
      if(v.manual) setProfileNotice({username:v.username,text:tt.stoppedLine});
      else if(!noticeRef.current || noticeRef.current===tt.checkingNew || noticeRef.current===tt.stoppedLine)
        setNotice(tt.stoppedLine);
    },
  });
  const enrichMut = useMutation({
    mutationFn:(username:string)=>api.enrichTop({username}),
    onMutate:(username)=>{ setExactFor(prev=>[...prev,username]); },
    onSuccess:(r)=>{
      queryClient.invalidateQueries({queryKey:["cachedProfiles"]});
      const current = selectedRef.current ?? notFoundRef.current;
      if(current?.toLowerCase()!==r.username.toLowerCase()) return;
      if(r.found>0){
        const prof=profileFromPosts(r.username, r.posts as Post[]);
        if(selectedRef.current?.toLowerCase()!==r.username.toLowerCase()){
          suppressProfileFocusRef.current=true; replaceHistoryRef.current=true; clearProfileNotices();
        }
        setLive({profile:prof,coverage:covFrom(r)});
        setSelected(r.username); setNotFound(null); setNotFoundInfo(null);
      } else if(r.scanned>0 && notFoundRef.current){
        setNotFoundInfo(r);
      }
    },
    onSettled:(_d,_e,username)=>{ setExactFor(prev=>{ const i=prev.findIndex(x=>x.toLowerCase()===username.toLowerCase());
      return i<0?prev:[...prev.slice(0,i),...prev.slice(i+1)]; }); },
  });
  const searchMut = useMutation({
    mutationFn:(v:{username:string;force?:boolean})=>api.searchProfile({username:v.username,force:!!v.force}),
    onSuccess:(r)=>{
      const tt=T[langRef.current];
      queryClient.invalidateQueries({queryKey:["cachedProfiles"]});
      const current = selectedRef.current ?? notFoundRef.current;
      if(!current || current.toLowerCase()!==r.username.toLowerCase()){
        if(noticeRef.current===fill(tt.searchingFor,{username:r.username})) setNotice("");
        return;
      }
      if(r.found>0){
        const prof=profileFromPosts(r.username, r.posts as Post[]);
        if(selectedRef.current?.toLowerCase()!==r.username.toLowerCase()){
          suppressProfileFocusRef.current=true; replaceHistoryRef.current=true; clearProfileNotices();
        }
        setLive({profile:prof,coverage:covFrom(r)});
        setSelected(r.username); setNotFound(null); setNotFoundInfo(null); setScanError(null);
        setNotice(r.needsEnrich?tt.firstLook:"");
        if(r.needsEnrich) enrichMut.mutate(r.username);
      } else {
        setSelected(null); setLive(null); setScanError(null);
        setNotFound(r.username); setNotFoundInfo(r.scanned>0||r.scanState==="complete"?r:null);
        setNotice("");
        setProfileNotice({username:r.username,
          text:r.status==="error" ? fill(tt.searchQueued,{username:r.username})
            : r.scanned===0 && r.scanState==="complete" ? tt.emptyAccountSub
            : `${r.scanned} ${tt.scanned}. ${tt.noTapeOut}`});
        scrollLater("not-found",50);
      }
    },
    onError:(_e,v)=>{
      const tt=T[langRef.current];
      setSelected(null); setLive(null);
      setNotFound(v.username); setNotFoundInfo(null); setNotice("");
      setProfileNotice({username:v.username,text:fill(tt.searchQueued,{username:v.username})});
      scrollLater("not-found",50);
    },
  });
  function runSearch(raw:string){
    const name=parseUsernameInput(raw);
    if(!/^[A-Za-z0-9_]{1,15}$/.test(name)){ setNotice(t.searchInvalid); return; }
    // Already counted account: show the stored profile at once, like a
    // leaderboard click. openCached refreshes the newest posts in the
    // background when the top is stale, so search never waits on a live
    // scan for an account the page already knows.
    const known=(cachedProfiles.data?.profiles??[])
      .find(x=>x.username.toLowerCase()===name.toLowerCase() && x.found>0);
    if(known){ void openCached(known); return; }
    interactedRef.current=true; navSeqRef.current+=1; scanSeq.current+=1; openSeq.current+=1;
    setPendingOpen(null); setProfileNotice(null); setScanError(null);
    setSelected(null); setLive(null); setNotFound(name); setNotFoundInfo(null);
    setNotice(fill(t.searchingFor,{username:name}));
    searchMut.mutate({username:name});
  }
  const pasteMut = useMutation({
    mutationFn:(links:string)=>api.addPostLinks({links}),
    onSuccess:(r)=>{
      const tt=T[langRef.current];
      queryClient.invalidateQueries({queryKey:["cachedProfiles"]});
      const parts:string[]=[];
      if(r.added.length)
        parts.push(fill(r.added.length===1?tt.pasteAdded:tt.pasteAddedMany,
          {n:fmt(r.added.length),accounts:r.accounts.map(a=>`@${a}`).join(", ")}));
      if(r.failed.length)
        parts.push(fill(tt.pasteFailed,{links:r.failed.join(" ")}));
      setPasteNotice(parts.join(" "));
      setPasteLinks(r.failed.join("\n"));
    },
    onError:()=>{ setPasteNotice(T[langRef.current].saveFailed); },
  });
  const trackMut = useMutation({
    mutationFn:(username:string)=>api.requestTracking({username}),
    onSuccess:(r)=>{
      const tt=T[langRef.current];
      queryClient.invalidateQueries({queryKey:["addPostState"]});
      setTrackNotice(fill(r.already?tt.trackAlready:tt.trackSaved,{username:r.username}));
      setTrackInput("");
    },
    onError:()=>{ setTrackNotice(T[langRef.current].saveFailed); },
  });
  const handMut = useMutation({
    mutationFn:(url:string)=>api.addCommunityPost({url}),
    onSuccess:(r)=>{
      const tt=T[langRef.current];
      if(r.ok && r.post){
        queryClient.invalidateQueries({queryKey:["addPostState"]});
        setHandNotice(fill(tt.handAdded,{username:r.post.username,
          date:fmtDate(r.post.date,langRef.current),views:fmt(r.post.views)}));
        setHandUrl("");
      } else setHandNotice(r.message ?? tt.saveFailed);
    },
    onError:()=>{ setHandNotice(T[langRef.current].saveFailed); },
  });
  const continuingFor = useRef<string>("");
  const continuePendingRef = useRef(false);
  continuePendingRef.current = continueMut.isPending;
  const stoppedRetries = useRef<Map<string,{scanned:number;count:number}>>(new Map());
  function stoppedRetryAllowed(name:string,scanned:number){
    const prev=stoppedRetries.current.get(name.toLowerCase());
    if(prev && prev.scanned===scanned && prev.count>=4) return false;
    stoppedRetries.current.set(name.toLowerCase(),
      {scanned,count:prev&&prev.scanned===scanned?prev.count+1:1});
    return true;
  }
  useEffect(()=>{
    if(!live || !selected) return;
    if(live.coverage.scanState==="complete") return;
    const key=`${live.profile.username}:${live.coverage.scanned}:${live.coverage.scanState}:${live.coverage.fetchedAt??""}`;
    if(continuingFor.current===key) return;
    const slowRetry=live.coverage.scanState==="stopped" || !!live.coverage.message;
    continuingFor.current=key;
    let timer: ReturnType<typeof setTimeout>;
    let fired=false;
    const attempt=()=>{ if(continuePendingRef.current) timer=setTimeout(attempt,1500);
      else { fired=true;
        if(slowRetry && !stoppedRetryAllowed(live.profile.username,live.coverage.scanned)) return;
        continueMut.mutate({username:live.profile.username}); } };
    timer=setTimeout(attempt, slowRetry?30000:1200);
    return ()=>{ clearTimeout(timer);
      if(!fired && continuingFor.current===key) continuingFor.current=""; };
  },[live,selected]);
  useEffect(()=>{
    if(!notFound || !notFoundInfo || notFoundInfo.scanState==="complete" || notFoundInfo.scanned===0) return;
    const key=`nf:${notFound}:${notFoundInfo.scanned}:${notFoundInfo.scanState}:${notFoundInfo.fetchedAt??""}`;
    if(continuingFor.current===key) return;
    const slowRetry=notFoundInfo.scanState==="stopped" || !!notFoundInfo.message;
    continuingFor.current=key;
    let timer: ReturnType<typeof setTimeout>;
    let fired=false;
    const attempt=()=>{ if(continuePendingRef.current) timer=setTimeout(attempt,1500);
      else { fired=true;
        if(slowRetry && !stoppedRetryAllowed(notFound,notFoundInfo.scanned)) return;
        continueMut.mutate({username:notFound}); } };
    timer=setTimeout(attempt, slowRetry?30000:1500);
    return ()=>{ clearTimeout(timer);
      if(!fired && continuingFor.current===key) continuingFor.current=""; };
  },[notFound,notFoundInfo]);

  async function openCached(c:{username:string;fetchedAt:string|null;lastTopRefreshAt?:string|null},keepProfileNotice=false){
    interactedRef.current=true; navSeqRef.current+=1;
    scanSeq.current+=1;
    setScanError(null);
    if(!keepProfileNotice) setProfileNotice(null);
    const seq = ++openSeq.current;
    setPendingOpen(c.username);
    setNotice(`@${c.username} · ${t.loadingProfile}`);
    try{
      const openKey=c.username.toLowerCase();
      let openPromise=openInFlight.current.get(openKey);
      if(!openPromise){
        openPromise=api.getCachedProfile({username:c.username});
        openInFlight.current.set(openKey,openPromise);
        void openPromise.then(()=>{ if(openInFlight.current.get(openKey)===openPromise) openInFlight.current.delete(openKey); },
          ()=>{ if(openInFlight.current.get(openKey)===openPromise) openInFlight.current.delete(openKey); });
      }
      const r = await openPromise;
      if(seq!==openSeq.current){ setPendingOpen(cur=>cur===c.username?null:cur);
        if(noticeRef.current===`@${c.username} · ${t.loadingProfile}`) setNotice("");
        return; }
      setPendingOpen(null);
      if(r.found===0){ clearProfileNotices(); setSelected(null); setLive(null); setScanError(null); setNotFound(r.username); setNotFoundInfo(r);
        if(!keepProfileNotice) setProfileNotice({username:r.username,
          text:r.scanned===0 && r.scanState==="complete" ? t.emptyAccountSub
            : `${r.scanned} ${t.scanned}. ${t.noTapeOut}`});
        setNotice(""); return; }
      const prof = profileFromPosts(r.username, r.posts as Post[]);
      setLive({profile:prof,coverage:covFrom(r)});
      openProfile(r.username,keepProfileNotice);
      const topAt = c.lastTopRefreshAt ?? c.fetchedAt;
      const age = topAt ? Date.now()-Date.parse(topAt) : Infinity;
      if(age > 10*60*1000){
        enrichMut.mutate(c.username);
      }
    }catch{
      if(seq!==openSeq.current){ setPendingOpen(cur=>cur===c.username?null:cur);
        if(noticeRef.current===`@${c.username} · ${t.loadingProfile}`) setNotice("");
        return; }
      setPendingOpen(null);
      setProfileNotice(cur=>cur&&cur.username.toLowerCase()===c.username.toLowerCase()?null:cur);
      if(!selectedRef.current){ setScanError(c.username); setNotice(""); }
      else setNotice(`@${c.username}: ${t.scanFailed}`);
    }
  }
  function openByName(name:string){
    const c=(cachedProfiles.data?.profiles??[]).find(x=>x.username.toLowerCase()===name.toLowerCase() && x.found>0);
    if(c){ openCached(c); return; }
    setQuery(name);
    runSearch(name);
  }
  const openByNameRef = useRef(openByName);
  openByNameRef.current = openByName;
  const restoreHash = useRef<string|null>(
    typeof location!=="undefined" ? (location.hash.match(/^#\/@?([A-Za-z0-9_]{1,15})$/)?.[1] ?? null) : null);
  useEffect(()=>{
    if(!restoreHash.current || (!cachedProfiles.data && !cachedProfiles.isError)) return;
    if(interactedRef.current){ restoreHash.current=null; return; }
    const name=restoreHash.current; restoreHash.current=null;
    openByNameRef.current(name);
  },[cachedProfiles.data,cachedProfiles.isError]);
  useEffect(()=>{
    if(restoreHash.current) return;
    const desired = selected ? `#/${selected}` : notFound ? `#/${notFound}` : "";
    if(location.hash!==desired){
      const url=desired || `${location.pathname}${location.search}`;
      if(replaceHistoryRef.current) history.replaceState(null,"",url);
      else history.pushState(null,"",url);
    }
    replaceHistoryRef.current=false;
  },[selected,notFound]);
  const initialSectionHash = useRef<string|null>(
    typeof location!=="undefined" && ["#leaderboard","#add-post","#methodology"].includes(location.hash)
      ? location.hash.slice(1) : null);
  useEffect(()=>{
    if(initialSectionHash.current){ const id=initialSectionHash.current; initialSectionHash.current=null;
      scrollLater(id,120); }
    const onHash=()=>{
      const section=["#leaderboard","#add-post","#methodology"].includes(location.hash)
        ? location.hash.slice(1) : null;
      if(section){
        invalidatePendingNavigation();
        if(section==="leaderboard"){ setSelected(null); setLive(null); setNotFound(null); setNotFoundInfo(null); }
        scrollLater(section,50); return;
      }
      const name=location.hash.match(/^#\/@?([A-Za-z0-9_]{1,15})$/)?.[1] ?? null;
      if(!name){ invalidatePendingNavigation(); setSelected(null); setLive(null); setNotFound(null); setNotFoundInfo(null); return; }
      if(!selectedRef.current || selectedRef.current.toLowerCase()!==name.toLowerCase()){
        invalidatePendingNavigation(); openByNameRef.current(name);
      }
    };
    window.addEventListener("hashchange",onHash);
    return ()=>window.removeEventListener("hashchange",onHash);
  },[]);

  const covMap = useMemo(()=>{
    const m = new Map<string,Coverage>();
    for(const c of cachedProfiles.data?.profiles ?? []) m.set(c.username.toLowerCase(), covFrom(c));
    return m;
  },[cachedProfiles.data]);
  const allProfiles = useMemo(()=>{
    const cached=cachedProfiles.data?.profiles ?? [];
    const summaryProfile=(username:string,count:number,views:number,likes:number,replies:number,reposts:number,from:string,to:string):Profile=>({
      username,posts:[],count,views,likes,replies,reposts,bookmarks:0,
      avg:avgOf(views,count),engagement:likes+replies+reposts,
      best:{username,date:"",title:"",url:`https://x.com/${username}`,views:0,likes:0,replies:0,reposts:0,bookmarks:0},
      from,to,rankViews:0});
    const merged=cached
      .filter(c=>c.found>0)
      .map(c=>summaryProfile(c.username,c.count,c.views,c.likes,c.replies,c.reposts,c.from??"",c.to??""))
      .filter(p=>p.count>0);
    const sortedViews=[...merged].sort((a,b)=>b.views-a.views);
    const rankByViews=new Map<number,number>();
    sortedViews.forEach((p,i)=>{ if(!rankByViews.has(p.views)) rankByViews.set(p.views,i+1); });
    merged.forEach(p=>{ p.rankViews=rankByViews.get(p.views)??1; });
    return merged;
  },[cachedProfiles.data]);
  const tabKey = (p:Profile)=> tab==="views"?p.views:tab==="posts"?p.count:tab==="likes"?p.likes:tab==="comments"?p.replies:(p.count?p.views/p.count:0);
  const board = useMemo(()=>{
    const key = tabKey;
    return [...allProfiles].sort((a,b)=>key(b)-key(a)||b.views-a.views||a.username.toLowerCase().localeCompare(b.username.toLowerCase()));
  },[tab,allProfiles]);
  const filteredBoard = useMemo(()=>{
    const q=parseUsernameInput(deferredBoardFilter).toLowerCase();
    return board.filter(p=>p.username.toLowerCase().includes(q));
  },[board,deferredBoardFilter]);
  const boardRanks = useMemo(()=>{
    const sorted=[...board].sort((a,b)=>tabKey(b)-tabKey(a));
    const firstAt=new Map<number,number>();
    sorted.forEach((p,i)=>{ const k=tabKey(p); if(!firstAt.has(k)) firstAt.set(k,i); });
    const m=new Map<string,number>();
    for(const p of board) m.set(p.username.toLowerCase(), firstAt.get(tabKey(p))??0);
    return m;
  },[board,tab]);
  const tabs: {k:TabKey;label:string}[] = [
    {k:"views",label:t.views},{k:"posts",label:t.posts},{k:"likes",label:t.likes},{k:"comments",label:t.comments},{k:"avg",label:t.avg},
  ];
  const totals = useMemo(()=>{
    const covs=allProfiles.map(x=>covMap.get(x.username.toLowerCase())).filter(Boolean) as Coverage[];
    return {
      posts:allProfiles.reduce((a,x)=>a+x.count,0),
      views:allProfiles.reduce((a,x)=>a+x.views,0),
      likes:allProfiles.reduce((a,x)=>a+x.likes,0),
      comments:allProfiles.reduce((a,x)=>a+x.replies,0),
      accounts:allProfiles.length,
      scanned:covs.reduce((a,x)=>a+x.scanned,0),
      partial:allProfiles.filter(x=>!isDisplayComplete(covMap.get(x.username.toLowerCase()))).length,
      newestSeen:covs.map(x=>x.scannedTo).filter(Boolean).sort().at(-1)??null,
      oldestReached:covs.map(x=>x.scannedFrom).filter(Boolean).sort()[0]??null,
    };
  },[allProfiles,covMap]);
  const lastUpdatedOverall = useMemo(()=>{
    const times=(cachedProfiles.data?.profiles??[]).filter(c=>c.found>0).map(c=>c.fetchedAt).filter(Boolean) as string[];
    return times.sort().at(-1) ?? null;
  },[cachedProfiles.data]);

  const displayRank = chosenProfile
    ? 1 + allProfiles.filter(x=>x.username.toLowerCase()!==chosenProfile.username.toLowerCase() && x.views>chosenProfile.views).length
    : 0;
  const chosenReplyCount = useMemo(
    ()=>chosenProfile?.posts.filter(x=>x.kind==="reply").length??0,[chosenProfile]);
  const chartData = useMemo(()=>{
    if(!chosenProfile || chosenProfile.count===0) return null;
    const manyPosts = chosenProfile.posts.length>36;
    const monthMap = chosenProfile.posts.reduce((m,p)=>{ const k=p.date.slice(0,7); m.set(k,(m.get(k)??0)+p.views); return m; },new Map<string,number>());
    const monthKeys=[...monthMap.keys()].sort();
    const spanMonths = monthKeys.length>1
      ? (Number((monthKeys.at(-1)??"").slice(0,4))-Number((monthKeys[0]??"").slice(0,4)))*12
        + Number((monthKeys.at(-1)??"").slice(5,7))-Number((monthKeys[0]??"").slice(5,7))+1 : 1;
    const byMonth = manyPosts && spanMonths>=3;
    const byDay = manyPosts && !byMonth;
    const byYear = byMonth && spanMonths>36;
    const buckets = byYear
      ? (()=>{ const ym=chosenProfile.posts.reduce((m,p)=>{ const k=p.date.slice(0,4); m.set(k,(m.get(k)??0)+p.views); return m; },new Map<string,number>());
          const years=[...ym.keys()].sort();
          const y0=Number(years[0]??"2026"), y1=Number(years.at(-1)??y0);
          return Array.from({length:y1-y0+1},(_,i)=>{ const k=String(y0+i);
            return {key:k,label:k,views:ym.get(k)??0,best:false}; }); })()
      : byDay
      ? (()=>{ const dayMap=chosenProfile.posts.reduce((m,p)=>{ m.set(p.date,(m.get(p.date)??0)+p.views); return m; },new Map<string,number>());
          const days=[...dayMap.keys()].sort();
          const start=new Date(`${days[0]??"2026-01-01"}T00:00:00Z`);
          const end=new Date(`${days.at(-1)??days[0]??"2026-01-01"}T00:00:00Z`);
          const span=Math.round((end.getTime()-start.getTime())/86400000)+1;
          return Array.from({length:span},(_,i)=>{ const d=new Date(start.getTime()+i*86400000);
            const k=d.toISOString().slice(0,10);
            return {key:k,label:fmtDateShort(k,lang),views:dayMap.get(k)??0,best:false}; }); })()
      : byMonth
      ? Array.from({length:spanMonths},(_,i)=>{
          const first=monthKeys[0]??"2026-01";
          const d=new Date(Number(first.slice(0,4)),Number(first.slice(5,7))-1+i,1);
          const k=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
          return {key:k,label:d.toLocaleDateString(lang==="zh"?"zh-CN":"en-US",{month:"short",year:"numeric"}),views:monthMap.get(k)??0,best:false};
        })
      : [...chosenProfile.posts].sort((a,b)=>-newerFirst(a,b))
          .map(p=>({key:p.url,label:fmtDateShort(p.date,lang),views:p.views,best:p.url===chosenProfile.best.url}));
    return {buckets,byDay,byMonth,byYear,
      total:buckets.reduce((a,b)=>a+b.views,0),
      maxV:Math.max(1,...buckets.map(b=>b.views)),
      topBucket:buckets.reduce((a,b)=>b.views>a.views?b:a,buckets[0]??{key:"",label:"",views:0,best:false})};
  },[chosenProfile,lang]);
  const filteredPosts = useMemo(()=>{
    if(!chosenProfile) return [];
    const q=normalizeInput(deferredPostFilter).trim().toLowerCase();
    const filtered=chosenProfile.posts.filter(x=>!q||normalizeInput(x.title).toLowerCase().includes(q)||normalizeInput(x.signal??"").toLowerCase().includes(q));
    return [...filtered].sort((a,b)=> (postSort==="views"?b.views-a.views:postSort==="likes"?b.likes-a.likes:postSort==="comments"?b.replies-a.replies:0)
      || newerFirst(a,b));
  },[chosenProfile,deferredPostFilter,postSort]);
  const [listLimit,setListLimit] = useState(50);
  useEffect(()=>{ setListLimit(50); setLikelyLimit(50); setPostFilter(""); setPostSort("date"); },[selected,notFound]);
  const [cardBusy,setCardBusy] = useState<"download"|"copy"|null>(null);
  function downloadCard(){
    if(!chosenProfile || cardBusy) return; const profile=chosenProfile;
    setCardBusy("download");
    setShareNotice(t.preparingCard);
    requestAnimationFrame(()=>{
   try{
    const canvas = document.createElement("canvas");
    drawCard(canvas, profile, lang, isDisplayComplete(coverage), displayRank, coverage?.source==="scanned"?coverage.scanned:null, isHistoryComplete(coverage) && !isDisplayComplete(coverage));
    const save=(url:string,revoke:boolean)=>{
      const a = document.createElement("a"); a.href=url;
      a.download=`tapeout-voice-${profile.username}-${isDisplayComplete(coverage)?"lifetime":"partial"}-${new Date().toISOString().slice(0,10)}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      if(revoke) setTimeout(()=>URL.revokeObjectURL(url),4000);
    };
    if(canvas.toBlob){
      canvas.toBlob((blob)=>{
        if(blob) save(URL.createObjectURL(blob),true);
        else save(canvas.toDataURL("image/png"),false);
        setCardBusy(null);
        if(selectedRef.current?.toLowerCase()===profile.username.toLowerCase())
          setShareNotice(T[langRef.current].downloaded);
      },"image/png");
    } else { save(canvas.toDataURL("image/png"),false); setCardBusy(null);
      if(selectedRef.current?.toLowerCase()===profile.username.toLowerCase())
        setShareNotice(T[langRef.current].downloaded); }
   }catch{
    setCardBusy(null);
    if(selectedRef.current?.toLowerCase()===profile.username.toLowerCase())
      setShareNotice(T[langRef.current].saveFailed);
   }
    });
  }
  async function copyShare(){
    if(!chosenProfile || cardBusy) return; const profile=chosenProfile;
    setCardBusy("copy");
    setShareNotice(t.copying);
    const partial = !isDisplayComplete(coverage);
    const staleComplete = isHistoryComplete(coverage) && partial;
    const range=rangeLabel(profile,lang);
    const scannedPart = coverage?.source==="scanned"
      ? (lang==="zh" ? ` · 已扫描 ${fmt(coverage.scanned)} 条帖子` : ` · ${fmt(coverage.scanned)} posts scanned so far`) : "";
    const text = lang==="zh"
      ? `@${profile.username} 在 TapeOut Voice 上浏览排名 #${displayRank}（共 ${fmt(Math.max(totals.accounts,displayRank))} 个账号）\n${fmt(profile.count)} 条已计入 TapeOut 帖子${range?`（${range}）`:""} · ${fmt(profile.views)} 浏览 · ${fmt(profile.likes)} 点赞 · ${fmt(profile.replies)} 评论${scannedPart}\n${staleComplete?"部分：更早历史已扫完，最新一端滞后。":partial?"部分：扫描仍在进行，总计还会增长。":"终身完整：终身扫描已完成。"} #TapeOut`
      : `@${profile.username} is #${displayRank} of ${fmt(Math.max(totals.accounts,displayRank))} accounts by views on TapeOut Voice\n${fmt(profile.count)} TapeOut ${profile.count===1?"post":"posts"} counted${range?` (${range})`:""} · ${fmt(profile.views)} views · ${fmt(profile.likes)} likes · ${fmt(profile.replies)} comments${scannedPart}\n${staleComplete?"Partial: older history fully scanned; newest end stale.":partial?"Partial: still scanning older posts, so the total will grow.":"Lifetime complete: lifetime scan complete."} #TapeOut`;
    try{ await navigator.clipboard.writeText(text);
      if(selectedRef.current?.toLowerCase()===profile.username.toLowerCase()){ setCopyFallback(""); setShareNotice(T[langRef.current].copied); } }
    catch{ if(selectedRef.current?.toLowerCase()===profile.username.toLowerCase()){
      setShareNotice(T[langRef.current].copyFallback); setCopyFallback(text); } }
    finally{ setCardBusy(null); }
  }

  const cardSigRef = useRef("");
  useEffect(()=>{
    if(!cardRef.current || !chosenProfile) return;
    const sig=[chosenProfile.username,chosenProfile.count,chosenProfile.views,chosenProfile.likes,
      chosenProfile.replies,chosenProfile.best.url,chosenProfile.best.views,chosenProfile.best.title,
      chosenProfile.best.likes,chosenProfile.best.replies,chosenProfile.best.date,
      chosenProfile.from,chosenProfile.to,lang,isDisplayComplete(coverage),displayRank,
      coverage?.source==="scanned"?coverage.scanned:"",isHistoryComplete(coverage),
      new Date().toDateString()].join("|");
    if(sig===cardSigRef.current) return;
    cardSigRef.current=sig;
    const canvas=cardRef.current, prof=chosenProfile;
    const raf=requestAnimationFrame(()=>drawCard(canvas,prof,lang,isDisplayComplete(coverage),displayRank,coverage?.source==="scanned"?coverage.scanned:null,isHistoryComplete(coverage) && !isDisplayComplete(coverage)));
    return ()=>cancelAnimationFrame(raf);
  },[chosenProfile,lang,coverage?.scanState,coverage?.scanned,coverage?.scannedTo,coverage?.postsTo,coverage?.repliesTo,coverage?.source,displayRank]);
  useEffect(()=>{
    if(!selected) return;
    if(suppressProfileFocusRef.current){ suppressProfileFocusRef.current=false; return; }
    profileHeadingRef.current?.focus({preventScroll:true});
  },[selected]);
  useEffect(()=>{ clearProfileNotices(); },[selected]);
  useEffect(()=>{
    if(!(notFound||scanError)) return;
    if(suppressPanelFocusRef.current){ suppressPanelFocusRef.current=false; return; }
    panelHeadingRef.current?.focus({preventScroll:true});
  },[notFound,scanError]);
  const profileNoticeBox=(name:string)=> profileNotice && profileNotice.username.toLowerCase()===name.toLowerCase() ? (
    <p role="status" className="mt-4 rounded-[3px] border border-t-2 px-4 py-3.5 text-sm leading-relaxed"
      style={{borderColor:"var(--border)",borderTopColor:"var(--text)",background:"var(--surface)",color:"var(--text)"}}>{profileNotice.text}</p>
  ) : null;
  const inputStyle = {background:"var(--surface)",borderColor:"var(--border)",color:"var(--text)"} as const;

  return (
    <div className="min-h-screen" style={{background:"var(--bg)",color:"var(--text)"}}>
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main className="main-shell mx-auto w-full max-w-5xl px-safe-or-5 pb-16 pt-6 sm:px-safe-or-6">
        <div className="masthead flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pb-4">
          <p className="flex flex-wrap items-baseline gap-x-3"><span className="gate-mark" aria-hidden="true"><svg width="52" height="34" viewBox="0 0 52 34" fill="none"><path d="M4 6h14a11 11 0 0 1 0 22H4z" stroke="#ff8a3c" strokeWidth="3"/><circle cx="34" cy="17" r="4" stroke="#2ee6a8" strokeWidth="3"/><path d="M38 17h10" stroke="#2ee6a8" strokeWidth="3"/><path d="M0 11h4M0 23h4" stroke="#ff8a3c" strokeWidth="3"/></svg></span><span className="serif text-[1.5rem] font-bold tracking-tight">TapeOut Voice</span><span className="hidden text-[0.6875rem] font-semibold uppercase tracking-[0.16em] sm:inline" style={{color:"var(--dim)"}}>{t.headerNote}</span></p>
          <div className="flex items-center gap-1 text-sm" role="group" aria-label={t.languageLabel}>
            {(["en","zh"] as Lang[]).map((l)=>(
              <span key={l} className="flex items-center gap-1">
                <button type="button" aria-label={l==="en"?"English":"中文"} aria-pressed={lang===l}
                  onClick={()=>setLang(l)} className="lang-btn min-w-11 px-2 font-semibold"
                  style={lang===l?{color:"var(--text)",textDecoration:"underline",textUnderlineOffset:"4px"}:{color:"var(--dim)"}}>
                  {l==="en"?"EN":"中文"}
                </button>
              </span>
            ))}
          </div>
        </div>

        <nav className="site-nav flex flex-wrap gap-x-1 gap-y-1 text-sm font-semibold" aria-label={t.sections}>
          <button type="button" aria-label={t.navBoard} className="navlink"
            onClick={()=>{ invalidatePendingNavigation(); setSelected(null); setLive(null); setNotFound(null); setNotFoundInfo(null); setScanError(null); scrollLater("leaderboard",50); }}>{t.navBoard}</button>
          <button type="button" aria-label={t.navAdd} className="navlink"
            onClick={()=>{ invalidatePendingNavigation(); scrollLater("add-post",0); }}>{t.navAdd}</button>
          <button type="button" aria-label={t.navHow} className="navlink"
            onClick={()=>{ invalidatePendingNavigation(); scrollLater("methodology",0); }}>{t.navHow}</button>
          <span className="dateline" aria-hidden="true">{new Date().toLocaleDateString(lang==="zh"?"zh-CN":"en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"})}</span>
        </nav>

        <section className="hero-panel pt-6 sm:pt-12">
          <div className="hero-grid">
          <div className="hero-copy">
          <h1 className="serif max-w-2xl text-[2.375rem] font-bold leading-[1.06] tracking-tight sm:text-[3.5rem]">{t.tagline.split("TapeOut").map((part,i,arr)=><span key={i}>{part}{i<arr.length-1?<em>TapeOut</em>:null}</span>)}</h1>
          <p className="mt-5 max-w-[38rem] text-base leading-[1.7] sm:text-[1.0625rem]" style={{color:"var(--dim)"}}>{t.sub}</p>
          <p className="hero-facts mt-4 text-xs font-bold uppercase tracking-[0.1em]" style={{color:"var(--accent)"}}>
            <span className="block">{t.heroFacts}</span>
            <span className="block">{t.heroFacts2}</span>
            <span className="block">{t.publicOnly}</span>
          </p>
          </div>
          <div className="hero-action">
          <form onSubmit={e=>{e.preventDefault(); runSearch(query);}} className="search-form mt-2 flex flex-wrap gap-2">
            <label className="search-label" htmlFor="username-search">{t.searchLabel}</label>
            <input id="username-search" aria-label={t.searchLabel}
              value={query} onChange={e=>setQuery(e.target.value)}
              placeholder={t.placeholder} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              className="search-input min-h-14 min-w-0 flex-1 basis-40 border-[1.5px] px-4 text-lg outline-none"
              style={{background:"var(--surface)",borderColor:"var(--text)",color:"var(--text)"}} />
            <button type="submit" aria-label={t.search} aria-busy={searchMut.isPending} disabled={searchMut.isPending}
              className="btn-ink btn-primary min-h-14 shrink-0 px-8 text-base font-bold tracking-wide disabled:opacity-50"
              style={{background:"var(--brass)",color:"#ffffff"}}>{searchMut.isPending?t.scanning:t.search}</button>
          </form>
          {!cachedProfiles.isPending ? (
          <div className="totals-band num mt-7 border-b border-t-2 py-4" style={{borderColor:"var(--border)",borderTopColor:"var(--text)"}}>
            <p className="sr-only">{fill(t.countedAcross,{posts:fmt(totals.posts),accounts:totals.accounts})} {fmt(totals.views)} {t.totalViews}. {totals.partial>0?t.totalsPartial:t.totalsLifetime}</p>
            <div aria-hidden="true" className="totals-grid">
              {[{v:fmt(totals.posts),label:t.posts},
                {v:fmt(totals.views),label:t.views},
                {v:fmt(totals.accounts),label:t.accountsWord}].map(x=>(
                <span key={x.label} className="totals-stat">
                  <span className="serif totals-num">{x.v}</span>
                  <span className="totals-label">{x.label}</span>
                </span>
              ))}
              <span className="totals-badge"><Badge complete={totals.partial===0 && totals.accounts>0} lang={lang} /></span>
            </div>
            <p className="totals-note mt-2.5 text-sm leading-relaxed" style={{color:"var(--dim)"}}>
              {totals.partial>0?t.totalsPartial:t.totalsLifetime}
            </p>
            <dl className="totals-ledger" aria-label={t.coverage}>
              {totals.scanned>0 && <div><dt>{t.scannedShort}</dt><dd>{fmt(totals.scanned)}</dd></div>}
              <div><dt>{t.partialBadge}</dt><dd>{fmt(totals.partial)} / {fmt(totals.accounts)}</dd></div>
              <div><dt>{t.likes}</dt><dd>{fmt(totals.likes)}</dd></div>
              <div><dt>{t.comments}</dt><dd>{fmt(totals.comments)}</dd></div>
              {totals.oldestReached && <div><dt>{t.scanReachedOldest}</dt><dd>{fmtDate(totals.oldestReached,lang)}</dd></div>}
              {totals.newestSeen && <div><dt>{t.newestSeenLabel}</dt><dd>{fmtDate(totals.newestSeen,lang)}</dd></div>}
              {lastUpdatedOverall && <div className="totals-ledger-wide"><dt>{t.lastUpdated}</dt><dd>{new Date(lastUpdatedOverall).toLocaleString(lang==="zh"?"zh-CN":"en-US",{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"})}</dd></div>}
            </dl>
          </div>
          ) : (
          <div aria-hidden="true" className="totals-band mt-7 border-b border-t-2 py-4" style={{borderColor:"var(--border)",borderTopColor:"var(--text)"}}>
            <div className="flex gap-8">
              {[0,1,2].map(i=>(
                <span key={i} className="block">
                  <span className="block h-7 w-20 animate-pulse rounded-[2px]" style={{background:"var(--surface2)"}} />
                  <span className="mt-2 block h-3 w-12 animate-pulse rounded-[2px]" style={{background:"var(--surface2)"}} />
                </span>
              ))}
            </div>
            <span className="mt-3 block h-4 w-2/3 animate-pulse rounded-[2px]" style={{background:"var(--surface2)"}} />
          </div>
          )}
          </div>
          </div>
          {notice && <p id="page-notice" role="status" className="mt-4 rounded-[3px] border border-t-2 px-4 py-3.5 text-sm leading-relaxed"
            style={{borderColor:"var(--border)",borderTopColor:"var(--text)",background:"var(--surface)",color:"var(--text)"}}>{notice}</p>}
          {cachedProfiles.isPending && (
            <p className="mt-3 text-sm" style={{color:"var(--dim)"}} aria-live="polite">{t.loadingData}</p>
          )}
          {cachedProfiles.isError && (
            <p className="mt-3 flex flex-wrap items-center gap-3 text-sm" role="alert" style={{color:"var(--warn)"}}>
              {t.dataError}
              <button type="button" aria-label={t.retryLoad} onClick={()=>cachedProfiles.refetch()}
                className="font-bold underline underline-offset-4">{t.retryLoad}</button>
            </p>
          )}
        </section>

        {scanError && (
          <section className="mt-8 border-t-2 pt-6" style={{borderColor:"var(--text)"}} aria-live="polite">
            <h2 ref={panelHeadingRef} tabIndex={-1} className="serif text-[1.75rem] font-bold tracking-tight outline-none">@{scanError}</h2>
            <p className="mt-2 leading-relaxed" style={{color:"var(--dim)"}}>{t.scanFailed}</p>
            <p className="mt-2 leading-relaxed" style={{color:"var(--dim)"}}>{t.queuedNote}</p>
            <button type="button" aria-label={t.retry}
              onClick={()=>{ setScanError(null); cachedProfiles.refetch(); }}
              className="btn-ink mt-4 min-h-12 rounded-[3px] px-7 font-bold" style={{background:"var(--text)",color:"var(--bg)"}}>{t.retry}</button>
          </section>
        )}
        {notFound && (
          <section className="mt-8 border-t-2 pt-6" id="not-found" style={{borderColor:"var(--text)"}} aria-live="polite">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h2 ref={panelHeadingRef} tabIndex={-1} className="serif text-[1.75rem] font-bold tracking-tight outline-none">@{notFound} {t.notTracked}</h2>
              {notFoundInfo && <Badge complete={isDisplayComplete(notFoundInfo)} lang={lang} />}
            </div>
            {profileNoticeBox(notFound)}
            {!(notFoundInfo && notFoundInfo.scanned===0 && notFoundInfo.scanState==="complete") && (
              <p className="mt-2 leading-relaxed" style={{color:"var(--dim)"}}>{t.notTrackedSub}</p>
            )}
            {notFoundInfo && notFoundInfo.scanned>0 && (
              <ScanProgress cov={covFrom(notFoundInfo)} found={notFoundInfo.found} lang={lang} scanning={continueMut.isPending && continueMut.variables?.username.toLowerCase()===notFound.toLowerCase()} />
            )}
            {!notFoundInfo && !searchMut.isPending && (
              <button type="button" aria-label={t.retry}
                onClick={()=>runSearch(notFound)}
                className="btn-ink mt-4 min-h-12 rounded-[3px] px-7 font-bold" style={{background:"var(--accent)",color:"var(--on-accent)"}}>{t.retry}</button>
            )}
            {notFoundInfo && notFoundInfo.scanState!=="complete" && (
              <button type="button" aria-label={t.continueScan} disabled={continueMut.isPending && continueMut.variables?.username.toLowerCase()===notFound.toLowerCase()}
                onClick={()=>continueMut.mutate({username:notFound,manual:true})}
                className="btn-ink mt-4 min-h-12 rounded-[3px] px-7 font-bold disabled:opacity-40" style={{background:"var(--accent)",color:"var(--on-accent)"}}>
                {continueMut.isPending && continueMut.variables?.username.toLowerCase()===notFound.toLowerCase()?t.scanning:t.continueScan}
              </button>
            )}
          </section>
        )}

        {profile && chosenProfile && includingLikelyProfile && coverage && (
          <section className="profile-section mt-10" id="profile">
            <button type="button" aria-label={t.back} onClick={()=>{invalidatePendingNavigation();setSelected(null);setLive(null);const seq=navSeqRef.current;setTimeout(()=>{if(seq===navSeqRef.current)document.getElementById("username-search")?.focus();},50);}}
              className="text-sm font-semibold underline underline-offset-4" style={{color:"var(--accent)"}}>← {t.back}</button>
            <div className="profile-head mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
              <h2 ref={profileHeadingRef} tabIndex={-1} className="serif break-all text-[2.5rem] font-bold leading-none tracking-tight outline-none sm:text-[3.25rem]">@{profile.username}</h2>
              <Badge complete={isDisplayComplete(coverage)} lang={lang} />
            </div>
            <p className="profile-rankline num mt-2 text-base">
              {chosenProfile.count>0 && <><b>#{displayRank}</b> <span style={{color:"var(--dim)"}}>{t.rankByViews} · {fill(t.rankOf,{n:fmt(Math.max(totals.accounts,displayRank))})}</span></>}
              <span style={{color:"var(--dim)"}}>{chosenProfile.count>0?" · ":""}{fmt(chosenProfile.count)} {chosenProfile.count===1?t.trackedOne:t.tracked}
              {chosenReplyCount>0 && <> ({chosenReplyCount} {t.repliesFound})</>}
              {rangeLabel(chosenProfile,lang) && <><span className="hidden sm:inline">{" · "}</span><span className="whitespace-nowrap">{" "}{rangeLabel(chosenProfile,lang)}</span></>}</span>
              {" "}<a href={`https://x.com/${profile.username}`} target="_blank" rel="noreferrer"
                className="inline-block whitespace-nowrap px-1 py-2.5 font-semibold underline underline-offset-4" style={{color:"var(--accent)"}}>{t.viewPost} ↗</a>
            </p>
            {chosenProfile.count===0 && likelyPosts.length>0 && (
              <p className="num mt-2 rounded-[3px] px-4 py-3 text-sm font-semibold leading-relaxed"
                style={{background:"var(--warn-bg)",color:"var(--warn)"}}>
                {fill(t.likelyFoundLine,{n:fmt(likelyPosts.length),views:fmt(includingLikelyProfile.views),
                  likes:fmt(includingLikelyProfile.likes),comments:fmt(includingLikelyProfile.replies)})}
              </p>
            )}
            <p className="mt-1 text-sm" style={{color:"var(--dim)"}}>
              {isDisplayComplete(coverage) ? t.lifetimeLine
                : isHistoryComplete(coverage) ? t.staleCompleteLine
                : coverage.scanState==="stopped" ? t.stoppedLine : t.partialLine}
            </p>
            {isHistoryComplete(coverage) && !isDisplayComplete(coverage) && (
              <p className="mt-1 text-sm leading-relaxed" style={{color:"var(--dim)"}}>{t.queuedTopNote}</p>
            )}
            {profileNoticeBox(profile.username)}
            
            {coverage.message && !profileNotice
              && (coverage.message.includes("has not served") || coverage.message.includes("replies check failed")) && (
              <p className="mt-3 rounded-[3px] px-4 py-3 text-sm leading-relaxed"
                style={{background:"var(--warn-bg)",color:"var(--warn)"}}>
                {coverage.message.includes("replies check failed")?t.repliesCheckFailed:t.waitingTop}
              </p>
            )}
            {exactFor.some(x=>x.toLowerCase()===profile.username.toLowerCase()) && (
              <p className="mt-1 flex items-center gap-2 text-sm" style={{color:"var(--dim)"}} aria-live="polite">
                <span className="inline-block h-2.5 w-2.5 shrink-0 animate-pulse rounded-full" style={{background:"var(--accent)"}} />
                {t.exactUpdating}
              </p>
            )}
            <ScanProgress cov={coverage} found={coverage.found ?? profile.count} counted={chosenProfile.count} likely={likelyPosts.filter(x=>!decisionMap.get(statusIdOf(x.url))).length} lang={lang} scanning={continueMut.isPending && continueMut.variables?.username.toLowerCase()===profile.username.toLowerCase()} />
            {isStaleTop(coverage.scannedTo) && !isHistoryComplete(coverage) && (
              <p className="mt-3 rounded-[3px] px-4 py-3 text-sm leading-relaxed"
                style={{background:"var(--warn-bg)",color:"var(--warn)"}}>
                {fill(t.staleNote,{date:fmtDate(coverage.scannedTo??"",lang)})}
              </p>
            )}
            <div className="profile-actions mt-4 flex flex-wrap gap-2">
              <button type="button" aria-label={t.refresh} disabled={exactFor.some(x=>x.toLowerCase()===profile.username.toLowerCase())}
                onClick={()=>{ setNotice(""); enrichMut.mutate(profile.username); }}
                className="btn-ink min-h-12 flex-1 basis-48 rounded-[3px] border px-5 text-sm font-bold sm:flex-none sm:basis-auto" style={{borderColor:"var(--text)",color:"var(--text)"}}>
                {exactFor.some(x=>x.toLowerCase()===profile.username.toLowerCase())?`${t.refresh} · ${t.scanning}`:t.refresh}
              </button>
              {coverage.scanState!=="complete" && (
                <button type="button" aria-label={t.continueScan} disabled={continueMut.isPending && continueMut.variables?.username.toLowerCase()===profile.username.toLowerCase()}
                  onClick={()=>continueMut.mutate({username:profile.username,manual:true})}
                  className="btn-ink min-h-12 flex-1 basis-48 rounded-[3px] px-5 text-sm font-bold sm:flex-none sm:basis-auto" style={{background:"var(--accent)",color:"var(--on-accent)"}}>
                  {continueMut.isPending && continueMut.variables?.username.toLowerCase()===profile.username.toLowerCase()?`${t.continueScan} · ${t.scanning}`:t.continueScan}
                </button>
              )}
            </div>

            <dl className="stat-grid mt-10 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4">
              {[
                {v:chosenProfile.views,label:t.views},{v:chosenProfile.likes,label:t.likes},
                {v:chosenProfile.replies,label:t.comments},{v:chosenProfile.reposts,label:t.reposts},
                {v:chosenProfile.count,label:chosenProfile.count===1?t.postOne:t.posts},{v:chosenProfile.avg,label:t.avg},
                {v:chosenProfile.engagement,label:t.engagementShort},
              ].map((s,i)=>(
                <div key={s.label} className={`stat-tile flex flex-col-reverse ${i===0?"col-span-2 stat-hero":""}`}>
                  <dt className="mt-1.5 whitespace-nowrap text-[0.6875rem] font-bold uppercase tracking-[0.12em]" style={{color:"var(--dim)"}}>{s.label}</dt>
                  <dd className={`num break-all font-bold leading-none tracking-tight ${i===0?"text-[2.75rem] sm:text-[3.25rem]":"text-[1.75rem] sm:text-[2rem]"}`}>{fmt(s.v)}</dd>
                </div>
              ))}
            </dl>
            <p className="num mt-3 text-sm" style={{color:"var(--dim)"}}>{rangeLabel(chosenProfile,lang) ? `${rangeLabel(chosenProfile,lang)} · ` : ""}{t.trackedOnly} · {fill(chosenProfile.count===1?t.statCaptionOne:t.statCaption,{count:fmt(chosenProfile.count),scanned:fmt(coverage.scanned),state:isDisplayComplete(coverage)?t.lifetimeBadge:t.partialBadge})}</p>
            {chosenProfile.count>0 && (
            <p className="num mt-1 text-sm" style={{color:"var(--dim)"}}>
              {chosenProfile.views>0 && <>{(chosenProfile.engagement/chosenProfile.views*100).toFixed(1)} {t.engRate} · </>}
              {new Set(chosenProfile.posts.map(x=>x.date.slice(0,7))).size} {new Set(chosenProfile.posts.map(x=>x.date.slice(0,7))).size===1?t.activeMonth:t.activeMonths}
              {" · "}{chosenReplyCount} {t.replyPost} / {fmt(chosenProfile.count)} {chosenProfile.count===1?t.postOne:t.posts}
            </p>
            )}
            {likelyPosts.some(x=>!decisionMap.get(statusIdOf(x.url))) && (
              <p className="num mt-1 text-sm" style={{color:"var(--warn)"}}>{fmt(likelyPosts.filter(x=>!decisionMap.get(statusIdOf(x.url))).length)} {t.likelyWaiting}</p>
            )}

            {chosenProfile.count===0 && <p className="mt-8 leading-relaxed" style={{color:"var(--dim)"}}>{t.noCountedYet}</p>}
            {chosenProfile.count>0 && (
            <div className="best-post mt-10 border-y-2 py-5" style={{borderColor:"var(--text)"}}>
              <p className="text-xs font-bold uppercase tracking-[0.12em]" style={{color:"var(--accent)"}}>{t.bestPost}</p>
              <a href={chosenProfile.best.url} target="_blank" rel="noreferrer"
                className="serif mt-1 block py-2 text-[1.375rem] font-bold leading-snug underline decoration-1 underline-offset-4 [overflow-wrap:anywhere] sm:text-2xl">{chosenProfile.best.title}</a>
              <p className="num mt-1 text-sm" style={{color:"var(--dim)"}}>
                {fmtDate(chosenProfile.best.date,lang)} · {fmt(chosenProfile.best.views)} {t.views} · {fmt(chosenProfile.best.likes)} {t.likes} · {fmt(chosenProfile.best.replies)} {t.comments} · {t.viewPost} ↗
              </p>
            </div>
            )}

            {chosenProfile.count>0 && chartData && (()=>{ const {buckets,byDay,byMonth,byYear,maxV,topBucket}=chartData; const chartTitle=byDay?t.viewsPerDay:byMonth?t.viewsPerMonth:t.viewsPerPost; return (<>
                <div className="chart-head mt-12 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><h3 className="serif text-[1.625rem] font-bold tracking-tight">{chartTitle}</h3><span className="num text-sm" style={{color:"var(--dim)"}}>{fmt(chartData.total)} {t.views} · {t.chartShareNote} · {fill(chosenProfile.count===1?t.chartCaptionOne:t.chartCaption,{count:fmt(chosenProfile.count),range:rangeLabel(chosenProfile,lang),state:isDisplayComplete(coverage)?t.lifetimeBadge:t.partialBadge})}</span></div>
                <div className="chart-block mt-5 space-y-2.5 border-b pb-5" style={{borderColor:"var(--border)"}} role="img" aria-label={`${chartTitle}: ${buckets.length} ${byYear?(lang==="zh"?"年":"years"):byMonth?(lang==="zh"?"个月":"months"):byDay?(lang==="zh"?"天":"days"):(lang==="zh"?"条帖子":buckets.length===1?"post":"posts")}, ${fmt(chartData.total)} ${t.views}, ${lang==="zh"?"最高":"highest"} ${topBucket.label}: ${fmt(topBucket.views)} ${t.views}`}>
                  {buckets.map(b=>(
                    <div key={b.key} className="chart-row flex items-center gap-2.5 sm:gap-3">
                      <span className="num w-[5.25rem] shrink-0 whitespace-nowrap text-right text-[0.8125rem] sm:w-[6.5rem]" style={{color:"var(--dim)"}}>{b.label}</span>
                      <div className="chart-track h-6 min-w-0 flex-1 rounded-[2px]">
                        <div className="chart-bar h-full rounded-[2px]" style={{width:`${b.views===0?0:Math.max(2,Math.round((b.views/maxV)*100))}%`,
                          background:b.best||b.views===maxV?"var(--brass)":"var(--accent)",opacity:b.best||b.views===maxV?1:0.55}} />
                      </div>
                      <span className="num w-[5.5rem] shrink-0 text-right text-[0.8125rem] font-semibold sm:w-24 sm:text-sm">{fmt(b.views)}
                        <span className="text-[0.6875rem] font-normal" style={{color:"var(--dim)"}}>{chartData.total>0&&b.views>0?` · ${fill(t.chartShare,{n:(b.views/chartData.total*100).toFixed(1)})}`:""}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </>); })()}

            {chosenProfile.count>0 && (<>
            <h3 className="share-head serif mt-12 text-[1.625rem] font-bold tracking-tight">{t.shareCard}</h3>
            <p className="mt-1 text-sm" style={{color:"var(--dim)"}}>{t.shareSub}</p>
            <canvas ref={cardRef} role="img"
              width={1600} height={900} className="card-frame mt-4 w-full" style={{aspectRatio:"16/9",background:"#03100b"}}
              aria-label={`${t.shareCard} @${profile.username}: ${fmt(chosenProfile.count)} ${chosenProfile.count===1?t.trackedOne:t.tracked}, ${fmt(chosenProfile.views)} ${t.views}, ${isDisplayComplete(coverage)?t.lifetimeBadge:t.partialBadge}`} />
            <p className="num mt-2 text-sm" style={{color:"var(--dim)"}}>
              {coverage.source==="scanned"
                ? fill(chosenProfile.count===1?t.shareCaptionOne:t.shareCaption,{rank:displayRank,count:fmt(chosenProfile.count),range:rangeLabel(chosenProfile,lang),scanned:fmt(coverage.scanned),state:isDisplayComplete(coverage)?t.lifetimeBadge:t.partialBadge})
                : `#${displayRank} · ${fill(chosenProfile.count===1?t.chartCaptionOne:t.chartCaption,{count:fmt(chosenProfile.count),range:rangeLabel(chosenProfile,lang),state:isDisplayComplete(coverage)?t.lifetimeBadge:t.partialBadge})}`} · {fill(t.rankOf,{n:fmt(Math.max(totals.accounts,displayRank))})}
            </p>
            <div className="share-actions mt-4 flex flex-wrap gap-2">
              <button type="button" aria-label={t.download} aria-busy={cardBusy==="download"} disabled={cardBusy!==null} onClick={downloadCard}
                className="btn-ink min-h-12 flex-1 basis-48 rounded-[3px] px-6 font-bold sm:flex-none sm:basis-auto" style={{background:"var(--text)",color:"var(--bg)"}}>{cardBusy==="download"?t.preparingCard:t.download}</button>
              <button type="button" aria-label={t.copyText} aria-busy={cardBusy==="copy"} disabled={cardBusy!==null} onClick={copyShare}
                className="btn-ink min-h-12 flex-1 basis-48 rounded-[3px] border px-6 font-bold sm:flex-none sm:basis-auto" style={{borderColor:"var(--text)",color:"var(--text)"}}>{cardBusy==="copy"?t.copying:t.copyText}</button>
            </div>
            {shareNotice && <p role="status" className="mt-3 text-sm leading-relaxed" style={{color:"var(--dim)"}}>{shareNotice}</p>}
            {copyFallback && (
              <textarea aria-label={t.copyFallback} readOnly value={copyFallback} rows={4}
                onFocus={e=>e.target.select()}
                className="mt-2 w-full rounded-[3px] border px-4 py-3 text-base outline-none" style={inputStyle} />
            )}
            </>)}

            <div className={`compare-grid mt-10 grid grid-cols-1 gap-4 ${likelyPosts.length>0?"sm:grid-cols-2":""}`}>
              <div className="compare-card border-t-2 pt-2" style={{borderColor:"var(--accent)"}}>
                <p className="text-xs font-bold uppercase tracking-[0.12em]" style={{color:"var(--dim)"}}>{t.confirmedTotal}</p>
                <p className="num mt-1 text-[2rem] font-bold leading-none tracking-tight">{fmt(chosenProfile.views)} <span className="text-base font-semibold" style={{color:"var(--dim)"}}>{t.views}</span></p>
                <p className="num text-sm" style={{color:"var(--dim)"}}>{fmt(chosenProfile.count)} {chosenProfile.count===1?t.postOne:t.posts}</p>
              </div>
              {likelyPosts.length>0 && (
              <div className="compare-card compare-likely border-t-2 pt-2" style={{borderColor:"var(--warn)"}}>
                <p className="text-xs font-bold uppercase tracking-[0.12em]" style={{color:"var(--dim)"}}>{t.includingLikely}</p>
                <p className="num mt-1 text-[2rem] font-bold leading-none tracking-tight">{fmt(includingLikelyProfile.views)} <span className="text-base font-semibold" style={{color:"var(--dim)"}}>{t.views}</span></p>
                <p className="num text-sm" style={{color:"var(--dim)"}}>{fmt(includingLikelyProfile.count)} {t.posts} · {fmt(likelyPosts.length)} {t.likely}</p>
              </div>
              )}
            </div>

            {likelyPosts.length>0 && (
              <>
                <h3 className="serif mt-12 text-[1.625rem] font-bold tracking-tight">{t.likely} <span className="num text-base font-normal" style={{color:"var(--dim)"}}>({fmt(likelyPosts.length)})</span></h3>
                <p className="num mt-1 max-w-[38rem] text-sm leading-relaxed" style={{color:"var(--dim)"}}>
                  {t.likelyExplain} {fill(t.likelyWaitingCount,{n:fmt(likelyPosts.filter(x=>!decisionMap.get(statusIdOf(x.url))).length)})} · {fill(t.likelyIncludedCount,{n:fmt(likelyPosts.filter(x=>decisionMap.get(statusIdOf(x.url))).length)})}
                </p>
                <ul className="mt-2">{likelyPosts.slice(0,likelyLimit).map(p=>(
                  <li key={p.url} className="border-t py-4" style={{borderColor:"var(--border)"}}>
                    <span className="mr-2 text-[0.6875rem] font-bold uppercase tracking-[0.08em]" style={{color:"var(--warn)"}}>{t.likely}{p.signal?` · ${signalText(p.signal,lang)}`:""}</span>
                    {decisionMap.get(statusIdOf(p.url)) && <span className="mr-2 text-xs font-semibold" style={{color:"var(--accent)"}}>{t.included}</span>}
                    <a href={p.url} target="_blank" rel="noreferrer" className="block py-3 font-semibold leading-snug underline underline-offset-2 [overflow-wrap:anywhere]">{p.title}</a>
                    <p className="num mt-1 text-sm" style={{color:"var(--dim)"}}>{fmtDate(p.date,lang)} · {fmt(p.views)} {t.views} · {fmt(p.likes)} {t.likes} · {fmt(p.replies)} {t.comments}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button type="button" aria-label={`${t.include} ${p.title}`} aria-pressed={!!decisionMap.get(statusIdOf(p.url))}
                        onClick={()=>decidePost(profile.username,p.url,true)}
                        className="btn-ink min-h-11 flex-1 rounded-[3px] px-5 text-sm font-bold sm:flex-none" style={{background:"var(--accent)",color:"var(--on-accent)"}}>{t.include}</button>
                      <button type="button" aria-label={`${t.exclude} ${p.title}`} aria-pressed={!decisionMap.get(statusIdOf(p.url))}
                        onClick={()=>decidePost(profile.username,p.url,false)}
                        className="btn-ink min-h-11 flex-1 rounded-[3px] border px-5 text-sm font-bold sm:flex-none" style={{borderColor:"var(--border)",color:"var(--dim)"}}>{t.exclude}</button>
                    </div>
                  </li>))}
                </ul>
                {likelyPosts.length>likelyLimit && (
                  <button type="button" aria-label={t.showMore} onClick={()=>setLikelyLimit(n=>n+100)}
                    className="btn-ink mt-4 min-h-12 w-full rounded-[3px] border font-bold sm:w-auto sm:px-8"
                    style={{borderColor:"var(--text)",color:"var(--text)"}}>{t.showMore} ({likelyPosts.length-likelyLimit})</button>
                )}
              </>
            )}

            {chosenProfile.count>0 && (<>
            <h3 className="serif mt-12 text-[1.625rem] font-bold tracking-tight">{t.allPosts} <span className="num text-base font-normal" style={{color:"var(--dim)"}}>({fmt(chosenProfile.count)} · {rangeLabel(chosenProfile,lang)})</span></h3>
            {(()=>{ const filtered=filteredPosts; const shown=filteredPosts.slice(0,listLimit); return (<>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <label className="sr-only" htmlFor="post-search">{t.postSearch}</label>
              <input id="post-search" aria-label={t.postSearch} autoComplete="off" value={postFilter} onChange={e=>{setPostFilter(e.target.value);setListLimit(50);}}
                placeholder={t.postSearchPh} className="min-h-12 min-w-0 flex-1 rounded-[3px] border px-4 text-base outline-none" style={inputStyle} />
              <label className="sr-only" htmlFor="post-sort">{t.postSort}</label>
              <select id="post-sort" aria-label={t.postSort} value={postSort} onChange={e=>setPostSort(e.target.value as typeof postSort)}
                className="min-h-12 rounded-[3px] border px-3 text-base outline-none" style={inputStyle}>
                <option value="date">{t.newest}</option>
                <option value="views">{t.mostViews}</option>
                <option value="likes">{t.mostLikes}</option>
                <option value="comments">{t.mostComments}</option>
              </select>
            </div>
            <p className="num mt-2 text-sm" style={{color:"var(--dim)"}}>{fill(t.showing,{shown:shown.length,total:filtered.length})}</p>
            {filtered.length===0 && (
              <p className="mt-3 leading-relaxed" style={{color:"var(--dim)"}}>{t.noPostMatch}{" "}
                <button type="button" aria-label={t.clearPostSearch} onClick={()=>setPostFilter("")}
                  className="font-bold underline underline-offset-4" style={{color:"var(--accent)"}}>{t.clearPostSearch}</button>
              </p>
            )}
            <ul className="mt-2">
              {shown.map(p=>(
                <li key={p.url} className="border-t py-2.5" style={{borderColor:"var(--border)"}}>
                  {p.kind==="reply" && <span className="mr-2 text-[0.6875rem] font-bold uppercase tracking-[0.08em]" style={{color:"var(--accent)"}}>{t.replyPost}</span>}
                  <a href={p.url} target="_blank" rel="noreferrer" className="block py-3 text-[1.0625rem] font-semibold leading-snug underline decoration-transparent underline-offset-4 hover:decoration-current [overflow-wrap:anywhere]">{p.title}</a>
                  <p className="num mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm" style={{color:"var(--dim)"}}>
                    <span>{fmtDate(p.date,lang)}</span>
                    <span><b style={{color:"var(--text)"}}>{fmt(p.views)}</b> {t.views}</span>
                    <span><b style={{color:"var(--text)"}}>{fmt(p.likes)}</b> {t.likes}</span>
                    <span><b style={{color:"var(--text)"}}>{fmt(p.replies)}</b> {t.comments}</span>
                    <span>{fmt(p.reposts)} {t.reposts}</span>
                    {p.signal && <span>{t.signalLabel}: {signalText(p.signal,lang)}</span>}
                  </p>
                </li>
              ))}
            </ul>
            {filtered.length>listLimit && (
              <button type="button" aria-label={t.showMore} onClick={()=>setListLimit(n=>n+100)}
                className="btn-ink mt-4 min-h-12 w-full rounded-[3px] border font-bold sm:w-auto sm:px-8"
                style={{borderColor:"var(--text)",color:"var(--text)"}}>
                {t.showMore} ({filtered.length-listLimit})
              </button>
            )}
              </>); })()}
            </>)}
          </section>
        )}

        {!profile && (
          <section className="board-panel mt-14 border-t-2 pt-7" id="leaderboard" style={{borderColor:"var(--text)"}}>
            <h2 className="serif text-[2rem] font-bold tracking-tight">{t.leaderboard}</h2>
            <label className="sr-only" htmlFor="board-search">{t.boardSearch}</label>
            <input id="board-search" aria-label={t.boardSearch} value={boardFilter} onChange={e=>{setBoardFilter(e.target.value);setBoardLimit(50);}}
              placeholder={t.boardSearchPh} autoComplete="off" autoCapitalize="none"
              className="mt-5 min-h-12 w-full rounded-[3px] border px-4 text-base outline-none" style={inputStyle} />
            <p className="board-controls mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm" role="group" aria-label={t.sortBy}>
              <span style={{color:"var(--dim)"}}>{t.sortBy}:</span>
              {tabs.map(x=>(
                <button key={x.k} type="button" aria-pressed={tab===x.k} aria-label={x.label} onClick={()=>{setTab(x.k);setBoardLimit(50);}}
                  className="sort-tab min-w-11 px-3 font-semibold">{x.label}</button>
              ))}
            </p>
            
            <p className="board-summary num mt-2 text-sm" style={{color:"var(--dim)"}}>{cachedProfiles.isPending ? t.loadingData
              : cachedProfiles.isError && !cachedProfiles.data ? t.dataError
              : <>{fill(t.boardSummary,{accounts:totals.accounts,partial:totals.partial,label:tabs.find(x=>x.k===tab)?.label??""})} · {fill(t.boardTotals,{posts:fmt(totals.posts),views:fmt(totals.views),scanned:fmt(totals.scanned)})}. {fill(t.sortedBy,{label:tabs.find(x=>x.k===tab)?.label??""})}</>}</p>
            {cachedProfiles.isPending && (
              <div aria-hidden="true" className="mt-4 border-b-2" style={{borderColor:"var(--text)"}}>
                {[0,1,2].map(i=>(
                  <div key={i} className="border-t py-6" style={{borderColor:"var(--border)"}}>
                    <span className="block h-6 w-44 animate-pulse rounded-[2px]" style={{background:"var(--surface2)"}} />
                    <span className="mt-3 block h-4 w-64 max-w-full animate-pulse rounded-[2px]" style={{background:"var(--surface2)"}} />
                  </div>
                ))}
              </div>
            )}
            {!cachedProfiles.isPending && filteredBoard.length===0 && (
              <div role="status" className="mt-4">
                <p className="leading-relaxed" style={{color:"var(--dim)"}}>{t.boardEmpty}</p>
                <p className="mt-2 flex flex-wrap gap-x-4">
                  <button type="button" aria-label={t.clearFilter} onClick={()=>setBoardFilter("")}
                    className="font-bold underline underline-offset-4" style={{color:"var(--accent)"}}>{t.clearFilter}</button>
                </p>
              </div>
            )}
            <ol className="board-list mt-4 border-b-2" style={{borderColor:"var(--text)"}} aria-busy={cachedProfiles.isPending} hidden={cachedProfiles.isPending}>
              {filteredBoard.slice(0,boardLimit).map((p)=>{
                const i=boardRanks.get(p.username.toLowerCase())??0;
                const cov = covMap.get(p.username.toLowerCase());
                const complete = isDisplayComplete(cov);
                return (
                <li key={p.username} className="border-t" style={{borderColor:"var(--border)"}}>
                  <button type="button" aria-label={`#${i+1} @${p.username}, ${fmt(p.count)} ${p.count===1?t.postOne:t.posts}, ${fmt(p.views)} ${t.views}, ${fmt(p.likes)} ${t.likes}, ${fmt(p.replies)} ${t.comments}, ${rangeLabel(p,lang)}, ${complete?t.lifetimeBadge:t.partialBadge}`} onClick={()=>{
                      const c=(cachedProfiles.data?.profiles??[]).find(x=>x.username.toLowerCase()===p.username.toLowerCase() && x.found>0);
                      if(c) openCached(c);
                      else { setNotice(t.dataError); }
                    }}
                    aria-busy={pendingOpen?.toLowerCase()===p.username.toLowerCase()}
                    className="board-row w-full px-1 py-6 text-left sm:px-2 sm:py-7" style={pendingOpen?.toLowerCase()===p.username.toLowerCase()?{opacity:0.55}:undefined}>
                    <span className="flex items-start gap-3">
                      <span className={`rank-medal serif num shrink-0 font-bold ${i<3?"rank-top":""}`}>{i+1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="board-name serif break-all text-[1.375rem] font-bold tracking-tight">@{p.username}</span>
                          <Badge complete={complete} lang={lang} />
                          {pendingOpen?.toLowerCase()===p.username.toLowerCase() && <span className="text-sm font-semibold" style={{color:"var(--accent)"}}>{t.loadingProfile}</span>}
                        </span>
                        <span className="board-counted num mt-0.5 block text-sm" style={{color:"var(--dim)"}}>
                          {fmt(p.count)} {p.count===1?t.countedRangeOne:t.countedRange} · <span className="whitespace-nowrap">{rangeLabel(p,lang)}</span>
                        </span>
                        <span className="board-detail num mt-1 block text-[0.8125rem] leading-relaxed" style={{color:"var(--dim)"}}>
                          {cov
                            ? <>{fmt(cov.scanned)} {t.scanned}{cov.scannedFrom && <> · {t.scannedBackTo} {fmtDate(cov.scannedFrom,lang)}</>}
                                {cov.scannedTo && <> · {t.newestSeenShort} {fmtDate(cov.scannedTo,lang)}</>}
                                {cov.fetchedAt && <> · {t.lastUpdated} {new Date(cov.fetchedAt).toLocaleString(lang==="zh"?"zh-CN":"en-US",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}</>}</>
                            : ""}
                          {cov?.message && (cov.message.includes("has not served") || cov.message.includes("replies check failed")) && (
                            <span className="mt-0.5 block font-semibold" style={{color:"var(--warn)"}}>
                              {cov.message.includes("replies check failed")?t.repliesCheckFailed:t.waitingTop}
                            </span>
                          )}
                        </span>
                        <span className="board-secondary num mt-2 flex flex-wrap gap-x-4 gap-y-0.5 text-sm" style={{color:"var(--dim)"}}>
                          {tab!=="views" && <span><b style={{color:"var(--text)"}}>{fmt(p.views)}</b> {t.views}</span>}
                          {tab!=="likes" && <span><b style={{color:"var(--text)"}}>{fmt(p.likes)}</b> {t.likes}</span>}
                          {tab!=="comments" && <span><b style={{color:"var(--text)"}}>{fmt(p.replies)}</b> {t.comments}</span>}
                          {tab!=="avg" && <span><b style={{color:"var(--text)"}}>{fmtAvgExact(p)}</b> {t.avg}</span>}
                        </span>
                      </span>
                      <span className="board-metric num shrink-0 text-right">
                        <span className={`serif block break-all font-bold leading-none tracking-tight ${tab==="avg"?"text-[1.125rem] sm:text-[1.5rem]":"text-[1.375rem] sm:text-[1.875rem]"}`}>{tab==="avg"?fmtAvgExact(p,4):fmt(tab==="views"?p.views:tab==="posts"?p.count:tab==="likes"?p.likes:p.replies)}</span>
                        <span className="mt-1.5 block whitespace-nowrap text-[0.6875rem] font-bold uppercase tracking-[0.12em]" style={{color:"var(--dim)"}}>{tab==="avg"?t.avgShort:tabs.find(x=>x.k===tab)?.label}</span>
                      </span>
                    </span>
                  </button>
                </li>
                );
              })}
            </ol>
            {filteredBoard.length>boardLimit && (
              <button type="button" aria-label={t.showMoreAccounts} onClick={()=>setBoardLimit(n=>n+100)}
                className="btn-ink mt-4 min-h-12 w-full rounded-[3px] border font-bold sm:w-auto sm:px-8"
                style={{borderColor:"var(--text)",color:"var(--text)"}}>{t.showMoreAccounts}</button>
            )}
          </section>
        )}

        <section className="add-panel mt-14 border-t-2 pt-7" id="add-post" style={{borderColor:"var(--text)"}}>
          <h2 className="serif text-[2rem] font-bold tracking-tight">{t.pasteTitle}</h2>
          <p className="mt-2 max-w-[38rem] leading-relaxed" style={{color:"var(--dim)"}}>{t.pasteBody}</p>
          <form className="mt-4" onSubmit={e=>{e.preventDefault();
            if(!pasteLinks.trim()){ setPasteNotice(t.pasteInvalid); return; }
            setPasteNotice(""); pasteMut.mutate(pasteLinks);}}>
            <label className="sr-only" htmlFor="paste-links">{t.pasteLabel}</label>
            <textarea id="paste-links" aria-label={t.pasteLabel} {...FIELDS.addPostLinks.links} value={pasteLinks}
              onChange={e=>setPasteLinks(e.target.value)}
              onKeyDown={e=>{ if(e.key==="Enter" && (e.ctrlKey||e.metaKey)){
                e.preventDefault();
                if(!pasteLinks.trim()){ setPasteNotice(t.pasteInvalid); return; }
                setPasteNotice(""); pasteMut.mutate(pasteLinks); } }}
              placeholder={t.pastePh} rows={4} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              className="w-full rounded-[3px] border px-4 py-3 text-base outline-none" style={inputStyle} />
            <button type="submit" aria-label={t.pasteButton} aria-busy={pasteMut.isPending} disabled={pasteMut.isPending}
              className="btn-ink mt-3 min-h-12 w-full rounded-[3px] px-7 font-bold disabled:opacity-50 sm:w-auto"
              style={{background:"var(--brass)",color:"#ffffff"}}>{pasteMut.isPending?t.pasteAdding:t.pasteButton}</button>
          </form>
          {pasteNotice && <p role="status" className="mt-3 max-w-[38rem] text-sm leading-relaxed" style={{color:"var(--dim)"}}>{pasteNotice}</p>}

          <h2 className="serif mt-12 text-[2rem] font-bold tracking-tight">{t.trackTitle}</h2>
          <p className="mt-2 max-w-[38rem] leading-relaxed" style={{color:"var(--dim)"}}>{t.trackBody}</p>
          <form className="mt-4 flex flex-wrap gap-2" onSubmit={e=>{e.preventDefault();
            const name=parseUsernameInput(trackInput);
            if(!/^[A-Za-z0-9_]{1,15}$/.test(name)){ setTrackNotice(t.searchInvalid); return; }
            setTrackNotice(""); trackMut.mutate(name);}}>
            <label className="sr-only" htmlFor="track-handle">{`${t.trackTitle} ${t.trackLabel}`}</label>
            <input id="track-handle" aria-label={`${t.trackTitle} ${t.trackLabel}`} value={trackInput}
              onChange={e=>setTrackInput(e.target.value)} placeholder={t.placeholder}
              autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              className="min-h-12 min-w-0 flex-1 basis-48 rounded-[3px] border px-4 text-base outline-none" style={inputStyle} />
            <button type="submit" aria-label={t.trackButton} aria-busy={trackMut.isPending} disabled={trackMut.isPending}
              className="btn-ink min-h-12 shrink-0 rounded-[3px] px-7 font-bold disabled:opacity-50"
              style={{background:"var(--text)",color:"var(--bg)"}}>{trackMut.isPending?t.trackSaving:t.trackButton}</button>
          </form>
          {trackNotice && <p role="status" className="mt-3 text-sm leading-relaxed" style={{color:"var(--dim)"}}>{trackNotice}</p>}
          {addPostState.data && (
            <p className="num mt-2 text-sm" style={{color:"var(--dim)"}}>
              {addPostState.data.trackingCount===1 ? t.trackCountOne
                : fill(t.trackCount,{n:fmt(addPostState.data.trackingCount)})}
            </p>
          )}

          <h2 className="serif mt-12 text-[2rem] font-bold tracking-tight">{t.handTitle}</h2>
          <p className="mt-2 max-w-[38rem] leading-relaxed" style={{color:"var(--dim)"}}>{t.handBody}</p>
          <form className="mt-4 flex flex-wrap gap-2" onSubmit={e=>{e.preventDefault();
            if(!handUrl.trim()){ setHandNotice(t.pasteInvalid); return; }
            setHandNotice(""); handMut.mutate(handUrl.trim());}}>
            <label className="sr-only" htmlFor="hand-post-link">{t.handLabel}</label>
            <input id="hand-post-link" aria-label={t.handLabel} {...FIELDS.addCommunityPost.url} value={handUrl}
              onChange={e=>setHandUrl(e.target.value)} placeholder={t.pastePh}
              autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              className="min-h-12 min-w-0 flex-1 basis-56 rounded-[3px] border px-4 text-base outline-none" style={inputStyle} />
            <button type="submit" aria-label={t.handButton} aria-busy={handMut.isPending} disabled={handMut.isPending}
              className="btn-ink min-h-12 shrink-0 rounded-[3px] border px-7 font-bold disabled:opacity-50"
              style={{borderColor:"var(--text)",color:"var(--text)"}}>{handMut.isPending?t.handAdding:t.handButton}</button>
          </form>
          {handNotice && <p role="status" className="mt-3 max-w-[38rem] text-sm leading-relaxed" style={{color:"var(--dim)"}}>{handNotice}</p>}
          {addPostState.data && addPostState.data.communityPosts.length>0 && (
            <>
              <h3 className="serif mt-8 text-[1.375rem] font-bold tracking-tight">{t.handListTitle} <span className="num text-base font-normal" style={{color:"var(--dim)"}}>({fmt(addPostState.data.communityPosts.length)})</span></h3>
              <ul className="mt-2 max-w-[38rem]">
                {addPostState.data.communityPosts.map(post=>(
                  <li key={post.url} className="border-t py-3" style={{borderColor:"var(--border)"}}>
                    <a href={post.url} target="_blank" rel="noreferrer" className="block py-2 font-semibold leading-snug underline underline-offset-2 [overflow-wrap:anywhere]">{post.title}</a>
                    <p className="num mt-1 text-sm" style={{color:"var(--dim)"}}>
                      @{post.username} · {fmtDate(post.date,lang)} · {fmt(post.views)} {t.views} · {fmt(post.likes)} {t.likes} · {fmt(post.replies)} {t.comments} · {fmt(post.reposts)} {t.reposts}
                    </p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="method-panel mt-12 border-t pt-8" id="methodology" style={{borderColor:"var(--border)"}}>
          <h2 className="serif text-[1.75rem] font-bold tracking-tight">{t.methodology}</h2>
          <div style={{gridColumn:"1 / -1"}}>
            <h3 className="serif mt-2 text-[1.25rem] font-bold tracking-tight">{t.plainTitle}</h3>
            <p className="mt-2 max-w-[38rem] text-[1.0625rem] font-semibold leading-[1.65]">{t.plainLead}</p>
            <dl className="method-ledger mt-5 max-w-[38rem] border-b" style={{borderColor:"var(--border)"}}>
              {t.plainRows.map(([term,def])=>(
                <div key={term} className="grid grid-cols-[7.5rem_1fr] gap-x-4 border-t py-3.5 sm:grid-cols-[11rem_1fr]" style={{borderColor:"var(--border)"}}>
                  <dt className="text-sm font-bold">{term}</dt>
                  <dd className="text-sm leading-relaxed" style={{color:"var(--dim)"}}>{def}</dd>
                </div>
              ))}
            </dl>
          </div>
          <p className="method-lead mt-3 max-w-[38rem] border-l-2 pl-4 text-[1.0625rem] font-semibold leading-[1.65]" style={{borderColor:"var(--accent)"}}>{t.methodLead}</p>
          <dl className="method-ledger mt-6 max-w-[38rem] border-b" style={{borderColor:"var(--border)"}}>
            {t.methodLedger.map(([term,def])=>(
              <div key={term} className="grid grid-cols-[7.5rem_1fr] gap-x-4 border-t py-3.5 sm:grid-cols-[11rem_1fr]" style={{borderColor:"var(--border)"}}>
                <dt className="text-sm font-bold">{term}</dt>
                <dd className="text-sm leading-relaxed" style={{color:"var(--dim)"}}>{def}</dd>
              </div>
            ))}
          </dl>
          {[
            {title:t.methodScanTitle,body:t.methodBody[0]},
            {title:t.methodCountsTitle,body:t.methodBody[1]},
          ].map((sec,i)=>(
            <div key={sec.title} className="method-block mt-8 max-w-[38rem]">
              <h3 className="serif text-[1.25rem] font-bold tracking-tight">{sec.title}</h3>
              <p className={`mt-2 leading-[1.75] ${i===0&&lang==="en"?"dropcap":""}`} style={{color:"var(--dim)"}}>{sec.body}</p>
            </div>
          ))}
          <div className="method-block mt-8 max-w-[38rem]">
            <h3 className="serif text-[1.25rem] font-bold tracking-tight">{t.methodPartialTitle}</h3>
            <details className="method-details mt-2">
              <summary className="cursor-pointer py-2 font-semibold underline underline-offset-4" style={{color:"var(--accent)"}}>{t.methodDetailSummary}</summary>
              <p className="mt-2 leading-[1.75]" style={{color:"var(--dim)"}}>{t.methodBody[2]}</p>
            </details>
          </div>
          {[
            {title:t.methodLagTitle,body:t.methodBody[3]},
            {title:t.methodDatesTitle,body:t.methodBody[4]},
          ].map(sec=>(
            <div key={sec.title} className="method-block mt-8 max-w-[38rem]">
              <h3 className="serif text-[1.25rem] font-bold tracking-tight">{sec.title}</h3>
              <p className="mt-2 leading-[1.75]" style={{color:"var(--dim)"}}>{sec.body}</p>
            </div>
          ))}
          <h3 className="serif mt-10 border-t pt-6 text-[1.25rem] font-bold tracking-tight" style={{borderColor:"var(--border)"}}>{t.sourcesTitle}</h3>
          <p className="mt-2 max-w-[38rem] leading-[1.7]" style={{color:"var(--dim)"}}>{t.sourcesBody}</p>
          <h3 className="serif mt-10 border-t pt-6 text-[1.25rem] font-bold tracking-tight" style={{borderColor:"var(--border)"}}>{t.signalsTitle}</h3>
          <details className="method-details mt-2 max-w-[38rem]">
            <summary className="cursor-pointer py-2 font-semibold underline underline-offset-4" style={{color:"var(--accent)"}}>{t.signalsDetailSummary}</summary>
            <p className="mt-2 leading-[1.7]" style={{color:"var(--dim)"}}>{t.signalsBody}</p>
          </details>
        </section>

        <footer className="masthead-top mt-14 pb-4 pt-7 text-sm leading-relaxed" style={{color:"var(--dim)"}}>
          <p>{t.footer}</p>
          <nav className="mt-3 flex flex-wrap gap-x-5" aria-label={t.sections}>
            <a href="#leaderboard" className="inline-block py-3 font-semibold underline underline-offset-2" style={{color:"var(--accent)"}}>{t.navBoard}</a>
            <a href="#add-post" className="inline-block py-3 font-semibold underline underline-offset-2" style={{color:"var(--accent)"}}>{t.navAdd}</a>
            <a href="#methodology" className="inline-block py-3 font-semibold underline underline-offset-2" style={{color:"var(--accent)"}}>{t.navHow}</a>
            <button type="button" aria-label={t.backToTop}
              onClick={()=>{ invalidatePendingNavigation(); window.scrollTo({top:0,behavior:scrollBehavior()});
                const seq=navSeqRef.current; setTimeout(()=>{if(seq===navSeqRef.current)document.getElementById("username-search")?.focus();},350); }}
              className="font-semibold underline underline-offset-2" style={{color:"var(--accent)"}}>{t.backToTop}</button>
          </nav>
          <p className="mt-2"><a href="https://tapeout.net" target="_blank" rel="noreferrer"
            className="inline-block py-3 font-semibold underline underline-offset-2" style={{color:"var(--accent)"}}>{t.officialSite} ↗</a></p>
        </footer>
      </main>
    </div>
  );
}
