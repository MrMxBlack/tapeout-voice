import { useDeferredValue, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
const FIELDS = actionFields<typeof Actions>();

// Verified dataset: public X post pages read Dec 24, 2026 (Asia/Dhaka).
// Columns: username, date, title, url, views, likes, replies, reposts, bookmarks
type Post = { username: string; date: string; title: string; url: string; views: number; likes: number; replies: number; reposts: number; bookmarks: number; tier?: "confirmed"|"likely"; signal?: string; kind?: "post"|"reply" };
const RAW: [string,string,string,string,number,number,number,number,number][] = [
["MrKqyre","2026-12-15","$BEM: The Economy Behind TapeOut","https://x.com/MrKqyre/status/2132707899369795603",108,4,0,0,0],
["MrKqyre","2026-12-14","How does a circuit remember a signal?","https://x.com/MrKqyre/status/2132514884520939528",110,9,0,0,0],
["MrKqyre","2026-12-14","Some dreams are built where no one is watching","https://x.com/MrKqyre/status/2132434846123528630",445,8,3,1,0],
["MrKqyre","2026-12-14","A website inside a chat. TapeTape is now on Android","https://x.com/MrKqyre/status/2132336259498750178",91,5,2,0,0],
["MrKqyre","2026-12-13","One extra coin. And the whole payment reverts","https://x.com/MrKqyre/status/2132155046070796404",108,5,2,0,0],
["MrKqyre","2026-12-13","Sixty five, or forty? One number was lying","https://x.com/MrKqyre/status/2132112493342568777",181,54,50,0,0],
["MrKqyre","2026-12-13","Fifty gates. Twelve senses. One brain you can read","https://x.com/MrKqyre/status/2132069938399518721",108,14,1,0,0],
["MrKqyre","2026-12-13","A social app, run by a chip","https://x.com/MrKqyre/status/2132030785083576679",188,51,54,0,0],
["MrKqyre","2026-12-13","The agent only asks. The account decides","https://x.com/MrKqyre/status/2132006368555196464",166,51,52,0,1],
["MrKqyre","2026-12-13","Good morning, TapeOut. Grow one gate today","https://x.com/MrKqyre/status/2131964420297560565",133,10,3,0,0],
["MrKqyre","2026-12-12","Good night, TapeOut. The gates keep glowing","https://x.com/MrKqyre/status/2131808708145619396",126,12,4,0,0],
["MrKqyre","2026-12-12","Every beat runs a real circuit. That is the pet","https://x.com/MrKqyre/status/2131781754264682784",144,25,29,0,0],
["MrKqyre","2026-12-12","If you never come back, who makes the decision?","https://x.com/MrKqyre/status/2131718149980749961",214,59,61,1,0],
["MrKqyre","2026-12-12","Code goes in. A chip comes out","https://x.com/MrKqyre/status/2131670315705270576",184,47,58,1,0],
["MrKqyre","2026-12-12","The audience does not just watch","https://x.com/MrKqyre/status/2131607752245912021",176,58,58,1,0],
["MrKqyre","2026-12-12","A new day, a new gate","https://x.com/MrKqyre/status/2131594467496820914",124,12,6,0,0],
["MrKqyre","2026-12-12","A school where the chain grades your chip","https://x.com/MrKqyre/status/2131468129171865635",150,38,40,0,0],
["MrKqyre","2026-12-11","Ride the gate light","https://x.com/MrKqyre/status/2131424521580372420",76,7,0,1,1],
["MrKqyre","2026-12-11","If the trading page is not on a server, where does it live?","https://x.com/MrKqyre/status/2131386991057228006",216,68,80,2,1],
["MrKqyre","2026-12-11","Change one byte. The draw breaks","https://x.com/MrKqyre/status/2131360853228134752",88,15,10,1,1],
["TapeOutWorld","2026-12-23","A competition has a defined timeline","https://x.com/TapeOutWorld/status/2135741728909095026",748,29,4,1,1],
["TapeOutWorld","2026-12-22","Behind every application submitted to X Layer TapeOut Accelerate","https://x.com/TapeOutWorld/status/2135259491306442773",4191,99,27,19,2],
["TapeOutWorld","2026-12-18","Some application operations involve several actions","https://x.com/TapeOutWorld/status/2133848255993966917",1539,37,9,3,0],
["TapeOutWorld","2026-12-17","X Layer TapeOut hackathon","https://x.com/TapeOutWorld/status/2133532469047578872",1952,46,5,10,1],
["TapeOutWorld","2026-12-17","Permissionless innovation allows builders to explore","https://x.com/TapeOutWorld/status/2133529442588991491",1363,16,5,2,0],
["TapeOutWorld","2026-12-17","A good product demo does more than introduce features","https://x.com/TapeOutWorld/status/2133444042277241166",1549,28,8,5,0],
["TapeOutWorld","2026-12-16","Account abstraction introduces greater flexibility","https://x.com/TapeOutWorld/status/2133189278557716731",1363,17,3,2,1],
["TapeOutWorld","2026-12-15","Digital ownership does not automatically define reproduction","https://x.com/TapeOutWorld/status/2132811505783750938",1304,17,3,3,0],
["Blonskr","2026-12-23","Congratulations to all TapeOut community teams","https://x.com/Blonskr/status/2135769957153771593",2894,81,24,21,3],
["Blonskr","2026-12-23","SIMAN Labs TapeOut builder training camp","https://x.com/Blonskr/status/2135673064939716798",1911,43,5,3,0],
["Blonskr","2026-12-23","TapeCode: everyone is a creator","https://x.com/Blonskr/status/2135625799298593083",2383,59,9,9,1],
["Blonskr","2026-12-23","Brother Mars has contributed the most to TapeOut","https://x.com/Blonskr/status/2135597870405611970",3893,90,31,10,0],
["Blonskr","2026-12-23","Without X Layer competition prize money","https://x.com/Blonskr/status/2135458649372074172",3293,81,11,12,0],
["Blonskr","2026-12-22","Tribute to everyone who works hard for TapeOut","https://x.com/Blonskr/status/2135275249528864808",3088,65,5,5,0],
["Blonskr","2026-12-22","Thanks to everyone who quietly adds bricks to TapeOut","https://x.com/Blonskr/status/2135272665242026296",3897,91,15,10,0],
["Blonskr","2026-12-22","A beautiful day begins with Brother Kun's TapeOut daily","https://x.com/Blonskr/status/2135237803135193337",3131,53,9,2,0],
["bitcoin2themars","2026-12-23","Don't be a bystander! Join us! Let's #TapeOut!","https://x.com/bitcoin2themars/status/2135758342744367248",574,14,4,1,0],
["bitcoin2themars","2026-12-23","The spirit of TapeOut is simple","https://x.com/bitcoin2themars/status/2135757602856542495",676,26,6,3,0],
["bitcoin2themars","2026-12-23","When hype fades, who still builds?","https://x.com/bitcoin2themars/status/2135756788180136011",552,22,3,1,0],
["bitcoin2themars","2026-12-23","Congrats winners! Let's #TapeOut!","https://x.com/bitcoin2themars/status/2135750038701957162",646,40,10,4,0],
["bitcoin2themars","2026-12-23","Don't be a bystander! Join us! #TapeOut $BEM","https://x.com/bitcoin2themars/status/2135729029626085705",1020,55,16,6,0],
["bitcoin2themars","2026-12-23","Anyone can propose and build TAPs on GitHub","https://x.com/bitcoin2themars/status/2135716559888990700",540,20,4,1,0],
["bitcoin2themars","2026-12-23","There are no heroes who save the world","https://x.com/bitcoin2themars/status/2135710759447613572",496,16,5,3,0],
];
const POSTS: Post[] = RAW.map(([username,date,title,url,views,likes,replies,reposts,bookmarks]) => ({username,date,title,url,views,likes,replies,reposts,bookmarks}));

type Profile = { username:string; posts:Post[]; count:number; views:number; likes:number; replies:number; reposts:number; bookmarks:number; avg:number; engagement:number; best:Post; from:string; to:string; rankViews:number };
function avgOf(views:number,count:number){ if(!count) return 0; const a=views/count; return a<1000?Math.round(a*10)/10:Math.round(a); }
function buildProfiles(): Profile[] {
  const map = new Map<string, Post[]>();
  for (const p of POSTS) { const a = map.get(p.username) ?? []; a.push(p); map.set(p.username, a); }
  const list: Profile[] = [...map.entries()].map(([username, posts]) => {
    const sorted = [...posts].sort((a,b)=>b.date.localeCompare(a.date));
    const sum = (k: keyof Post) => posts.reduce((s,p)=>s+(p[k] as number),0);
    const views = sum("views"), likes = sum("likes"), replies = sum("replies"), reposts = sum("reposts");
    const dates = posts.map(p=>p.date).sort();
    const best = [...posts].sort((a,b)=>b.views-a.views||newerFirst(a,b))[0] ?? posts[0]!;
    return { username, posts: sorted, count: posts.length, views, likes, replies, reposts, bookmarks: sum("bookmarks"),
      avg: avgOf(views,posts.length), engagement: likes+replies+reposts, best,
      from: dates[0] ?? "", to: dates[dates.length-1] ?? "", rankViews: 0 };
  });
  [...list].sort((a,b)=>b.views-a.views).forEach((p,i)=>{ p.rankViews = i+1; });
  return list;
}
const PROFILES = buildProfiles();
type Coverage = { scanned:number; found?:number; scannedFrom:string|null; scannedTo:string|null; fetchedAt:string|null; source:"seed"|"scanned"; provider?:string|null; scanState?:"partial"|"complete"|"stopped";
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
  // Dates are day-granular; within one day the status id is the clock,
  // so newest-first must follow it instead of views or title order.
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
function withSeed(username:string, posts:Post[]): Post[] {
  const seed=PROFILES.find(x=>x.username.toLowerCase()===username.toLowerCase());
  if(!seed) return dedupeClient(posts);
  // Merge every hand-checked seed post, not only the ones the scan
  // has not reached: a seed post the scan found with lower numbers,
  // or only a weak signal, used to drop the profile total below the
  // hand-checked figure the moment the scan reached it (round 32).
  // Dedupe keeps the largest metrics and the confirmed tier.
  return dedupeClient([...posts, ...seed.posts]);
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
// Exact average for the leaderboard avg tab: ranking uses the exact value,
// so the printed number must be precise enough to explain the order.
function fmtAvgExact(p:Profile,digits=2){
  if(!p.count) return "0";
  const exact = p.views/p.count;
  if(digits>=4) return exact.toLocaleString("en-US",{minimumFractionDigits:0,maximumFractionDigits:digits});
  if(exact>=1000) return fmt(Math.round(exact));
  return exact.toFixed(digits).replace(/0+$/,"").replace(/\.$/,"");
}
// Signal labels come from the server in English; descriptive ones are
// translated here, keyword signals stay as the word that matched.
function signalText(signal:string, lang:Lang){
  if(lang!=="zh") return signal;
  return signal
    .replace("reply in TapeOut thread","TapeOut 帖子下的回复")
    .replace("quoted post","引用帖")
    .replace("quoted @","引用 @")
    .replace("embedded @","嵌入 @")
    .replace("reply to @","回复 @")
    .replace("submitted link","提交的链接")
    .replace("TapeOut people","TapeOut 相关人物")
    .replace("onchain circuit","链上电路")
    .replace("circuit processor","电路处理器")
    .replace("onchain CPU","链上 CPU")
    .replace("onchain computer","链上计算机")
    .replace("X Layer + circuit/processor","X Layer + 电路/处理器")
    .replace("Ryan/Martian + context","Ryan/Martian + 相关语境")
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
    sub:"Type any public X username. We scan their main posts, replies and quotes from newest to oldest, keep everything about TapeOut, and total the views, likes and comments. Totals grow as the lifetime scan pages backwards, even with this page closed.",
    searchLabel:"X username", placeholder:"@username", search:"Search",
    tracked:"TapeOut posts counted", trackedOne:"TapeOut post counted", trackedOnly:"counted posts only", views:"views", likes:"likes", comments:"comments",
    reposts:"reposts", posts:"posts", postOne:"post", avg:"avg views per post", engagement:"likes + comments + reposts", engagementShort:"engagement",
    leaderboard:"Leaderboard", bestPost:"Most viewed post", viewPost:"open on X",
    viewsPerPost:"Views, post by post", allPosts:"Counted posts", rank:"rank",
    download:"Download card (PNG)", copyText:"Copy share text", copied:"Copied. Paste it into your X post and attach the card.",
    shareCard:"Share card", shareSub:"1600 × 900 PNG with a stamped seal showing the date and scan state. It shows the same numbers as this page.",
    notTracked:"has no counted TapeOut posts yet",
    notTrackedSub:"Either the scan found none, or this account has not been scanned yet. You can ask us to track it, or paste a post link below and it will be counted straight away.",
    emptyAccountSub:"This account has not posted yet, so there is nothing to count. The newest end is rechecked in the background, and a first TapeOut post will appear here.",
    requestTracking:"Ask for tracking", requestBtn:"Save request", requested:"Request saved. Thank you.",
    addPost:"Add a post by hand", addPostSub:"Only needed if pasting the link above does not work. Enter the username and post link only: the author, date, title and metrics are verified from the post before saving. Hand-added posts are listed separately and never change the counted totals.",
    username:"Username", postUrl:"X post link", date:"Date", title:"Post title", addBtn:"Add post",
    added:"Added below as community added, not counted in the totals.",
    community:"Community added", notVerified:"link checked", communityTotals:"Community added (kept separate)",
    methodology:"How the counting works",
    methodBody:[
      "Search works for any public X username and queues that account for a full lifetime scan. The first look reads the newest posts through a free public listing source, so a first look usually answers in seconds, labelled partial with its scanned counts; when the free source is slow it can take longer or fail for the moment, and the username stays queued for the background scan either way. After that the scan keeps paging backwards from newest to oldest, alternating between main posts (quotes included) and replies so both histories arrive, until each feed reaches the account's first post. That can take hours for an account with thousands of posts, and it continues in the background every two minutes even with this page closed. Searching again after a while, the refresh button on a profile, and a scheduled background check re-read the newest posts so current posts appear. How soon a scheduled check reaches one account depends on how many accounts are queued.",
      "A post counts when it is about TapeOut: the text, hashtags, article title, code blocks, links and media links inside an article, quoted post however deeply nested, a post embedded in an article, mentions, links, their preview cards, poll choices, a live broadcast title or the client it was started from, the community it was posted in, its translation or translation provider, an external video link or thumbnail, the client it was posted from or image description mention TapeOut or something in its world, like $BEM, TapeCode, TapeHub or DeWEB. A reply in a TapeOut thread counts too, including a quoted reply in one, even if the reply itself has no keyword. Reposts of other people never count. Weak or generic signals, like NAND, Behemoth or COIN-OP on their own, are marked likely and left out of the totals until you choose to include them. When the listing page itself shows the signal in the quoted post, an image description, a link or its preview card, the post counts with the listing numbers from the first look instead of waiting on the exact post read or vanishing as the scan pages past it, and the same holds when the listing feed shows the signal while the page cannot answer, with the exact numbers filled in by a later check; quoting or replying to an ecosystem account, sharing its live broadcast or video, posting in a community it created or runs, a signal only in the community note on the post, or a signal only in the display name or profile (including its profile link, stated base and account source) of the account quoted, replied to, or behind the shared broadcast, video or community, alone still waits in likely.",
      "Until both the main posts and the replies have been scanned back to the beginning, every total is labelled partial. Partial means: this is what we have found so far, not the account's whole history. Each account shows how many posts were scanned, out of how many posts the account has in total when a source reports that count, how far back the scan has reached, and when it was last updated. Accounts within about one batch of their total are scanned first inside their class, so histories finish instead of thinning across every account at once. A routine account within about one batch of its total takes its spaced history place even when its newest end is also due a recheck, because the recheck queue runs most-overdue first across every class and would leave a finishable history waiting behind far more overdue accounts; its newest end is rechecked once the history completes. Inside the shallow-history class, accounts with a counted post scan ahead of accounts whose found posts are all likely, and a rotating first-wave place in each background run goes to routine history, a history-complete recheck, a likely-only account or an account with nothing found yet, so none of those classes waits behind the whole shallow queue and a first counted post can surface; the likely-only place goes to an account within about one batch of finishing first, and so does the nothing-found place. A second likely-only place lands later in each background run while the shallow queue stays past its slope top, after the second waiting look and the second nothing-found job, so the much larger likely-only class does not wait on one place a run. A fourth recheck lands after the third while the shallow queue stays past its slope top, for the much larger incomplete queue whose newest ends run furthest past their recheck interval, once the two history-complete rechecks have landed. A fifth recheck lands after the third nothing-found and third likely-only places while the shallow queue stays past its slope top, for the same overdue incomplete queue, because four rechecks a run still cycle the due accounts slower than their recheck interval. A third nothing-found place lands later still while the shallow queue stays past its slope top, after the fourth recheck, because that class waits longest for a history batch and a batch there can finish a small history or surface its first counted post. A third likely-only place lands after it while the shallow queue stays past its slope top, because that shallow-history class is much larger than the counted one and waits longer for a history batch. A fourth nothing-found place lands after the fifth recheck while the shallow queue stays past its slope top, because that class still waits longest for a history batch and a batch there can finish a small history or surface its first counted post. A fourth likely-only place lands after it while the shallow queue stays past its slope top, because that is the largest shallow-history class and three places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history. A fourth routine place lands after it while the shallow queue stays past its slope top, because routine history was the only class still at three places a run and its finishable tail waits behind the counted shallow rotation. A sixth recheck lands after the fourth routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because five rechecks a run still cycle the due accounts slower than their recheck interval and every history class now holds four places a run. A fifth nothing-found place lands after the sixth recheck while the shallow queue stays past its slope top, because that class still waits longest for a history batch and a batch there can finish a small history or surface its first counted post. While hundreds of waiting accounts queue for a first look, a later place in each background run goes to another waiting account once the first spaced history places have landed, ahead of the second nothing-found, likely-only and recheck places, so new creators join instead of waiting behind the whole queue. A third waiting place lands after it while hundreds still wait, ahead of the later nothing-found, likely-only and recheck places, because two first looks a run leave mentioned creators unscanned for most of a day. A fourth waiting place lands after it while hundreds still wait, ahead of the later nothing-found, likely-only and recheck places, because three first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more. A fifth waiting place lands after it while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because four first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more. A sixth waiting place lands after it while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because five first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more. A seventh waiting place lands after it while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because six first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more. An eighth waiting place lands after it while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because seven first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more; it displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A ninth waiting place lands after it while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because eight first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A tenth waiting place lands after it while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because nine first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. An eleventh waiting place lands after it while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because ten first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twelfth waiting place lands after it while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because eleven first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A thirteenth waiting place lands after it while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because twelve first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A fourteenth waiting place lands after it while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because thirteen first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A fifteenth waiting place lands after it while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because fourteen first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A sixteenth waiting place lands after it while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because fifteen first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A seventeenth waiting place lands after it while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because sixteen first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A fifth likely-only place lands after the fifth nothing-found place while the shallow queue stays past its slope top, because that is the largest shallow-history class and four places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history. A fifth routine place lands after the fifth likely-only place while the shallow queue stays past its slope top, because routine history was the only class still at four places a run and its finishable tail waits behind the counted shallow rotation. A seventh recheck lands after the fifth routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because six rechecks a run still cycle the due accounts slower than their recheck interval and every history class now holds five places a run. A sixth nothing-found place lands after the seventh recheck while the shallow queue stays past its slope top, because that class still waits longest for a history batch and a batch there can finish a small history or surface its first counted post. A sixth likely-only place lands after the sixth nothing-found place while the shallow queue stays past its slope top, because that is the largest shallow-history class and five places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history. A sixth routine place lands after the sixth likely-only place while the shallow queue stays past its slope top, because routine history was the only class still at five places a run and its finishable tail waits behind the counted shallow rotation. An eighth recheck lands after the sixth routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because seven rechecks a run still cycle the due accounts slower than their recheck interval and every history class now holds six places a run. A seventh nothing-found place lands after the eighth recheck while the shallow queue stays past its slope top, because that class still waits longest for a history batch and a batch there can finish a small history or surface its first counted post. A seventh likely-only place lands after the seventh nothing-found place while the shallow queue stays past its slope top, because that is the largest shallow-history class and six places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history. A seventh routine place lands after the seventh likely-only place while the shallow queue stays past its slope top, because routine history was the only class still at six places a run and its finishable tail waits behind the counted shallow rotation; it displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A ninth recheck lands after the seventh routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because eight rechecks a run still cycle the due accounts slower than their recheck interval and every history class now holds seven places a run; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. An eighth nothing-found place lands after the ninth recheck while the shallow queue stays past its slope top, because that class still waits longest for a history batch and a batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. An eighth likely-only place lands after the eighth nothing-found place while the shallow queue stays past its slope top, because that is the largest shallow-history class and seven places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. An eighth routine place lands after the eighth likely-only place while the shallow queue stays past its slope top, because routine history was the only class still at seven places a run and its finishable tail waits behind the counted shallow rotation; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A tenth recheck lands after the eighth routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because nine rechecks a run still cycle the due accounts slower than their recheck interval and every history class now holds eight places a run; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A ninth nothing-found place lands after the tenth recheck while the shallow queue stays past its slope top, because that class still waits longest for a history batch and a batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A ninth likely-only place lands after the ninth nothing-found place while the shallow queue stays past its slope top, because that is the largest shallow-history class and eight places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A ninth routine place lands after the ninth likely-only place while the shallow queue stays past its slope top, because routine history was the only class still at eight places a run and its finishable tail waits behind the counted shallow rotation; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. An eleventh recheck lands after the ninth routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because ten rechecks a run still cycle the due accounts slower than their recheck interval and every history class now holds nine places a run; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A tenth nothing-found place lands after the eleventh recheck while the shallow queue stays past its slope top, because that class still waits longest for a history batch and a batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A tenth likely-only place lands after the tenth nothing-found place while the shallow queue stays past its slope top, because that is the largest shallow-history class and nine places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A tenth routine place lands after the tenth likely-only place while the shallow queue stays past its slope top, because routine history was the only class still at nine places a run and its finishable tail waits behind the counted shallow rotation; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twelfth recheck lands after the tenth routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because eleven rechecks a run still cycle the due accounts slower than their recheck interval and every history class now holds ten places a run; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. An eleventh nothing-found place lands after the twelfth recheck while the shallow queue stays past its slope top, because that class still waits longest for a history batch and a batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. An eleventh likely-only place lands after the eleventh nothing-found place while the shallow queue stays past its slope top, because that is the largest shallow-history class and ten places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. An eleventh routine place lands after the eleventh likely-only place while the shallow queue stays past its slope top, because routine history was the only class still at ten places a run and its finishable tail waits behind the counted shallow rotation; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A thirteenth recheck lands after the eleventh routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because twelve rechecks a run still cycle the due accounts slower than their recheck interval and every history class now holds eleven places a run; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twelfth nothing-found place lands after the thirteenth recheck while the shallow queue stays past its slope top, because that class still waits longest for a history batch and a batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twelfth likely-only place lands after the twelfth nothing-found place while the shallow queue stays past its slope top, because that is the largest shallow-history class and eleven places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twelfth routine place lands after the twelfth likely-only place while the shallow queue stays past its slope top, because routine history was the only class still at eleven places a run and its finishable tail waits behind the counted shallow rotation; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A fourteenth recheck lands after the twelfth routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because thirteen rechecks a run still cycle the due accounts slower than their recheck interval and every history class now holds twelve places a run; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A thirteenth nothing-found place lands after the fourteenth recheck while the shallow queue stays past its slope top, because that class still waits longest for a history batch and a batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A thirteenth likely-only place lands after the thirteenth nothing-found place while the shallow queue stays past its slope top, because that is the largest shallow-history class and twelve places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A thirteenth routine place lands after the thirteenth likely-only place while the shallow queue stays past its slope top, because routine history was the only class still at twelve places a run and its finishable tail waits behind the counted shallow rotation; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A fifteenth recheck lands after the thirteenth routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because fourteen rechecks a run still cycle the due accounts slower than their recheck interval and every history class now holds thirteen places a run; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A fourteenth nothing-found place lands after the fifteenth recheck while the shallow queue stays past its slope top, because that class is still the stalest history class and thirteen places a run cycle it slower than the pause pattern allows, and one batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A fourteenth likely-only place lands after the fourteenth nothing-found place while the shallow queue stays past its slope top, because that is the largest shallow-history class and thirteen places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A fourteenth routine place lands after the fourteenth likely-only place while the shallow queue stays past its slope top, because routine history was the only class still at thirteen places a run and its finishable tail waits behind the counted shallow rotation; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A sixteenth recheck lands after the fourteenth routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because fifteen rechecks a run still cycle the due accounts slower than their recheck interval and every history class now holds fourteen places a run; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A fifteenth nothing-found place lands after the sixteenth recheck while the shallow queue stays past its slope top, because that class is still the stalest history class and fourteen places a run cycle it slower than the pause pattern allows, and one batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A fifteenth likely-only place lands after the fifteenth nothing-found place while the shallow queue stays past its slope top, because that is the largest shallow-history class and fourteen places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A fifteenth routine place lands after the fifteenth likely-only place while the shallow queue stays past its slope top, because routine history is the only class still at fourteen places a run and its finishable tail waits behind the counted shallow rotation; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A seventeenth recheck lands after the fifteenth routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because sixteen rechecks a run still cycle the due accounts slower than their recheck interval and every other class now holds fifteen places a run; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A sixteenth nothing-found place lands after the seventeenth recheck while the shallow queue stays past its slope top, because that class is still the stalest history class and fifteen places a run cycle it slower than the pause pattern allows, and one batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A sixteenth likely-only place lands after the sixteenth nothing-found place while the shallow queue stays past its slope top, because that is the largest shallow-history class and fifteen places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A sixteenth routine place lands after the sixteenth likely-only place while the shallow queue stays past its slope top, because routine history is the only class still at fifteen places a run and its finishable tail waits behind the counted shallow rotation; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. An eighteenth recheck lands after the sixteenth routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because seventeen rechecks a run still cycle the due accounts slower than their recheck interval and every other class now holds sixteen places a run; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A seventeenth likely-only place lands after the eighteenth recheck while the shallow queue stays past its slope top, because that is the largest shallow-history class and sixteen places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A seventeenth routine place lands after the seventeenth likely-only place while the shallow queue stays past its slope top, because routine history is now the stalest class and sixteen places a run still cycle it slower than the pause pattern allows, so its finishable tail waits behind the counted shallow rotation; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A nineteenth recheck lands after the seventeenth routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because eighteen rechecks a run still cycle the due accounts slower than their recheck interval; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A seventeenth nothing-found place lands after the nineteenth recheck while the shallow queue stays past its slope top, because that is the only class still at sixteen places a run while waiting, likely-only and routine hold seventeen each, and one batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. An eighteenth likely-only place lands after the seventeenth nothing-found place while the shallow queue stays past its slope top, because that is still the largest shallow-history class and seventeen places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. An eighteenth routine place lands after the eighteenth likely-only place while the shallow queue stays past its slope top, because routine history is now the stalest class and seventeen places a run still cycle it slower than the pause pattern allows, so its finishable tail waits behind the counted shallow rotation; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twentieth recheck lands after the eighteenth routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because nineteen rechecks a run still cycle the due accounts slower than their recheck interval; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. An eighteenth waiting place lands after the seventeenth waiting place while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because seventeen first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. An eighteenth nothing-found place lands after the twentieth recheck while the shallow queue stays past its slope top, because that is the only class still at seventeen places a run while waiting, likely-only and routine hold eighteen each, and one batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A nineteenth likely-only place lands after the eighteenth nothing-found place while the shallow queue stays past its slope top, because that is still the largest shallow-history class and eighteen places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A nineteenth routine place lands after the nineteenth likely-only place while the shallow queue stays past its slope top, because routine history is now the stalest class and eighteen places a run still cycle it slower than the pause pattern allows, so its finishable tail waits behind the counted shallow rotation; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-first recheck lands after the nineteenth routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because twenty rechecks a run still cycle the due accounts slower than their recheck interval; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A nineteenth waiting place lands after the twenty-first recheck while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because eighteen first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A nineteenth nothing-found place lands after the twenty-first recheck while the shallow queue stays past its slope top, because that is the only class still at eighteen places a run while waiting, likely-only and routine hold nineteen each, and one batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twentieth likely-only place lands after the nineteenth nothing-found place while the shallow queue stays past its slope top, because likely-only is again the largest depth class and nineteen places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twentieth routine place lands after the twentieth likely-only place while the shallow queue stays past its slope top, because routine history is now the stalest class and nineteen places a run still cycle it slower than the pause pattern allows, so its finishable tail waits behind the counted shallow rotation; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-second recheck lands after the twentieth routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because twenty-one rechecks a run still cycle the due accounts slower than their recheck interval; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twentieth waiting place lands after the twenty-second recheck while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because nineteen first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twentieth nothing-found place lands after the twenty-second recheck while the shallow queue stays past its slope top, because that is the only class still at nineteen places a run while waiting, likely-only and routine hold twenty each, and one batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-first likely-only place lands after the twentieth nothing-found place while the shallow queue stays past its slope top, because likely-only is again the largest depth class and twenty places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-first routine place lands after the twenty-first likely-only place while the shallow queue stays past its slope top, because routine history is now the stalest class and twenty places a run still cycle it slower than the pause pattern allows, so its finishable tail waits behind the counted shallow rotation; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-third recheck lands after the twenty-first routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because twenty-two rechecks a run still cycle the due accounts slower than their recheck interval; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-first waiting place lands after the twenty-third recheck while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because twenty first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-first nothing-found place lands after the twenty-third recheck while the shallow queue stays past its slope top, because that is the only class still at twenty places a run while waiting, likely-only and routine hold twenty-one each, and one batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-second likely-only place lands after the twenty-first nothing-found place while the shallow queue stays past its slope top, because likely-only remains the largest depth class and twenty-one places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-second routine place lands after the twenty-second likely-only place while the shallow queue stays past its slope top, because routine history is now the stalest class and twenty-one places a run still cycle it slower than the pause pattern allows; when no routine account sits within about one batch of its total, the bench carries the stalest history-eligible routine accounts instead, so the routine places keep a pick, and it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-fourth recheck lands after the twenty-second routine place while the shallow queue stays past its slope top, for the overdue incomplete queue, because twenty-three rechecks a run still cycle the due accounts slower than their recheck interval; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-second waiting place lands after the twenty-fourth recheck while hundreds still wait, ahead of the later routine, nothing-found, likely-only and recheck places, because twenty-one first looks a run still cannot cycle a queue of hundreds inside the pause pattern, so mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-second nothing-found place lands after the twenty-second routine, twenty-second likely-only and twenty-fourth recheck places, with no waiting look pending, while the shallow queue stays past its slope top, because that class is the only one still at twenty-one places a run while waiting, likely-only and routine hold twenty-two each and recheck twenty-four, and one batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-third likely-only place lands after the twenty-second routine, twenty-second nothing-found and twenty-fourth recheck places, with no waiting look pending, while the shallow queue stays past its slope top, because likely-only is again the largest depth class and twenty-two places a run still cycle it slower than the pause pattern allows, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-third routine place lands after the twenty-third likely-only, twenty-second nothing-found and twenty-fourth recheck places, with no waiting look pending, while the shallow queue stays past its slope top, because routine history is now the stalest class and twenty-two places a run still cycle it slower than the pause pattern allows; when no routine account sits within about one batch of its total, the bench carries the stalest history-eligible routine accounts instead, so the routine places keep a pick, and it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-third waiting place lands after fifty jobs, behind the twenty-second waiting place and ahead of the later routine, nothing-found, likely-only and recheck places, while hundreds still wait, because waiting and nothing-found are the only classes still at twenty-two places a run while likely-only and routine hold twenty-three each and recheck twenty-four, and the waiting queue is the staler of the two, so twenty-two first looks a run still cannot cycle a queue of hundreds inside the pause pattern and mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-third nothing-found place lands after ninety-three jobs, after the twenty-third routine, twenty-third likely-only and twenty-fourth recheck places, with no waiting look pending, while the shallow queue stays past its slope top, because that class is the only one still at twenty-two places a run while waiting, likely-only and routine hold twenty-three each and recheck twenty-four, and one batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-fourth likely-only place lands after ninety-five jobs, after the twenty-third routine, twenty-third nothing-found and twenty-fourth recheck places, with no waiting look pending, while the shallow queue stays past its slope top, because waiting, nothing-found, likely-only and routine each hold twenty-three places a run and recheck twenty-four, and likely-only remains the largest depth class, so twenty-three places a run still cycle it slower than the pause pattern allows and a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-fourth routine place lands after ninety-seven jobs, after the twenty-fourth likely-only, twenty-third nothing-found and twenty-fourth recheck places, with no waiting look pending, while the shallow queue stays past its slope top, because likely-only and recheck hold twenty-four places a run and waiting, nothing-found and routine twenty-three each, and routine history is the largest and stalest of the twenty-three-place classes, so twenty-three places a run still cycle it slower than the pause pattern allows; when no routine account sits within about one batch of its total, the bench carries the stalest history-eligible routine accounts instead, so the routine places keep a pick, and it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-fourth waiting place lands after fifty-two jobs, behind the twenty-third waiting place and ahead of the later routine, nothing-found, likely-only and recheck places, while hundreds still wait, because waiting and nothing-found are the only classes still at twenty-three places a run while likely-only, routine and recheck hold twenty-four each, and the waiting queue is the staler of the two, so twenty-three first looks a run still cannot cycle a queue of hundreds inside the pause pattern and mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-fourth nothing-found place lands after ninety-nine jobs, after the twenty-fourth routine, twenty-fourth likely-only and twenty-fourth recheck places, with no waiting look pending, while the shallow queue stays past its slope top, because that class is the only one still at twenty-three places a run while waiting, likely-only, routine and recheck hold twenty-four each, and one batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-fifth recheck place lands after one hundred and one jobs, after the twenty-fourth routine, twenty-fourth likely-only and twenty-fourth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because every class then holds twenty-four places a run and the recheck due pool is again the largest cycle left, too large for twenty-four rechecks a run to cycle inside its own interval; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-fifth routine place lands after one hundred and three jobs, after the twenty-fifth recheck, twenty-fourth likely-only and twenty-fourth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because recheck then holds twenty-five places a run and routine incomplete is the stalest large counted class still at twenty-four, its finishable tail waiting behind the whole shallow queue; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-fifth likely-only place lands after one hundred and five jobs, after the twenty-fifth routine, twenty-fifth recheck and twenty-fourth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because recheck and routine then hold twenty-five places a run and likely-only depth is the largest class still at twenty-four, so twenty-four places a run still cycle it slower than the pause pattern allows and a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-fifth nothing-found place lands after one hundred and seven jobs, after the twenty-fifth likely-only, twenty-fifth routine and twenty-fifth recheck places, with no waiting look pending, while the shallow queue stays past its slope top, because likely-only, routine and recheck then hold twenty-five places a run and the nothing-found class is the stalest still at twenty-four, a hundred of its accounts untouched past forty-eight hours, and one batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-fifth waiting place lands after fifty-four jobs, behind the twenty-fourth waiting place and ahead of the later routine, nothing-found, likely-only and recheck places, while hundreds still wait, because waiting is then the only class still at twenty-four places a run while nothing-found, likely-only, routine and recheck hold twenty-five each, so twenty-four first looks a run still cannot cycle a queue of hundreds inside the pause pattern and mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-sixth recheck place lands after one hundred and nine jobs, after the twenty-fifth routine, twenty-fifth likely-only and twenty-fifth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because every class then holds twenty-five places a run and the recheck due pool is again the largest cycle left, too large for twenty-five rechecks a run to cycle inside its own interval; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-sixth routine place lands after one hundred and eleven jobs, after the twenty-sixth recheck, twenty-fifth likely-only and twenty-fifth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because recheck then holds twenty-six places a run and routine incomplete is the stalest large counted class still at twenty-five, its finishable tail waiting behind the whole shallow queue; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-sixth likely-only place lands after one hundred and thirteen jobs, after the twenty-sixth routine, twenty-sixth recheck and twenty-fifth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because recheck and routine then hold twenty-six places a run and likely-only depth is the largest class still at twenty-five, so twenty-five places a run still cycle it slower than the pause pattern allows and a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-sixth nothing-found place lands after one hundred and fifteen jobs, after the twenty-sixth likely-only, twenty-sixth routine and twenty-sixth recheck places, with no waiting look pending, while the shallow queue stays past its slope top, because likely-only, routine and recheck then hold twenty-six places a run and the nothing-found class is far staler than waiting, the only other class still at twenty-five, so one batch near-first can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-sixth waiting place lands after fifty-six jobs, behind the twenty-fifth waiting place and ahead of the later routine, nothing-found, likely-only and recheck places, while hundreds still wait, because waiting is then the only class still at twenty-five places a run while nothing-found, likely-only, routine and recheck hold twenty-six each, so twenty-five first looks a run still cannot cycle a queue of hundreds inside the pause pattern and mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-seventh recheck place lands after one hundred and seventeen jobs, after the twenty-sixth routine, twenty-sixth likely-only and twenty-sixth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because every class then holds twenty-six places a run and the recheck due pool is again the largest cycle left, too large for twenty-six rechecks a run to cycle inside its own interval; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-seventh routine place lands after one hundred and nineteen jobs, after the twenty-seventh recheck, twenty-sixth likely-only and twenty-sixth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because recheck then holds twenty-seven places a run and routine incomplete is the stalest large counted class still at twenty-six, its finishable tail waiting behind the whole shallow queue; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-seventh likely-only place lands after one hundred and twenty-one jobs, after the twenty-seventh routine, twenty-seventh recheck and twenty-sixth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because recheck and routine then hold twenty-seven places a run and likely-only depth is the largest class still at twenty-six, so twenty-six places a run still cycle it slower than the pause pattern allows and a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-seventh nothing-found place lands after one hundred and twenty-three jobs, after the twenty-seventh likely-only, twenty-seventh routine and twenty-seventh recheck places, with no waiting look pending, while the shallow queue stays past its slope top, because recheck, routine and likely-only then hold twenty-seven places a run and nothing-found is far staler than waiting, the only other class still at twenty-six, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-seventh waiting place lands after fifty-eight jobs, behind the twenty-sixth waiting place and ahead of the later routine, nothing-found, likely-only and recheck places, while hundreds still wait, because waiting is then the only class still at twenty-six places a run while nothing-found, likely-only, routine and recheck hold twenty-seven each, so twenty-six first looks a run still cannot cycle a queue of hundreds inside the pause pattern and mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-eighth recheck place lands after one hundred and twenty-five jobs, after the twenty-seventh routine, twenty-seventh likely-only and twenty-seventh nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because every class then holds twenty-seven places a run and the recheck due pool is again the largest cycle left, too large for twenty-seven rechecks a run to cycle inside its own interval; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-eighth routine place lands after one hundred and twenty-seven jobs, after the twenty-eighth recheck, twenty-seventh likely-only and twenty-seventh nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because recheck then holds twenty-eight places a run and routine incomplete is the stalest large counted class still at twenty-seven, its finishable tail waiting behind the whole shallow queue; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-eighth likely-only place lands after one hundred and twenty-nine jobs, after the twenty-eighth routine, twenty-eighth recheck and twenty-seventh nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because recheck and routine then hold twenty-eight places a run and likely-only depth is the largest class still at twenty-seven, so twenty-seven places a run still cycle it slower than the pause pattern allows and a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-eighth nothing-found place lands after one hundred and thirty-one jobs, after the twenty-eighth likely-only, twenty-eighth routine and twenty-eighth recheck places, with no waiting look pending, while the shallow queue stays past its slope top, because likely-only, routine and recheck then hold twenty-eight places a run and the nothing-found class is far staler than waiting, the only other class still at twenty-seven, so a near-first batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-eighth waiting place lands after sixty jobs, behind the twenty-seventh waiting place and ahead of the later routine, nothing-found, likely-only and recheck places, while hundreds still wait, because waiting is then the only class still at twenty-seven places a run while nothing-found, likely-only, routine and recheck hold twenty-eight each, so twenty-seven first looks a run still cannot cycle a queue of hundreds inside the pause pattern and mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-ninth recheck place lands after one hundred and thirty-three jobs, after the twenty-eighth routine, twenty-eighth likely-only and twenty-eighth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because every class then holds twenty-eight places a run and the recheck due pool is again the largest cycle left, too large for twenty-eight rechecks a run to cycle inside its own interval; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-ninth routine place lands after one hundred and thirty-five jobs, after the twenty-ninth recheck, twenty-eighth likely-only and twenty-eighth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because recheck then holds twenty-nine places a run while waiting, nothing-found, likely-only and routine hold twenty-eight each, and routine is the stalest large counted class still at twenty-eight, sitting behind the whole depth queue in the natural sort; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-ninth likely-only place lands after one hundred and thirty-seven jobs, after the twenty-ninth routine, twenty-ninth recheck and twenty-eighth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because recheck and routine then hold twenty-nine places a run while waiting, nothing-found and likely-only hold twenty-eight each, and likely-only is the largest class still at twenty-eight; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-ninth nothing-found place lands after one hundred and thirty-nine jobs, after the twenty-ninth likely-only, twenty-ninth routine and twenty-ninth recheck places, with no waiting look pending, while the shallow queue stays past its slope top, because likely-only, routine and recheck then hold twenty-nine places a run while nothing-found and waiting hold twenty-eight each, and nothing-found is far staler than waiting, so a batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A twenty-ninth waiting place lands after sixty-two jobs, behind the twenty-eighth waiting place and ahead of the later routine, nothing-found, likely-only and recheck places, while hundreds still wait, because waiting is then the only class still at twenty-eight places a run while nothing-found, likely-only, routine and recheck hold twenty-nine each, so twenty-eight first looks a run still cannot cycle a queue of hundreds inside the pause pattern and mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A thirtieth recheck place lands after one hundred and forty-one jobs, after the twenty-ninth routine, twenty-ninth likely-only and twenty-ninth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because every class then holds twenty-nine places a run and the recheck due queue is again the largest cycle left, so twenty-nine rechecks a run still cannot cycle it inside its own interval; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A thirtieth routine place lands after one hundred and forty-three jobs, after the thirtieth recheck, twenty-ninth likely-only and twenty-ninth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because recheck then holds thirty places a run while waiting, nothing-found, likely-only and routine hold twenty-nine each, and routine is the stalest large counted class still at twenty-nine, sitting behind the whole depth queue in the natural sort; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A thirtieth likely-only place lands after one hundred and forty-five jobs, after the thirtieth routine, thirtieth recheck and twenty-ninth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because recheck and routine then hold thirty places a run while waiting, nothing-found and likely-only hold twenty-nine each, and likely-only depth is the largest class still at twenty-nine, so a first counted post can sit deep in an unscanned history; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A thirtieth nothing-found place lands after one hundred and forty-seven jobs, after the thirtieth likely-only, thirtieth routine and thirtieth recheck places, with no waiting look pending, while the shallow queue stays past its slope top, because likely-only, routine and recheck then hold thirty places a run while nothing-found and waiting hold twenty-nine each, and nothing-found is far staler than waiting, so a batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, A thirtieth waiting place lands after sixty-four jobs, behind the twenty-ninth waiting place and ahead of the later routine, nothing-found, likely-only and recheck places, while hundreds still wait, because waiting is then the only class still at twenty-nine places a run while nothing-found, likely-only, routine and recheck hold thirty each, so twenty-nine first looks a run still cannot cycle a queue of hundreds inside the pause pattern and mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A thirty-first recheck place lands after one hundred and forty-nine jobs, after the thirtieth routine, thirtieth likely-only and thirtieth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because every class then holds thirty places a run and the recheck due queue is again the largest cycle left, so thirty rechecks a run still cannot cycle it inside its own two-to-six-hour interval; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A thirty-first routine place lands after one hundred and fifty-one jobs, after the thirty-first recheck, thirtieth likely-only and thirtieth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because recheck then holds thirty-one places a run while routine, likely-only, nothing-found and waiting hold thirty each and routine history is the stalest large counted class still at thirty, so thirty routine places a run still cannot cycle it inside the pause pattern; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A thirty-first likely-only place lands after one hundred and fifty-three jobs, after the thirty-first routine, thirty-first recheck and thirtieth nothing-found places, with no waiting look pending, while the shallow queue stays past its slope top, because recheck and routine then hold thirty-one places a run while likely-only, nothing-found and waiting hold thirty each and likely-only depth is the largest class still at thirty, so thirty likely-only places a run still cannot cycle it inside the pause pattern; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A thirty-first nothing-found place lands after one hundred and fifty-five jobs, after the thirty-first likely-only, thirty-first routine and thirty-first recheck places, with no waiting look pending, while the shallow queue stays past its slope top, because likely-only, routine and recheck then hold thirty-one places a run while nothing-found and waiting hold thirty each and nothing-found waits longest for a history batch, so a batch there can finish a small history or surface its first counted post; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. A thirty-first waiting place lands after sixty-six jobs, behind the thirtieth waiting place and ahead of the later routine, nothing-found, likely-only and recheck places, while hundreds still wait, because waiting is then the only class still at thirty places a run while nothing-found, likely-only, routine and recheck hold thirty-one each, so thirty first looks a run still cannot cycle a queue of hundreds inside the pause pattern and mentioned creators sit unscanned while discovery keeps queueing more; it likewise displaces one natural counted-depth batch inside the same run budget, so it adds no source load. Until before 08:00 Dhaka on Dec 29, 2026, a release sprint freezes new discovery intake so the Partial count stops growing from new accounts, spends the same scan budget on counted Partial accounts only, interleaving history-complete accounts whose newest end is stale (one newest page can complete the label) with incomplete histories nearest their finish first, does not recheck Lifetime complete accounts during the sprint, and pauses found-zero, likely-only and waiting background work that cannot complete a board account; searching a username still works at once, mention leads keep being stored, and every Partial label stays exactly as honest as before, because deleted, private and source-missed posts cannot be proven complete from free sources. The first screen loads counted board accounts only, so totals and rows arrive without carrying every likely-only summary; searching a likely-only username still opens its saved scan. The stored board answers the first screen at once and refreshes behind it, and the open page re-reads it once a minute, so totals never wait on a rebuild and never sit stale while flips land. When a batch finishes one feed with time left in its budget, it continues into the other feed in the same job instead of sending the account back to the queue. If the listing source expires a resume position, that feed restarts from the newest post; posts already found are kept, so that feed's scanned count can drop while it recounts. The lifetime complete label also requires the newest end to be current on both feeds separately: if the newest main post or the newest reply the scan has seen is over a week old, the label stays partial until the source catches up, even when older paging has finished and the other feed is current. An account that simply has not posted in over a week stays partial too, because a quiet account and a lagging source look the same from here; the profile then says the older history is complete and the newest end is rechecked every two hours. Pasting one newer link counts that post immediately, but it does not move the newest-seen date or certify the gap between it and the last scanned post; if that post sits at or above a completed feed's newest seen post, the feed returns to partial until gap paging has paged past that day. The same applies when a discovery source finds a post at or above that feed's newest seen post, main posts or replies, without paging below it. The rotating first-wave place reaches a history-complete recheck every fourth run when one is due, and later spaced rechecks stay reserved for history-complete accounts until two have landed in the run, so a stale newest end is not crowded out by the much larger incomplete queue, whose accounts run further past their longer recheck interval and would otherwise take every most-overdue place. Rechecking a completed account re-reads its newest main posts and newest replies; if more new posts arrived than one recheck reads, that feed returns to partial until the gap has been paged through, so the lifetime label never covers an unscanned gap. Gap paging stops once it has paged past the day of the previously newest post, without re-reading the whole history, and it only closes once the listing source itself serves posts at least as new as the post that proved the gap; while the source still lags behind that post, the feed stays partial instead of paging down from a stale top and calling the gap covered.",
      "The listing source sometimes lags behind for one account while others are up to date. When that happens the page says so and shows the newest post the scan has seen. If you know a newer post, paste its link and it will be counted immediately. A post with no TapeOut signal at all can only be added that way.",
      "Post dates are shown in UTC, so a post made near midnight in your timezone may show the neighbouring date, and monthly totals follow the UTC month. Views, likes and comments keep changing after a post is counted. Rechecking an account refreshes its newest posts; older counted posts keep the numbers from when they were counted, and pasting a post link again refreshes that one post. If a counted post is later deleted on X, it stays in the list with its last seen numbers and its link will show it is gone. Quote counts are not shown on public X pages, so they are not included. The four starter accounts began with a small hand-checked sample from Dec 24, 2026; their scans have been growing since.",
    ],
    footer:"An independent community tool, not run by TapeOut. Numbers come from public X pages through free listing sources. If a number looks wrong, the post list on each profile shows exactly what was counted.",
    back:"All accounts", recent:"Recent", clearRecent:"clear",
    fillAll:"Fill in every field. Numbers must be 0 or more, and the link must be an X post link.",
    scanning:"Scanning…", scanned:"posts scanned", scannedOfTotal:"{n} of {total} posts scanned", found:"TapeOut posts found", foundOne:"TapeOut post found", coverage:"Scan coverage", scannedShort:"scanned",
    lastUpdated:"updated", refresh:"Check for new posts", retry:"Try again",
    scanFailed:"The scan could not reach the listing source just now, so there is nothing new to show for this account. The account may also not exist, be private, or be suspended. Nothing was guessed. Try again in a few minutes, or paste a post link below.",
    noTapeOut:"No TapeOut posts in the posts scanned so far.",
    likely:"Likely TapeOut", include:"Include", exclude:"Leave out", included:"included in totals",
    confirmedTotal:"Counted total, with your choices", includingLikely:"If likely posts are included",
    pasteLinks:"Paste post links", pasteSub:"One link or many, one per line. Views, likes, comments, date and title are filled in for you, and the posts join that account's profile and the leaderboard. Press Ctrl+Enter to add.",
    pasteBtn:"Add these links", pastePlaceholder:"https://x.com/name/status/1234567890",
    manualFallback:"Add a post by hand",
    partialBadge:"Partial", lifetimeBadge:"Lifetime complete",
    partialLine:"Still scanning older posts, so this total will grow.",
    staleCompleteLine:"Older history is fully scanned. The newest end is stale, so this stays Partial until newer posts are seen.",
    cardStaleLine:"History complete · newest end stale · Partial",
    queuedTopNote:"Older history is done. The newest end is rechecked in the background every two hours; paste a newer post link below to count it now.",
    lifetimeLine:"Main posts and replies have both been scanned back to the first post.",
    stoppedLine:"The scan stopped partway. It resumes from where it left off.",
    continueScan:"Continue scanning now", scannedBackTo:"scan has reached",
    replyPost:"reply", repliesFound:"of them replies",
    mainFeed:"main posts", repliesFeed:"replies", backTo:"back to", pendingFeed:"not started yet",
    rankByViews:"by views", showMore:"Show more posts", viewsPerMonth:"Views by month",
    newestSeen:"Newest post the scan has seen",
    staleNote:"The newest post the scan has seen for this account is from {date}. If there are newer TapeOut posts, the listing source may be lagging for this account. Paste a post link below to count one now.",
    countedAcross:"{posts} TapeOut posts counted across {accounts} accounts so far.",
    requestsSaved:"requests saved",
    sortBy:"Sort by",
    seedNote:"Starter sample, hand-checked on Dec 24, 2026. A full scan is still to come.",
    checkingNew:"Checking for newer posts in the background…",
    boardSearch:"Search the leaderboard", boardSearchPh:"Filter by username",
    boardEmpty:"No account on the leaderboard matches that name yet. Search the username above to scan it.",
    sortedBy:"Sorted by {label}, highest first. Tap an account to open its profile.",
    invalidUser:"That does not look like an X username. Use letters, numbers and underscores only, up to 15 characters, with or without @.",
    scanningUser:"Scanning @{name}: reading the newest posts first, then paging backwards. A first look usually takes seconds, longer when the source is slow.",
    postSearch:"Search these posts", postSearchPh:"Word in the post title",
    postSort:"Sort posts", newest:"Newest first", mostViews:"Most views", mostLikes:"Most likes", mostComments:"Most comments",
    noPostMatch:"No counted post matches that search.",
    showing:"Showing {shown} of {total}",
    engRate:"engagement per 100 views", activeMonths:"active months", activeMonth:"active month",
    sourcesTitle:"Where the numbers come from",
    sourcesBody:"Post lists come from a free public listing source that mirrors public X timelines. Views, likes, comments and reposts for each counted post are then read from the public post page through FxTwitter. When a source is down or lagging for one account, the page says so and shows the newest post seen, instead of filling the gap with a guess. If the post-page read fails or is too slow for a counted post, the listing source numbers for that post are used instead of recording zero or holding up the first results, and a later check refreshes them. A fresh username first shows the newest page with listing numbers so the first totals usually arrive in seconds, longer when the source stalls; the exact post-page numbers replace them in the background moments later, posts whose signal sits only inside an article the listing page does not show join then too, while quote, link, link-preview and image-description signals the listing page shows already count in the first look, and the profile says so while that runs. While the listing source is rate-limiting, newest-end checks and first looks read the newest page through FxTwitter instead when it is answering, so current posts can still arrive, and every fourth such background job is a first look for a waiting account, so new creators still join during a long pause; older history paging waits for the listing source. An account's total post count, when shown, comes from the listing page header or the FxTwitter profile read; background sizing of unknown totals alternates between accounts with a found post and accounts with nothing found yet, smallest scanned first in each, so a small history one batch from finishing can be recognised in either class instead of waiting behind the other.",
    signalsTitle:"What counts as a TapeOut post",
    signalsBody:"Confirmed signals include TapeOut, TapeOut-prefixed account names like @TapeOutCF, tapeout.net, @TapeOutWorld, @Blonskr, @bitcoin2themars, $BEM, TapeCode, TapeHub, TapeDB, TapeTape, TapeSend, TapeSwarm, TapeLaunch, TapeMine, TapeFoundry, TapeRelay, TapeFly, TapeAI, YouTape, TapeCircle, DeWEB, EmberWorld, SUNCROWN, AgentFly, Stego Vaults, Rig Bridge, GAME-1501, SiliCube, TapeGit, TAPELIQUID, TapeFomo, TapeEarn, TapeSurge, TapeExit, TapeYield, TapeBounty, TapeFiLabs, TapeHermes, TapePetDao, Tape_Pool, TapeQR, TapeID, TapeTokFun, Tapemecha, EmberWorldX, TapePool, TapeGame, Tapexo, TAPEBIT, TapeFlow, Tapenote, TapeKit, TapeTok, TapeAIAgent, TapeOracle, TapeWin, TapeKey, TapeStream, TAPEMONKEY, TapeZero, TapeFour, TapeAPI, BEMTranslate, TapeTalk, TapeMind, TapeCard, TapeXNOME, TapeShop, TapeFi, TAPEVEIL, CoTape, AlephTape, Khasiontape, BEMGoGoGo, BEMDomains, gBEM, TapePack, TapePost, TapeNow, TapeAuth, TapeBank, TapeNFT, Tapekoala, TapeOutScan, TapeOutDao, TapeOutNFT, TapeOutMarket, TapeDesk, TapeNode, TapeNews, TapeSign, TapeRobot, TapeStore, TapeIoT, TapeLock, TapeRun, TapeLaunchBot, tpBEM, #TapeCodeTest1, TapeSmart, TapeBrowser, TapeWeb, TapeChat, TapeInfo, TapeMX, TapeDefense, TapeWiki, TapeCampaign, TapeSynth, TapeDeck, TapeFun, TapeOutTranslate, TapeOutFi, TapeOutExplorer, ForgeOut, OpenYouTape, TapeMkt, SiliconZero, OwlGate, FabX, Ignix, AntNestWars, HashPort, ToshX, BlonMars, Voxro, ShieldSuite, TopoSats, ChessArena, OpenHype, Aurum Desk, SIMAN Labs, @fuseboxhq, LingxiPet, AurumCore, Firsto, NODI, TUDA, Chipet, Cerebr, @siroccofinance, 烈日王城 (SUNCROWN), 余烬世界 (EmberWorld), 拼好矿, Genesis Transistor (创世晶体管), gTapeout, 一城一桌 (One City One Table), 蚁巢战争 (AntNestWars), TapeOutX, Fab X, TapeSeek, TapeMicro, TapeForge, TapeTeam, RelayWatch, TaoeTeam, SonicMint, FlapOut, $FAB, $IGNIX, .BEM domains, TapeUP written with a capital UP, tapeup.io, tapeoutbracelet, GbemN, gnBEM, TapeWorker, TapeVerify, TapePay, TapeWatch, TapeSwap, SiliconX, ANOME, ViperX, OrderGuard, LotGate, gmBEM, KoalaTapeAI, BEM-DRAW, Atropyle, BidNFT, Ecosystem Radar, Agent Factory, 创世NFT (genesis NFT), TAPQQ, TOPEOUT, TopWorld, tape4fun.com, TapeIndex, TapeRank, TapeCam, EmberPass, AgentFlyBloodline, TapeReels, TapeAccount, TapeBook, TapeDaily, TapeAgent, TapeLive, TapeTube, TapeAcquire, TapeRadar, Tapebox and the @coinop_tape and @tapeupio account names, including spaced, hyphenated or underscored spellings like Tape Code, tape-hub and #Tape_Hub, whether they appear in the text, hashtags, article title or preview, code blocks, links or media links inside an article, quoted post however deeply nested, a post embedded in an article, mentions, links, their preview cards, poll choices, a live broadcast title or the client it was started from, the community it was posted in, its translation or translation provider, an external video link or thumbnail, the client it was posted from or image description. Quote posts count through the quoted post, however deeply nested, as well as their own text. A reply in a TapeOut thread, including a quoted reply in one, also counts. BEM, Behemoth, COIN-OP (or coinop), NAND, LATCH, Spool, PoD, PoB, Proof of Build, Sirocco, Test1, 灵犀 (LingxiPet), Kickoff, Aurum or a TAP standard (TAP-20, TAPs, the TAP process) on their own, quoting or replying to an ecosystem account, sharing its live broadcast or video, posting in a community it created or runs, a signal only in the community note on the post, or a signal only in the display name or profile (including its profile link, stated base and account source) of the account quoted, replied to, or behind the shared broadcast, video or community, without a signal in that post, Brother Mars or Brother Kun (火星哥, 火星大哥, 火星人大哥), 小孩哥, 火星人, 无极大哥, 战羊, 星帅, 七公, mentioning @BruceBlue, @CryptoLoser9, @xing8047, @web3kexin, @taiyang555, @JackieWupimc, @0x_dadada, @xiaozhanyangx, @iruletrenches, @spongemochi, @zakk_okx, @icp_chinese, @sciencedegens, @izero_313, @ywweb3, @web3lgx, @UnaBehindMars, @KyymYu, @BidNFT, @blueshirt666, @yztc123, @web3rwz, @tapeuptony, @benson_doge, @boostbob, @z357z357, @martin23_sen, @NatalieHol6220, @kabuild2025, @btc1668899, @FelixWu88888, @KLXS1319, @susanryanlin, @tinazhang445, @JackalBTC, @0xkEvinC, @YangDuda28291, @Simon7394466717, @Zexo_hype, @yeerya, @ufobtc27, @misaENFP, @Wangduanniao, @0xFatih, @93bitmap, @yima2026, @LatifureMd, @LT_DCA, @nat_poprika, @20778572aq, @yikunchen1983, @blocksboy, @bitgoldknight, @musinoot, @web3xjq, @zhuoning293, @ysmmweb3, @Xerexx4, @rana_eth47a, @EMPEROR158519, @mr0x_01, @maybe_partha, @biu_X, @yasimin_okay, @Web3_HUUC, @0xweb3_ti, @noahsafu, @Richard_buildai, @thepythonboy352, @Riyad_X1, @0xstormx, @abtonmoy00, @9118liwei, @0x4ae4, @mefta_, @gmharryyy, @sahif727664, @siamdxn, @HanLiDV, @Je_Suis_Una, @bingprog, @Miloxx23, @blmario669, @Moon1ightSt, @EudemoniaCC, @0x_ooorange, @TapeAfeng, @Theairresearch, @RaccooonForge, @jeff_wang, @mycbtc, @zx_hey, @CryptoJimiX, @GKCDAO, @longsun5991, @kabuild131419, @fizzy_web3, @sisidev, @brosick69, @jiangx68993, @glen_ignix, @nftfafafa, @xoomecard, @mememan_okx, @yanzhimin1987, @loyalsiman, @bull_bnb, @Cedar_0x, @Mugiwarabnb, @BIT_672, @berlandId, @MostQin, @naimulislam, @momomo10246, @kvzuobai, @lesslyrain7d, @mingren86, @bitrosteel, @weichixuyan, @chkchow, @sazidonx, @trygris, @ggglgggl123, @ciciyingying, @0xalphana, @zsylxq, @samiul1267, @sapplex, @xyz_pingan, @mdtoukib34567, @heimao8989, @dx_vai_, @0x_ezaz, @ddaryl5f, @cupid_conqueror, @rakibmahmud2025, @arifnasrin48, @toyamoni65, @a_lmbi, @mrgao_re, @rubaetrsr, @rahatirtaza, @Bail_Xlayer, @FreyYeseni35337, @SaimunSiam03, @bowlerrrrt, @LimXone1, @Hjx_Rifat, @yuh5542, @towfikulislam13, @web32049, @zxzxbdsdrw7565, @lloyd_survives, @onchain_circuit, @Man58Aha, @0xManner, @decentstreet, @keinakx, @dc_cap, @Jehan_X_07, @yutin1993, @ivy_rose212, @daishiping1166, @yungkaaii, @novus771, @jaa_toivoton, @11004337cow, @muyitapeout, @xiaoxuxiaoxu791, @easononly, @szdsggszdsgg, @546sats, @ZeroTapeOut, @Sojibcryptoweb3, @pparkdd, @leoneda2009, @JennieSats, @CryptoMeMe_Coin, @nayeem_2181, @LiaX00lpu, @Carryminatee, @Rayhan5511bd, @owenyang888, @fahadempir20221, @clovely_x, @chetouq13, @bemer77, @maidoumeta, @getsarf, @yzm50, @lilmxgma, @hhhIMrich, @PowerArko, @kaiiii_404, @Rahim1466, @ApeMeta8, @quanqi413, @x_gaogaogao, @lianruru7987, @yuhemi3141, @im_comatose, @Hey_sam9, @Xan63Yuno, @StaveLiu, @Arisetushar, @emnxmd, @lucaxchain2, @velora54, @blanks__blanks, @yangning0001, @riaz_btc, @kennnarock9, @oxrio_, @0x_in4nn, @lynex1952, @ashik4837, @xcsm8888, @lexxynovi, @wocean434191, @fishy_frens, @Siyamwr2, @coinyak_io, @crazyboy20042, @binbin181818, @Kakabong08, @tianxinggian, @AnamulHoss2002, @Fatomd33, @uakoder30943, @1houssain3, @thewhoChen, @0xFan_Crypto, @bc1pjackgu, @0xNick666, @kangkang0803, @merm232281, @needle_oyo, @huawuque888, @shenge_99, @Mrly8621, @Nurshid_Web3, @Tasfikw, @DonyXman, @Vissyromuald, @Rakibkhan314, @GuoBTC, @OMNI_KAKAROT, @MrJaPoS0, @marrnueldev, @sobujadhikari24, @sallyge668, @Unlucky654, @Djfkgkgk172828 or @mdabdurrahim98, @drag0ooon, @yuri68888, @imchuzi_214, @heizi_crypto, @edwardmastah, @dp520888, @Dailin048650576, @Jackie1101081, @dee_nftarmy, @Rezowan1000, @IvanZhao03158, @sentinel_dapper, @TanvirNotes, @0xTisane, @x24seven, @shobedmolla, @luyuban69, @Mizaza1997_, @supra_bnb, @qgg1688, @diy61342, @Guiller00807039, @MAbdullah76243, @yushanshan1123, @a13xgr3k, @connectfarm1, @sna_zizah17, @hj667737550, @aa_aafeng, @s888888889s, @pucuyus, @mkyryye, @arshyyyibk, @22oldschool, @yuegu411947, @JaMcfLy_, @daxiangabtc or @cheuk_baby, or naming GMGM, CUPID, BATUTU, TapOut, 建设者 (builder), 信仰者 (believer), 回本周期 (payback period), 长期主义 (long-termism), Salus or @salus_sec, B神 (Blonskr), 布道者 (evangelist), 客栈 (the inn series), LFG, let's build, build together, stay together, 改变世界 (change the world) or boss (Brother Mars), MORNING FETCH or EVENING FETCH, 一起创造 (create together), GameFi, FlyWire or BunnyPark, keep building, 长期建设 or 坚持建设 (long-term building), 一起见证 (witness together), 属于我们 (belongs to us), 并肩 (side by side), 冲冲冲 (charge), 恭喜恭喜 (congratulations), 一起成长 (grow together), 未来可期 (future is promising), 不忘初心 (never forget the original aspiration), 继续努力 or 努力建设 (keep working), 生态应用 or 链上应用 (ecosystem application), 社区投票 (community vote), 生态周报 (ecosystem weekly), we build, real builders or 拭目以待 (wait and see), 让我们一起 (let us together) or 一起走 (walk together), 坚持就是胜利 (persistence wins), 根本停不下来 (cannot stop) or 终将盛大绽放 (bloom in the end), 继续建设 (keep building), 继续加油 (keep cheering), 知行合一 (knowing and doing), 生态越来越好 (ecosystem improving), 做时间的朋友 (friend of time), 添砖加瓦 (adding bricks), 参与进来 (join in), 并肩作战 (side by side), 勇往直前 (press on), 热火朝天 (buzzing), 蒸蒸日上 (flourishing), 越来越强 (getting stronger), 越来越大 (getting bigger), 一步一步 (step by step), 走到最后 (walk to the end), 无限可能 (unlimited possibility), 公共账本 (public ledger), 志同道合 (like minded), 时间会证明 (time will prove), 继续加仓 (keep adding), 感谢火星 (thanks Mars), 小伙伴们 (little partners), 经济模型 (economic model), 加密世界 (crypto world), 任何人都能 (anyone can), 每个人都 (everyone), 所有人都 (all of us), 人人都能 (everyone can), 走向世界 (toward the world), 里程碑 (milestone), 值得期待 (worth awaiting), 开发者们 (developers), 感谢所有 (thanks to all), 每天都在 (every day) or 商业化产品 (commercial product), 基础设施 (infrastructure), 开源项目 (open source project), 更多开发者 (more developers), 让所有人 (let everyone), 感谢大家 or 感谢社区 (thanks everyone), 技术创新 (technology innovation), 新时代 (new era), 创造价值 (create value), 生态正在 (ecosystem unfolding), 希望大家 (hope everyone), 行情低迷 (market downturn), 有价值 (valuable), 持有者 (holders), 我已经参与 (already joined), 这次支持的是 (supporting this time), 区块链技术 (blockchain technology), 手续费收入 (fee income) or 大文件存储 (large file storage), 加密货币 (cryptocurrency), 工业革命 (industrial revolution), 加密行业 (crypto industry), 加密通讯 or 加密消息 (encrypted communication), 神经网络 (neural network), 排行榜投票啦 (leaderboard vote), 从来不是 (never was), 让区块链 (let the blockchain), 生态的发展 (ecosystem development), 每一个角落 (every corner), 百花齐放 (hundred flowers blooming), 榜一大哥 (top brother), 开发者加入 (developers joining), 生态系统 (ecosystem), 兄弟姐妹们 (brothers and sisters), 应用场景 (application scenario), 量子计算 (quantum computing), 社区建设 (community building), 数字电路 (digital circuit), 底层协议 (underlying protocol), 数字世界 (digital world), 开源代码 (open source code), 创造未来 (create the future), 钻石手 (diamond hands), 早期参与者 (early participant), 一起共建 (build together), 不可篡改 (immutable), 代币经济 (token economics), 直播互动游戏 (live interactive game), 未来属于 (the future belongs to), 节点注册 (node registration), 创作者计划 (creator program), 分布式存储 (distributed storage), 链上英伟达 (onchain Nvidia), 开发者数量 (developer count), 链上网站 (onchain website), 可以燎原 (a spark can start a prairie fire), 天才少年 (genius youth), 慢就是快 (slow is fast), 社区文化 (community culture), 想象空间 (imagination space), 参天大树 (towering tree), 没有慧根 (no wisdom root), 真实需求 (real demand), 底层逻辑 (underlying logic), 感谢火星人 (thanks Martian), 电路网表 (circuit netlist), 生态建设者 (ecosystem builder), 最优矿机 (optimal mining rig), 交给时间 (leave it to time), 抗量子 (post-quantum), 持有矿机 (holding a rig), 大赛投稿 (contest submission), 发射平台 (launch platform), 技术重回第一生产力 (technology first), or naming taiyang, Kexin, zakk哥, 定投哥 or 昆哥, 开发者加速计划 (developer accelerator), 一步一个脚印 (one step at a time), 电路容器 (circuit container), 一切才刚刚开始 (just beginning), 挖矿改变命运 or 挖矿改变人生 (mining changes fate), 因为热爱所以精彩 (because of love), 社区排行榜投票 (community leaderboard vote), 默默添砖加瓦 (quietly adding bricks), 因为你们而不冷 (because of you), 才刚刚开始 (just beginning), 可验证生产工具 (verifiable production tools), 第三代区块链 (third-generation blockchain), 相信相信的力量 (believe in belief), 慌啥子嘛 or 有自己的节拍 (slow down), 检察官电路 (prosecutor circuit), 区块链不只承载金融资产 (more than financial assets), 生态开发者, 社区开发者 or 第三方开发者 (ecosystem developers), Build. Prove. Grow., 早间速览 or 晚间速览 (morning and evening briefs), 真正的建设者 (true builders), 已经做完的事 (already done), 每日三路对战 or 链上蚂蚁 (AntNestWars), $UP or $TAI, $TAPE or $PSAI, 十年之约 (ten-year promise), gate by gate, fruit fly (TapeFly), Builder Camp, 全力以富 (all in, wealth spelling), 让世界充满 (fill the world), 可验证计算 (verifiable computation), 算力单元 (hashpower unit), 火星人大佬 or 火星大佬 (Brother Mars), 官方最优矿池 (official optimal pool), 星星之火 (a single spark), 开发者社区 (developer community), 链上计算 (onchain computing), 设计大赛 (design contest), 生态建设 (ecosystem building), 活跃开发者 (active developers), 期待看到更多新进展 (leaderboard vote), 检察官 (prosecutor), Tapestry, gate, Proof of Design, verifiable (可验证), 一起加油 (keep going together), 一起努力 (work hard together), 一起建设 (build together), 持续建设 (keep building), 别做旁观者 (don't be a bystander), 最优矿池 (optimal mining pool), 技术是第一生产力 or 让技术成为第一生产力 (technology first), 看似投资实则悟道 (looks like investing), 观察日报 (observation daily), 星辰大海 (sea of stars), 创造新世界 (create a new world), 图灵完备 (Turing complete), 干就完了 (just do it), everyone is a creator, 人人都是建设者 or everyone is a builder, 每日生态简报 (daily ecosystem brief), 去中心化 (decentralized), onchain circuit (链上电路), circuit (电路), logic gate, CPU, chip, transistor (晶体管), 矿机 (mining rig), 矿池 (mining pool), 官方矿池 (official mining pool), 挖矿 (mining), 矿工 (miner), 算力 (hashpower), 巨兽 (Behemoth), Canvas, 社区基金会 (community foundation), 与非门 (NAND gate), 逻辑门 (logic gate), 流片 (tape-out), 芯片 (chip), 门电路 (gate circuit), netlist (网表) or 人人都是创造者 (everyone is a creator), 全力以赴 (all in), processor (处理器), hackathon (黑客松), 基金会 (foundation), onchain CPU, onchain computer, X Layer together with circuit or processor, and Ryan or Martian together with circuit, processor, BEM or ecosystem are only marked likely, and stay out of the totals until you include them. Tiny Tapeout, the unrelated chip shuttle, never counts on its own name. Pasting a post link counts that post even when its only signal is a likely one, because you chose it yourself.",
    navBoard:"Leaderboard", navAdd:"Add a post", navHow:"How counting works",
    totalViews:"views counted in all", signalLabel:"signal",
    cardScanned:"{n} posts scanned so far",
    failedLinks:"links could not be read", sections:"Sections", accountsWord:"accounts",
    sealNote:"Sealed", independentCard:"Independent community tool, not official TapeOut",
    queuedNote:"This username is queued: the background scan runs every two minutes and keeps paging backwards until both feeds reach the first post, even with this page closed.",
    scanProgress:"Scan progress", feedComplete:"complete", feedScanning:"scanning", feedStopped:"stopped, will resume", foundLabel:"found",
    searchingPanel:"Reading the newest posts first, then paging backwards through main posts, replies and quotes.",
    searchingSlow:"The free source is slow right now. This username joins the background scan queue, which runs every two minutes even if you leave this page; the result updates here when it lands.",
    headerNote:"Independent community stats",
    cardCert:"Certificate of counted TapeOut posts", cardBest:"Most viewed counted post",
    downloaded:"Card downloaded as a PNG. Attach it to your X post.",
    invalidLinks:"lines were not X post links", alreadyCounted:"Those posts were already counted, so nothing changed.",
    loadingData:"Loading the latest counted totals…",
    dataError:"The latest totals could not be loaded. Showing what is already on this page.",
    retryLoad:"Load again", copyFallback:"Copy did not work here. Select this text and copy it:",
    requestInvalid:"Enter a valid X username first: letters, numbers and underscores only, up to 15 characters.",
    noCountedYet:"No counted posts yet. Likely posts below are waiting for your choice.", pasteField:"Post links to add, one per line",
    likelyFoundLine:"{n} likely TapeOut post found · {views} views · {likes} likes · {comments} comments if included. Not counted yet: choose Include below and it joins every total, the chart and the card.",
    cooldown:"Refreshed recently. Please wait a few minutes before refreshing again.",
    cachedNote:"The live scan failed just now, showing the last saved result.",
    repliesCheckFailed:"Newest main posts were checked, but the newest replies check failed just now. It will retry in the background.",
    skippedLinks:"links over the 100 link limit were not read, paste them again in a second batch",
    showMoreAccounts:"Show more accounts", likelyWaiting:"likely posts are waiting below, not in these totals yet",
    duplicateLinks:"duplicate links ignored", refreshedLinks:"already counted, metrics refreshed",
    communityError:"Community posts and tracking requests could not be loaded.",
    decisionsError:"Saved likely-post choices could not be loaded, so totals may not include them yet.",
    saving:"Saving…", saveFailed:"That could not be saved just now. Nothing changed. Try again in a moment.",
    languageLabel:"Language", viewsPerDay:"Views by day",
    officialSite:"TapeOut official site: tapeout.net",
    loadingProfile:"Loading this account's counted posts…",
    firstLook:"First look: newest posts with listing numbers, labelled partial. Exact post-page numbers and article-only posts, then older history follow in the background and update this page.",
    exactUpdating:"Exact numbers updating in the background…",
    newestSeenShort:"newest seen",
    requestTrackingSub:"Queue an account and the background scan will work through its whole history.",
    avgShort:"avg views", preparingCard:"Preparing the card…", copying:"Copying…",
    seedExtraNote:"Includes {n} hand-checked starter posts the scan has not reached yet.",
    pasteOne:"1 post link detected", pasteMany:"{n} post links detected", pasteCap:". Only the first 100 will be read now; paste the rest in a second batch.", waitingTop:"The listing source has not served the newest posts yet. This stays Partial and retries in the background; paste a newer post link below to count it now.",
    totalsPartial:"Partial totals: scans are still paging backwards, so these numbers will grow.",
    totalsLifetime:"Every listed account is lifetime complete.",
    scannedTotal:"{n} posts scanned in all", partialAccounts:"{n} of {total} accounts Partial",
    clearFilter:"Clear filter", searchThisName:"Search @{name}",
    countedFound:"{counted} counted + {likely} likely = {found} found",
    likelyExplain:"Weak signals only, so these stay out of the totals until you include them. Including one moves every total, the chart and the card at once.",
    likelyWaitingCount:"{n} waiting", likelyIncludedCount:"{n} included",
    chartShare:"{n}%", chartShareNote:"percent of counted views", clearPostSearch:"Clear post search",
    pasteInvalidPreview:"{n} lines are not X post links and will be skipped",
    pasteDuplicatePreview:"{n} duplicate links will be ignored",
    manualFieldError:"Check the {field} field and try again.",
    trackingAlready:"That username is already queued for tracking.",
    methodLead:"Three things to know: totals are Partial until both feeds finish, weak signals wait in Likely, and a lagging source is named instead of guessed around.",
    sprintNote:"Release sprint until before 08:00 Dhaka on Dec 29, 2026: new discovery intake is frozen, the whole scan budget goes to counted Partial accounts only, history-complete accounts whose stale newest end is due a recheck interleave one in twelve with incomplete histories nearest their finish and the bench holds that order for the whole scan run so a refresh cannot seat another stale place first and a late pick keeps its bench place instead of yielding to an account whose newest end is not due, because its history batch is already capped by the time left, the stale accounts closest to the freshness line first, a stale account rechecks every two hours while its older newest end is inside fourteen days and then every four, eight or twenty-four hours the longer that feed stays quiet, quiet feeds and failed newest-replies checks wait out their interval before retrying, incomplete histories nearest their finish take a longer batch, a history within about six thousand posts of its total already holding both newest ends fresh takes the longest finish batch and retries a feed stopped on a timeout or a source 502 after one schedule cycle instead of sitting out the full failure backoff, and one that just stopped that way orders about twenty-four hundred posts further back for seventy-five minutes so the next fresh tier pages instead of the same head retrying every run, and those fresh-end histories order ahead of stale end histories up to about sixty-one hundred posts nearer their finish, while a stale end still inside fourteen days orders only about sixteen hundred posts further back so a near-complete history close to the freshness line can finish and take the closest-stale recheck cycle, and a fresh-end history whose older newest end already sits six or seven days back orders nearer still so its history can land before that end goes stale, and a finish batch waits longer for a slow page inside its own budget instead of stopping the feed on the old page cap, even when it starts late in a run with its budget capped by the time left, and if its first page still stops on a timeout or a source 502 it pages the other incomplete feed inside the same budget instead of ending the job with nothing advanced, exact-number refreshes on old history posts are capped so judgement reads and paging keep the budget, and each scan run patches the accounts it changed into the stored board so totals stay run-fresh, the usual floors and caps stand down, Lifetime complete accounts are not rechecked except those near the freshness boundary, whose older newest end sits six or seven days back and who keep the two-hour recheck cycle so a newer post is caught before the label lapses, and a complete account whose recheck stopped on a timeout or a source 502 waits thirty minutes before its next recheck place so one failing account cannot take the boundary recheck places run after run, and found-zero, likely-only and waiting background work pauses. Searching a username still works at once and Partial labels stay honest.",
    methodScanTitle:"Search and the lifetime scan", methodCountsTitle:"What counts",
    methodPartialTitle:"Partial, lifetime and gaps", methodLagTitle:"When the source lags",
    methodDatesTitle:"Dates and changing numbers",
    methodDetailSummary:"Read the full Partial and lifetime rules",
    signalsDetailSummary:"Read every confirmed and likely signal",
    countedRange:"counted posts", countedRangeOne:"counted post", scanReached:"scan reached", newestSeenLabel:"newest seen",
    feedState:"state", feedScanned:"scanned", feedOldest:"oldest", feedNewest:"newest",
    shareCaption:"Rank #{rank} by views · {count} counted posts · {range} · {scanned} scanned · {state}",
    shareCaptionOne:"Rank #{rank} by views · {count} counted post · {range} · {scanned} scanned · {state}",
    boardSummary:"{accounts} accounts · {partial} Partial",
    heroFacts:"Main posts, replies and quotes · newest to oldest",
    heroFacts2:"Partial until both feeds finish",
    backToTop:"Back to search",
    rankOf:"of {n} accounts", boardTotals:"{posts} counted posts · {views} views · {scanned} scanned",
    chartCaption:"{count} counted posts · {range} · {state}",
    chartCaptionOne:"{count} counted post · {range} · {state}",
    statCaption:"{count} counted posts · {scanned} scanned · {state}",
    statCaptionOne:"{count} counted post · {scanned} scanned · {state}",
    pasteAccounts:"for {names}", communityShowing:"Showing the newest {shown} of {total} community-added posts.",
    requestsShowing:"{total} requests saved, newest first:", requestsShowingOne:"1 request saved, newest first:", scanReachedOldest:"reached back to",
    methodLedger:[["Partial","Both feeds have not finished, or the newest end is stale. Totals will grow."],
      ["Likely","Weak signals only. Left out of every total until you include them."],
      ["Lifetime complete","Main posts and replies both scanned to the first post, and both newest ends current within a week."]],
  },
  zh: {
    tagline:"每个账号到底发了多少 TapeOut 帖子？",
    sub:"输入任何公开 X 用户名。我们从最新到最早扫描其主帖、回复和引用帖，留下所有与 TapeOut 有关的内容，汇总浏览、点赞和评论。总计会随终身扫描向更早翻页而增长，关闭本页后后台也会继续。",
    searchLabel:"X 用户名", placeholder:"@用户名", search:"搜索",
    tracked:"已计入的 TapeOut 帖子", trackedOne:"已计入的 TapeOut 帖子", trackedOnly:"仅限已计入帖子", views:"浏览", likes:"点赞", comments:"评论",
    reposts:"转发", posts:"帖子", postOne:"帖子", avg:"平均每帖浏览", engagement:"点赞+评论+转发", engagementShort:"互动",
    leaderboard:"排行榜", bestPost:"浏览量最高的帖子", viewPost:"在 X 打开",
    viewsPerPost:"每帖浏览量", allPosts:"已计入帖子", rank:"排名",
    download:"下载卡片（PNG）", copyText:"复制分享文案", copied:"已复制。粘贴到 X 并附上卡片即可。",
    shareCard:"分享卡片", shareSub:"1600 × 900 PNG，带显示日期和扫描状态的印章，数字与本页一致。",
    notTracked:"暂无已计入的 TapeOut 帖子",
    notTrackedSub:"可能是扫描未找到，也可能该账号尚未扫描。可以申请追踪，或在下方粘贴帖子链接，立即计入。",
    emptyAccountSub:"该账号尚未发帖，因此暂无可计入的内容。后台会复查最新一端，第一条 TapeOut 帖子出现后会显示在这里。",
    requestTracking:"申请追踪", requestBtn:"保存申请", requested:"申请已保存，谢谢。",
    addPost:"手动添加帖子", addPostSub:"仅在上方粘贴链接不起作用时需要。只需输入用户名和帖子链接：保存前会从帖子本身核实作者、日期、标题和数据。手动添加的帖子单独列出，绝不改变已计入总计。",
    username:"用户名", postUrl:"X 帖子链接", date:"日期", title:"帖子标题", addBtn:"添加帖子",
    added:"已添加在下方，未计入总计。",
    community:"社区添加", notVerified:"链接已核实", communityTotals:"社区添加（单独列出）",
    methodology:"计数方式",
    methodBody:[
      "搜索适用于任何公开 X 用户名，并将该账号加入终身扫描队列。第一次查看通过免费公开列表来源读取最新帖子，通常几秒内就能看到结果，并标注为部分及已扫描数量；免费来源缓慢时可能需要更久或暂时失败，用户名无论如何都会留在后台扫描队列中。之后扫描从最新向最早翻页，在主帖（含引用帖）和回复之间交替，直到两个列表都到达账号的第一帖。帖子数千的账号可能需要数小时，即使关闭本页，后台也会每两分钟继续。过一段时间再次搜索、主页上的刷新按钮以及后台定时检查会重读最新帖子，让当前帖子出现。定时检查何时轮到某个账号，取决于排队账号的数量。",
      "与 TapeOut 有关的帖子才计入：正文、话题、文章标题、文章内的代码块、链接和媒体链接、引用帖（无论嵌套多深）、文章内嵌入的帖子、提及、链接、链接预览卡片、投票选项、直播标题或开播所用的客户端、帖子所在的社区、帖子的译文或翻译提供方、外部视频链接或缩略图、发帖所用的客户端或图片说明中提到 TapeOut 或其生态，如 $BEM、TapeCode、TapeHub、DeWEB。TapeOut 帖子串中的回复也计入，包括被引用的这类回复，即使回复本身没有关键词。转发他人的帖子永不计入。NAND、Behemoth、COIN-OP 这类弱或通用信号只标为可能相关，在你选择计入前不进入总计。当列表页面本身在引用帖、图片说明、链接或其预览卡片中显示信号时，该帖从首次查看起就以列表数字计入，不必等待精确帖子读取，也不会随扫描翻页而消失；页面无法应答而列表订阅源显示信号时同样计入，精确数字由之后的检查补齐；仅引用或回复生态账号、分享其直播或视频、在其创建或管理的社区发帖、信号仅出现在帖子的社区笔记中、或信号仅出现在被引用、被回复账号，或所分享直播、视频、社区背后账号的显示名称或个人资料（包括其资料链接、注明的所在地和账号来源）中，仍只标为可能相关。",
      "在主帖和回复都扫到最早之前，所有总计都标注为部分。部分的意思是：这是目前找到的，不是账号的全部历史。每个账号都标注已扫描数量（来源报告账号帖子总数时，还标注总数）、扫描到达的日期和最后更新时间。距离总数约一个批次以内的账号会在其类别内优先扫描，让历史逐个完成，而不是同时摊薄到每个账号。距离总数约一个批次以内的常规账号，即使其最新一端也已到复查时间，仍会先占其间隔历史名额，因为复查队列在所有类别中按逾期最久优先，会让一段可完成的历史排在逾期远更久的账号之后；其最新一端会在历史扫完后复查。在浅层历史类别内，已有计入帖子的账号排在找到的帖子全是可能相关的账号之前，并且每轮后台扫描的第一波有一个轮换名额，依次给常规历史、历史已扫完账号的复查、仅可能相关的账号或尚未找到任何帖子的账号，让这些类别都不必排在整个浅层队列之后，第一条计入帖子也有机会出现；其中仅可能相关的名额先给距离完成约一个批次以内的账号，尚未找到任何帖子的名额也一样。浅层队列仍超过其斜坡顶部时，每轮后台扫描靠后还有第二个仅可能相关名额，在第二个等待账号首次扫描和第二个尚未找到任何帖子的任务之后，让规模大得多的仅可能相关类别不必只等每轮一个名额。浅层队列仍超过其斜坡顶部时，第三次复查之后还有第四次复查，给规模大得多的未完成队列，其最新一端超过复查间隔最久，在两个历史已扫完账号的复查落地之后。浅层队列仍超过其斜坡顶部时，第三个尚未找到任何帖子的名额和第三个仅可能相关名额之后还有第五次复查，给同一个逾期未完成队列，因为每轮四次复查轮完到期账号仍慢于其复查间隔。浅层队列仍超过其斜坡顶部时，更靠后还有第三个尚未找到任何帖子的名额，在第四次复查之后，因为该类别等待历史批次最久，而那里的一个批次可以完成一段小历史，或让其第一条计入帖子出现。浅层队列仍超过其斜坡顶部时，其后还有第三个仅可能相关名额，因为该浅层历史类别比已计入的类别大得多，等待历史批次也更久。浅层队列仍超过其斜坡顶部时，第五次复查之后还有第四个尚未找到任何帖子的名额，因为该类别等待历史批次仍最久，而那里的一个批次可以完成一段小历史，或让其第一条计入帖子出现。浅层队列仍超过其斜坡顶部时，其后还有第四个仅可能相关名额，因为那是最大的浅层历史类别，每轮三个名额轮完它仍慢于暂停模式允许的速度，第一条计入帖子可能深藏在未扫描的历史里。浅层队列仍超过其斜坡顶部时，其后还有第四个常规名额，因为常规历史是唯一仍只有每轮三个名额的类别，其可完成的尾部排在已计入的浅层轮换之后。浅层队列仍超过其斜坡顶部时，第四个常规名额之后还有第六次复查，给逾期未完成队列，因为每轮五次复查轮完到期账号仍慢于其复查间隔，而每个历史类别现在每轮都有四个名额。浅层队列仍超过其斜坡顶部时，第六次复查之后还有第五个尚未找到任何帖子名额，因为该类别等待历史批次的时间仍最长，而那里的一个批次可以完成一段小历史，或让其第一条计入帖子出现。当数百个等待账号排队等第一次扫描时，每轮后台扫描靠后的一个名额会在第一批间隔历史名额落地后给另一个等待账号，排在第二个尚未找到任何帖子、仅可能相关和复查名额之前，让新创作者加入，而不是排在整个队列之后。仍有数百个账号等待时，其后还有第三个等待名额，排在更靠后的尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮两次首次扫描会让被提及的创作者大半天都未被扫描。仍有数百个账号等待时，其后还有第四个等待名额，排在更靠后的尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮三次首次扫描仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者会在发现来源继续加入新名字时一直未被扫描。仍有数百个账号等待时，其后还有第五个等待名额，排在更靠后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮四次首次扫描仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者会在发现来源继续加入新名字时一直未被扫描。仍有数百个账号等待时，其后还有第六个等待名额，排在更靠后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮五次首次扫描仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者会在发现来源继续加入新名字时一直未被扫描。仍有数百个账号等待时，其后还有第七个等待名额，排在更靠后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮六次首次扫描仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者会在发现来源继续加入新名字时一直未被扫描。仍有数百个账号等待时，其后还有第八个等待名额，排在更靠后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮七次首次扫描仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者会在发现来源继续加入新名字时一直未被扫描；它在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。仍有数百个账号等待时，其后还有第九个等待名额，排在更靠后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮八次首次扫描仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者会在发现来源继续加入新名字时一直未被扫描；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。仍有数百个账号等待时，其后还有第十个等待名额，排在更靠后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮九次首次扫描仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者会在发现来源继续加入新名字时一直未被扫描；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。仍有数百个账号等待时，其后还有第十一个等待名额，排在更靠后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮十次首次扫描仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者会在发现来源继续加入新名字时一直未被扫描；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。仍有数百个账号等待时，其后还有第十二个等待名额，排在更靠后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮十一次首次扫描仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者会在发现来源继续加入新名字时一直未被扫描；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。仍有数百个账号等待时，其后还有第十三个等待名额，排在更靠后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮十二次首次扫描仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者会在发现来源继续加入新名字时一直未被扫描；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。仍有数百个账号等待时，其后还有第十四个等待名额，排在更靠后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮十三次首次扫描仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者会在发现来源继续加入新名字时一直未被扫描；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。仍有数百个账号等待时，其后还有第十五个等待名额，排在更靠后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮十四次首次扫描仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者会在发现来源继续加入新名字时一直未被扫描；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。仍有数百个账号等待时，其后还有第十六个等待名额，排在更靠后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮十五次首次扫描仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者会在发现来源继续加入新名字时一直未被扫描；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。仍有数百个账号等待时，其后还有第十七个等待名额，排在更靠后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮十六次首次扫描仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者会在发现来源继续加入新名字时一直未被扫描；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第五个尚未找到任何帖子名额之后还有第五个仅可能相关名额，因为那是最大的浅层历史类别，每轮四个名额轮完它仍慢于暂停模式允许的速度，第一条计入帖子可能深藏在未扫描的历史里。浅层队列仍超过其斜坡顶部时，第五个仅可能相关名额之后还有第五个常规名额，因为常规历史是唯一仍只有每轮四个名额的类别，其可完成的尾部排在已计入的浅层轮换之后。浅层队列仍超过其斜坡顶部时，第五个常规名额之后还有第七次复查，给逾期未完成队列，因为每轮六次复查轮完到期账号仍慢于其复查间隔，而每个历史类别现在每轮都有五个名额。浅层队列仍超过其斜坡顶部时，第七次复查之后还有第六个尚未找到任何帖子名额，因为该类别等待历史批次的时间仍最长，而那里的一个批次可以完成一段小历史，或让其第一条计入帖子出现。浅层队列仍超过其斜坡顶部时，第六个尚未找到任何帖子名额之后还有第六个仅可能相关名额，因为那是最大的浅层历史类别，每轮五个名额轮完它仍慢于暂停模式允许的速度，第一条计入帖子可能深藏在未扫描的历史里。浅层队列仍超过其斜坡顶部时，第六个仅可能相关名额之后还有第六个常规名额，因为常规历史是唯一仍只有每轮五个名额的类别，其可完成的尾部排在已计入的浅层轮换之后。浅层队列仍超过其斜坡顶部时，第六个常规名额之后还有第八次复查，给逾期未完成队列，因为每轮七次复查轮完到期账号仍慢于其复查间隔，而每个历史类别现在每轮都有六个名额。浅层队列仍超过其斜坡顶部时，第八次复查之后还有第七个尚未找到任何帖子名额，因为该类别等待历史批次的时间仍最长，而那里的一个批次可以完成一段小历史，或让其第一条计入帖子出现。浅层队列仍超过其斜坡顶部时，第七个尚未找到任何帖子名额之后还有第七个仅可能相关名额，因为那是最大的浅层历史类别，每轮六个名额轮完它仍慢于暂停模式允许的速度，第一条计入帖子可能深藏在未扫描的历史里。浅层队列仍超过其斜坡顶部时，第七个仅可能相关名额之后还有第七个常规名额，因为常规历史是唯一仍只有每轮六个名额的类别，其可完成的尾部排在已计入的浅层轮换之后；它在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第七个常规名额之后还有第九次复查，给逾期未完成队列，因为每轮八次复查轮完到期账号仍慢于其复查间隔，而每个历史类别现在每轮都有七个名额；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第九次复查之后还有第八个尚未找到任何帖子名额，因为该类别等待历史批次的时间仍最长，而那里的一个批次可以完成一段小历史，或让其第一条计入帖子出现；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第八个尚未找到任何帖子名额之后还有第八个仅可能相关名额，因为那是最大的浅层历史类别，每轮七个名额轮完它仍慢于暂停模式允许的速度，第一条计入帖子可能深藏在未扫描的历史里；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第八个仅可能相关名额之后还有第八个常规名额，因为常规历史是唯一仍只有每轮七个名额的类别，其可完成的尾部排在已计入的浅层轮换之后；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第八个常规名额之后还有第十次复查，给逾期未完成队列，因为每轮九次复查轮完到期账号仍慢于其复查间隔，而每个历史类别现在每轮都有八个名额；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十次复查之后还有第九个未发现任何帖子的名额，因为该类别等一个历史批次的时间仍最长，而那里的一个批次可以完成一小段历史或让其第一条计入帖子浮现；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第九个未发现任何帖子的名额之后还有第九个仅可能相关名额，因为那是最大的浅层历史类别，每轮八个名额轮完它仍慢于暂停模式允许的速度，第一条计入帖子可能深藏在未扫描的历史里；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第九个仅可能相关名额之后还有第九个常规名额，因为常规历史是唯一仍只有每轮八个名额的类别，其可完成的尾部排在已计入的浅层轮换之后；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第九个常规名额之后还有第十一次复查，给逾期未完成队列，因为每轮十次复查轮完到期账号仍慢于其复查间隔，而每个历史类别现在每轮都有九个名额；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十一次复查之后还有第十个未发现任何帖子的名额，因为该类别等一个历史批次的时间仍最长，而那里的一个批次可以完成一小段历史或让其第一条计入帖子浮现；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十个未发现任何帖子的名额之后还有第十个仅可能相关名额，因为那是最大的浅层历史类别，每轮九个名额轮完它仍慢于暂停模式允许的速度，第一条计入帖子可能深藏在未扫描的历史里；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十个仅可能相关名额之后还有第十个常规名额，因为常规历史是唯一仍只有每轮九个名额的类别，其可完成的尾部排在已计入的浅层轮换之后；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十个常规名额之后还有第十二次复查，给逾期未完成队列，因为每轮十一次复查轮完到期账号仍慢于其复查间隔，而每个历史类别现在每轮都有十个名额；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十二次复查之后还有第十一个未发现任何帖子的名额，因为该类别等一个历史批次的时间仍最长，而那里的一个批次可以完成一小段历史或让其第一条计入帖子浮现；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十一个未发现任何帖子的名额之后还有第十一个仅可能相关名额，因为那是最大的浅层历史类别，每轮十个名额轮完它仍慢于暂停模式允许的速度，第一条计入帖子可能深藏在未扫描的历史里；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十一个仅可能相关名额之后还有第十一个常规名额，因为常规历史是唯一仍只有每轮十个名额的类别，其可完成的尾部排在已计入的浅层轮换之后；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十一个常规名额之后还有第十三次复查，给逾期未完成队列，因为每轮十二次复查轮完到期账号仍慢于其复查间隔，而每个历史类别现在每轮都有十一个名额；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十三次复查之后还有第十二个未发现任何帖子的名额，因为该类别等一个历史批次的时间仍最长，而那里的一个批次可以完成一小段历史或让其第一条计入帖子浮现；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十二个未发现任何帖子的名额之后还有第十二个仅可能相关名额，因为那是最大的浅层历史类别，每轮十一个名额轮完它仍慢于暂停模式允许的速度，第一条计入帖子可能深藏在未扫描的历史里；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十二个仅可能相关名额之后还有第十二个常规名额，因为常规历史是唯一仍只有每轮十一个名额的类别，其可完成的尾部排在已计入的浅层轮换之后；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十二个常规名额之后还有第十四次复查，给逾期未完成队列，因为每轮十三次复查轮完到期账号仍慢于其复查间隔，而每个历史类别现在每轮都有十二个名额；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十四次复查之后还有第十三个尚未找到任何帖子名额，因为该类别等待历史批次的时间仍最长，而那里的一个批次可以完成一段小历史，或让其第一条计入帖子出现；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十三个尚未找到任何帖子名额之后还有第十三个仅可能相关名额，因为那是最大的浅层历史类别，每轮十二个名额轮完它仍慢于暂停模式允许的速度，第一条计入帖子可能深藏在未扫描的历史里；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十三个仅可能相关名额之后还有第十三个常规名额，因为常规历史是唯一仍只有每轮十二个名额的类别，其可完成的尾部排在已计入的浅层轮换之后；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十三个常规名额之后还有第十五次复查，给逾期未完成队列，因为每轮十四次复查轮完到期账号仍慢于其复查间隔，而每个历史类别现在每轮都有十三个名额；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十五次复查之后还有第十四个尚未找到任何帖子名额，因为该类别仍是等待时间最长的历史类别，每轮十三个名额轮完它仍慢于暂停模式允许的速度，而那里的一个批次可以完成一段小历史，或让其第一条计入帖子出现；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十四个尚未找到任何帖子名额之后还有第十四个仅可能相关名额，因为那是最大的浅层历史类别，每轮十三个名额轮完它仍慢于暂停模式允许的速度，第一条计入帖子可能深藏在未扫描的历史里；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十四个仅可能相关名额之后还有第十四个常规名额，因为常规历史是唯一仍只有每轮十三个名额的类别，其可完成的尾部排在已计入的浅层轮换之后；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十四个常规名额之后还有第十六次复查，给逾期未完成队列，因为每轮十五次复查轮完到期账号仍慢于其复查间隔，而每个历史类别现在每轮都有十四个名额；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十六次复查之后还有第十五个尚未找到任何帖子名额，因为该类别仍是等待时间最长的历史类别，每轮十四个名额轮完它仍慢于暂停模式允许的速度，而那里的一个批次可以完成一段小历史，或让其第一条计入帖子出现；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十五个尚未找到任何帖子名额之后还有第十五个仅可能相关名额，因为那是最大的浅层历史类别，每轮十四个名额轮完它仍慢于暂停模式允许的速度，第一条计入帖子可能深藏在未扫描的历史里；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十五个仅可能相关名额之后还有第十五个常规名额，因为常规历史是唯一仍只有每轮十四个名额的类别，其可完成的尾部排在已计入的浅层轮换之后；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十五个常规名额之后还有第十七次复查，给逾期未完成队列，因为每轮十六次复查轮完到期账号仍慢于其复查间隔，而其他每个类别现在每轮都有十五个名额；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十七次复查之后还有第十六个尚未找到任何帖子名额，因为该类别仍是等待时间最长的历史类别，每轮十五个名额轮完它仍慢于暂停模式允许的速度，而那里的一个批次可以完成一段小历史，或让其第一条计入帖子出现；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十六个尚未找到任何帖子名额之后还有第十六个仅可能相关名额，因为那是最大的浅层历史类别，每轮十五个名额轮完它仍慢于暂停模式允许的速度，第一条计入帖子可能深藏在未扫描的历史里；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十六个仅可能相关名额之后还有第十六个常规名额，因为常规历史是唯一仍只有每轮十五个名额的类别，其可完成的尾部排在已计入的浅层轮换之后；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十六个常规名额之后还有第十八次复查，给逾期未完成队列，因为每轮十七次复查轮完到期账号仍慢于其复查间隔，而其他每个类别现在每轮都有十六个名额；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十八次复查之后还有第十七个仅可能相关名额，因为那是最大的浅层历史类别，每轮十六个名额轮完它仍慢于暂停模式允许的速度，第一条计入帖子可能深藏在未扫描的历史里；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十七个仅可能相关名额之后还有第十七个常规名额，因为常规历史现在是等待最久的类别，每轮十六个名额轮完它仍慢于暂停模式允许的速度，其可完成的尾部排在已计入的浅层轮换之后；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十七个常规名额之后还有第十九次复查，给逾期未完成队列，因为每轮十八次复查轮完到期账号仍慢于其复查间隔；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十九次复查之后还有第十七个尚未找到任何帖子名额，因为那是唯一仍只有每轮十六个名额的类别，等待、仅可能相关和常规每轮各有十七个，而那里的一个批次可以完成一段小历史，或让其第一条计入帖子出现；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十七个尚未找到任何帖子名额之后还有第十八个仅可能相关名额，因为那仍是最大的浅层历史类别，每轮十七个名额轮完它仍慢于暂停模式允许的速度，第一条计入帖子可能深藏在未扫描的历史里；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十八个仅可能相关名额之后还有第十八个常规名额，因为常规历史现在是等待最久的类别，每轮十七个名额轮完它仍慢于暂停模式允许的速度，其可完成的尾部排在已计入的浅层轮换之后；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十八个常规名额之后还有第二十次复查，给逾期未完成队列，因为每轮十九次复查轮完到期账号仍慢于其复查间隔；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。第十七个等待名额之后还有第十八个等待名额，因为仍有数百个账号在等待，它排在之后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮十七次首次查看仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者因此仍未被扫描，而发现机制还在继续排入更多账号；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。第二十次复查之后还有第十八个尚未找到任何帖子的名额，因为浅层队列仍超过其斜坡顶部，而该类别是唯一仍为每轮十七个名额的类别，等待、仅可能相关和常规类别各有十八个名额，那里的一批扫描可以完成一段较短的历史或浮现其第一篇已计入帖子；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十八个尚未找到任何帖子名额之后还有第十九个仅可能相关名额，因为那仍是最大的浅层历史类别，每轮十八个名额轮完它仍慢于暂停模式允许的速度，第一条计入帖子可能深藏在未扫描的历史里；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十九个仅可能相关名额之后还有第十九个常规名额，因为常规历史现在是等待最久的类别，每轮十八个名额轮完它仍慢于暂停模式允许的速度，其可完成的尾部排在已计入的浅层轮换之后；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第十九个常规名额之后还有第二十一次复查，给逾期未完成队列，因为每轮二十次复查轮完到期账号仍慢于其复查间隔；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。第二十一次复查之后还有第十九个等待名额，因为仍有数百个账号在等待，它排在之后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮十八次首次查看仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者因此仍未被扫描，而发现机制还在继续排入更多账号；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。第二十一次复查之后还有第十九个尚未找到任何帖子名额，因为浅层队列仍超过其斜坡顶部，而该类别是唯一仍为每轮十八个名额的类别，等待、仅可能相关和常规类别各有十九个名额，那里的一批扫描可以完成一段较短的历史或浮现其第一篇已计入帖子；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。第十九个尚未找到任何帖子名额之后还有第二十个仅可能相关名额，因为浅层队列仍超过其斜坡顶部，而仅可能相关类别再次成为最大的浅层类别，每轮十九个名额轮完它的速度仍慢于暂停模式允许的速度，第一篇已计入帖子因此可能深埋在未扫描的历史里；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。第二十个仅可能相关名额之后还有第二十个常规名额，因为浅层队列仍超过其斜坡顶部，而常规历史现在是最陈旧的类别，每轮十九个名额轮完它的速度仍慢于暂停模式允许的速度，其可完成的尾部排在已计入的浅层轮换之后；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第二十个常规名额之后还有第二十二次复查，给逾期未完成队列，因为每轮二十一次复查轮完到期账号仍慢于其复查间隔；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。第二十二次复查之后还有第二十个等待名额，因为仍有数百个账号在等待，它排在之后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮十九次首次查看仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者因此仍未被扫描，而发现机制还在继续排入更多账号；它同样在同一轮预算内替代一个自然的已计入浅层批次，因此不增加来源负载。第二十二次复查之后还有第二十个尚未找到任何帖子名额，因为浅层队列仍超过其斜坡顶部，而该类别是唯一仍为每轮十九个名额的类别，等待、仅可能相关和常规类别各有二十个名额，那里的一批扫描可以完成一段较短的历史或浮现其第一篇已计入帖子；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第二十个尚未找到任何帖子名额之后还有第二十一个仅可能相关名额，因为浅层队列仍超过其斜坡顶部，而仅可能相关类别再次成为最大的深度类别，每轮二十个名额轮完它的速度仍慢于暂停模式允许的速度，第一篇已计入帖子因此可能深埋在未扫描的历史里；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第二十一个仅可能相关名额之后还有第二十一个常规名额，因为浅层队列仍超过其斜坡顶部，而常规历史现在是最陈旧的类别，每轮二十个名额轮完它的速度仍慢于暂停模式允许的速度，其可完成的尾部排在已计入的浅层轮换之后；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第二十一个常规名额之后还有第二十三次复查，给逾期未完成队列，因为每轮二十二次复查轮完到期账号仍慢于其复查间隔；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第二十三次复查之后还有第二十一个等待名额，因为仍有数百个账号在等待，它排在之后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮二十次首次查看仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者因此仍未被扫描，而发现机制还在继续排入更多账号；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第二十三次复查之后还有第二十一个尚未找到任何帖子名额，因为浅层队列仍超过其斜坡顶部，而该类别是唯一仍为每轮二十个名额的类别，等待、仅可能相关和常规类别各有二十一个名额，那里的一批扫描可以完成一段较短的历史或浮现其第一篇已计入帖子；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第二十一个尚未找到任何帖子名额之后还有第二十二个仅可能相关名额，因为浅层队列仍超过其斜坡顶部，而仅可能相关类别仍是最大的深度类别，每轮二十一个名额轮完它的速度仍慢于暂停模式允许的速度，第一篇已计入帖子因此可能深埋在未扫描的历史里；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第二十二个仅可能相关名额之后还有第二十二个常规名额，因为浅层队列仍超过其斜坡顶部，而常规历史现在是最陈旧的类别，每轮二十一个名额轮完它的速度仍慢于暂停模式允许的速度；当没有常规账号距其总帖数约一个批次以内时，替补席改为携带最陈旧的符合历史扫描条件的常规账号，使常规名额仍有可选账号，它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。浅层队列仍超过其斜坡顶部时，第二十二个常规名额之后还有第二十四次复查，给逾期未完成队列，因为每轮二十三次复查轮完到期账号仍慢于其复查间隔；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第二十四次复查之后还有第二十二个等待名额，因为仍有数百个账号在等待，它排在之后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为每轮二十一次首次查看仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者因此仍未被扫描，而发现机制还在继续排入更多账号；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第二十二个常规名额、第二十二个仅可能相关名额和第二十四次复查之后，在没有等待查看待处理时，还有第二十二个尚未找到任何帖子名额，因为浅层队列仍超过其斜坡顶部，而该类别是唯一仍为每轮二十一个名额的类别，等待、仅可能相关和常规类别各有二十二个名额，复查有二十四个名额，那里的一批扫描可以完成一段较短的历史或浮现其第一篇已计入帖子；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第二十二个常规名额、第二十二个尚未找到任何帖子名额和第二十四次复查之后，在没有等待查看待处理时，还有第二十三个仅可能相关名额，因为浅层队列仍超过其斜坡顶部，而仅可能相关类别再次成为最大的深度类别，每轮二十二个名额轮完它的速度仍慢于暂停模式允许的速度，第一篇已计入帖子因此可能深埋在未扫描的历史里；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第二十三个仅可能相关名额、第二十二个尚未找到任何帖子名额和第二十四次复查之后，在没有等待查看待处理时，还有第二十三个常规名额，因为浅层队列仍超过其斜坡顶部，而常规历史现在是最陈旧的类别，每轮二十二个名额轮完它的速度仍慢于暂停模式允许的速度；当没有常规账号距其总帖数约一个批次以内时，替补席改为携带最陈旧的符合历史扫描条件的常规账号，使常规名额仍有可选账号，它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第五十个任务之后、第二十二个等待名额之后还有第二十三个等待名额，排在之后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为仍有数百个账号在等待，而等待和尚未找到任何帖子是唯一仍为每轮二十二个名额的类别，仅可能相关和常规各有二十三个名额，复查有二十四个名额，且等待队列是两者中更陈旧的，所以每轮二十二次首次查看仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者因此仍未被扫描，而发现机制还在继续排入更多账号；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第九十三个任务之后、第二十三个常规名额、第二十三个仅可能相关名额和第二十四次复查之后，在没有等待查看待处理时，还有第二十三个尚未找到任何帖子名额，因为浅层队列仍超过其斜坡顶部，而该类别是唯一仍为每轮二十二个名额的类别，等待、仅可能相关和常规各有二十三个名额，复查有二十四个名额，那里的一批扫描可以完成一段较短的历史或浮现其第一篇已计入帖子；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第九十五个任务之后、第二十三个常规名额、第二十三个尚未找到任何帖子名额和第二十四次复查之后，在没有等待查看待处理时，还有第二十四个仅可能相关名额，因为浅层队列仍超过其斜坡顶部，而等待、尚未找到任何帖子、仅可能相关和常规各有二十三个名额，复查有二十四个名额，且仅可能相关仍是最大的深度类别，所以每轮二十三个名额仍无法在暂停模式内轮完它，第一篇已计入帖子可能深藏在未扫描的历史中；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第九十七个任务之后、第二十四个仅可能相关名额、第二十三个尚未找到任何帖子名额和第二十四次复查之后，在没有等待查看待处理时，还有第二十四个常规名额，因为浅层队列仍超过其斜坡顶部，而仅可能相关和复查各有二十四个名额，等待、尚未找到任何帖子和常规各有二十三个名额，且常规历史是二十三个名额类别中规模最大、最久未更新的，所以每轮二十三个名额仍无法在暂停模式内轮完它；当没有常规账号在其总数约一个批次以内时，替补名单改为携带最久未更新的符合历史扫描条件的常规账号，让常规名额保持有可选账号；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第五十二个任务之后、第二十三个等待名额之后还有第二十四个等待名额，排在之后的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为仍有数百个账号在等待，而等待和尚未找到任何帖子是唯一仍为每轮二十三个名额的类别，仅可能相关、常规和复查各有二十四个名额，且等待队列是两者中更陈旧的，所以每轮二十三次首次查看仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者因此仍未被扫描，而发现机制还在继续排入更多账号；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第九十九个任务之后、第二十四个常规名额、第二十四个仅可能相关名额和第二十四次复查之后，在没有等待查看待处理时，还有第二十四个尚未找到任何帖子名额，因为浅层队列仍超过其斜坡顶部，而该类别是唯一仍为每轮二十三个名额的类别，等待、仅可能相关、常规和复查各有二十四个名额，那里的一批扫描可以完成一段较短的历史或浮现其第一篇已计入帖子；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百零一个任务之后、第二十四个常规名额、第二十四个仅可能相关名额和第二十四个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第二十五次复查，因为浅层队列仍超过其斜坡顶部，而此时每个类别每轮各有二十四个名额，复查到期队列再次成为最大的剩余周期，每轮二十四次复查仍无法在其自身间隔内轮完它；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百零三个任务之后、第二十五次复查、第二十四个仅可能相关名额和第二十四个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第二十五个常规名额，因为浅层队列仍超过其斜坡顶部，而此时复查每轮有二十五个名额，常规未完成是仍为二十四个名额的类别中最陈旧的大型已计入类别，其可完成的历史尾部排在整个浅层队列之后；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百零五个任务之后、第二十五个常规名额、第二十五次复查和第二十四个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第二十五个仅可能相关名额，因为浅层队列仍超过其斜坡顶部，而此时复查和常规每轮各有二十五个名额，仅可能相关深度是仍为二十四个名额的类别中最大的，每轮二十四个名额仍比暂停模式允许的速度更慢地轮完它，第一个已计入帖子可能深藏在未扫描的历史中；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百零七个任务之后、第二十五个仅可能相关名额、第二十五个常规名额和第二十五次复查之后，在没有等待查看待处理时，还有第二十五个尚未找到任何帖子名额，因为浅层队列仍超过其斜坡顶部，而此时仅可能相关、常规和复查每轮各有二十五个名额，尚未找到任何帖子的类别是仍为二十四个名额的类别中最陈旧的，其中一百个账号已超过四十八小时未被触及，而那里的一批扫描可以完成一段较小的历史或找出它的第一个已计入帖子；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第五十四个任务之后、第二十四个等待名额之后，在仍有数百个账号等待时，还有第二十五个等待名额，排在后面的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为此时等待是唯一仍为每轮二十四个名额的类别，尚未找到任何帖子、仅可能相关、常规和复查各有二十五个名额，每轮二十四次首次查看仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者仍未被扫描，而发现机制还在不断排入更多账号；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百零九个任务之后、第二十五个常规名额、第二十五个仅可能相关名额和第二十五个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第二十六次复查，因为浅层队列仍超过其斜坡顶部，而此时每个类别每轮各有二十五个名额，复查到期队列再次成为最大的剩余周期，每轮二十五次复查仍无法在其自身间隔内轮完它；第一百一十一个任务之后、第二十六次复查、第二十五个仅可能相关名额和第二十五个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第二十六个常规名额，因为浅层队列仍超过其斜坡顶部，而此时复查每轮有二十六个名额，常规未完成账号是仍为每轮二十五个名额的最大已计入类别中最陈旧的，其可完成尾部排在整个浅层队列之后；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百一十三个任务之后、第二十六个常规名额、第二十六次复查和第二十五个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第二十六个仅可能相关名额，因为浅层队列仍超过其斜坡顶部，而此时复查和常规每轮各有二十六个名额，仅可能相关深度是仍为二十五个名额的类别中最大的，每轮二十五个名额仍比暂停模式允许的速度更慢地轮完它，第一个已计入帖子可能深藏在未扫描的历史中；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百一十五个任务之后、第二十六个仅可能相关名额、第二十六个常规名额和第二十六次复查之后，在没有等待查看待处理时，还有第二十六个尚未找到任何帖子名额，因为浅层队列仍超过其斜坡顶部，而此时仅可能相关、常规和复查每轮各有二十六个名额，尚未找到任何帖子的类别远比唯一另一个仍为二十五个名额的等待类别更陈旧，因此靠前的一批扫描可以完成一段较小的历史或找出它的第一个已计入帖子；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第五十六个任务之后、第二十五个等待名额之后，在仍有数百个账号等待时，还有第二十六个等待名额，排在后面的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为此时等待是唯一仍为每轮二十五个名额的类别，尚未找到任何帖子、仅可能相关、常规和复查各有二十六个名额，每轮二十五次首次查看仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者仍未被扫描，而发现机制还在不断排入更多账号；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百一十七个任务之后、第二十六个常规名额、第二十六个仅可能相关名额和第二十六个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第二十七次复查，因为浅层队列仍超过其斜坡顶部，而此时每个类别每轮各有二十六个名额，复查到期队列再次成为最大的剩余周期，每轮二十六次复查仍无法在其自身间隔内轮完它；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百一十九个任务之后、第二十七次复查、第二十六个仅可能相关名额和第二十六个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第二十七个常规名额，因为浅层队列仍超过其斜坡顶部，而此时复查每轮有二十七个名额，常规未完成账号是仍为每轮二十六个名额的最大已计入类别中最陈旧的，其可完成尾部排在整个浅层队列之后；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百二十一个任务之后、第二十七个常规名额、第二十七次复查和第二十六个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第二十七个仅可能相关名额，因为浅层队列仍超过其斜坡顶部，而此时复查和常规每轮各有二十七个名额，仅可能相关深度是仍为二十六个名额的类别中最大的，每轮二十六个名额仍比暂停模式允许的速度更慢地轮完它，第一个已计入帖子可能深藏在未扫描的历史中；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百二十三个任务之后、第二十七个仅可能相关名额、第二十七个常规名额和第二十七次复查之后，在没有等待查看待处理时，还有第二十七个尚未找到任何帖子名额，因为浅层队列仍超过其斜坡顶部，而此时复查、常规和仅可能相关每轮各有二十七个名额，尚未找到任何帖子的类别远比等待类别陈旧，而等待是另一个仍为二十六个名额的类别，第一个已计入帖子可能深藏在未扫描的历史中；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第五十八个任务之后、第二十六个等待名额之后，在仍有数百个账号等待时，还有第二十七个等待名额，排在后面的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为此时等待是唯一仍为每轮二十六个名额的类别，尚未找到任何帖子、仅可能相关、常规和复查各有二十七个名额，每轮二十六次首次查看仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者仍未被扫描，而发现机制还在不断排入更多账号；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百二十五个任务之后、第二十七个常规名额、第二十七个仅可能相关名额和第二十七个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第二十八次复查，因为浅层队列仍超过其斜坡顶部，而此时每个类别每轮各有二十七个名额，复查到期队列再次成为最大的剩余周期，每轮二十七次复查仍无法在其自身间隔内轮完它；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百二十七个任务之后、第二十八次复查、第二十七个仅可能相关名额和第二十七个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第二十八个常规名额，因为浅层队列仍超过其斜坡顶部，而此时复查每轮有二十八个名额，常规未完成账号是仍为每轮二十七个名额的最大已计入类别中最陈旧的，其可完成尾部排在整个浅层队列之后；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百二十九个任务之后、第二十八个常规名额、第二十八次复查和第二十七个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第二十八个仅可能相关名额，因为浅层队列仍超过其斜坡顶部，而此时复查和常规每轮各有二十八个名额，仅可能相关深度是仍为二十七个名额的类别中最大的，每轮二十七个名额仍比暂停模式允许的速度更慢地轮完它，第一个已计入帖子可能深藏在未扫描的历史中；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百三十一个任务之后、第二十八个仅可能相关名额、第二十八个常规名额和第二十八次复查之后，在没有等待查看待处理时，还有第二十八个尚未找到任何帖子名额，因为浅层队列仍超过其斜坡顶部，而此时仅可能相关、常规和复查每轮各有二十八个名额，尚未找到任何帖子的类别远比等待类别陈旧，而等待是另一个仍为二十七个名额的类别，靠前的一批扫描可以完成一段较小的历史或找出它的第一个已计入帖子；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第六十个任务之后、第二十七个等待名额之后，在仍有数百个账号等待时，还有第二十八个等待名额，排在后面的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为此时等待是唯一仍为每轮二十七个名额的类别，尚未找到任何帖子、仅可能相关、常规和复查各有二十八个名额，每轮二十七次首次查看仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者仍未被扫描，而发现机制还在不断排入更多账号；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百三十三个任务之后、第二十八个常规名额、第二十八个仅可能相关名额和第二十八个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第二十九次复查，因为浅层队列仍超过其斜坡顶部，而此时每个类别每轮各有二十八个名额，复查到期队列再次成为最大的剩余周期，每轮二十八次复查仍无法在其自身间隔内轮完它；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百三十五个任务之后、第二十九次复查、第二十八个仅可能相关名额和第二十八个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第二十九个常规名额，因为浅层队列仍超过其斜坡顶部，而此时复查每轮有二十九个名额，等待、尚未找到任何帖子、仅可能相关和常规各有二十八个名额，常规是仍为二十八个名额的类别中最陈旧的大型已计入类别，在自然排序中排在整个深度队列之后；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百三十七个任务之后、第二十九个常规名额、第二十九次复查和第二十八个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第二十九个仅可能相关名额，因为浅层队列仍超过其斜坡顶部，而此时复查和常规每轮各有二十九个名额，等待、尚未找到任何帖子和仅可能相关各有二十八个名额，仅可能相关是仍为二十八个名额的类别中最大的；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百三十九个任务之后、第二十九个仅可能相关名额、第二十九个常规名额和第二十九次复查之后，在没有等待查看待处理时，还有第二十九个尚未找到任何帖子名额，因为浅层队列仍超过其斜坡顶部，而此时仅可能相关、常规和复查每轮各有二十九个名额，尚未找到任何帖子和等待各有二十八个名额，尚未找到任何帖子的类别远比等待类别陈旧，靠前的一批扫描可以完成一段较小的历史或找出它的第一个已计入帖子；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第六十二个任务之后、第二十八个等待名额之后，在仍有数百个账号等待时，还有第二十九个等待名额，排在后面的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为此时等待是唯一每轮仍为二十八个名额的类别，而尚未找到任何帖子、仅可能相关、常规和复查各有二十九个名额，每轮二十八次首次查看仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者在发现环节不断排入更多账号时仍未被扫描；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百四十一个任务之后、第二十九个常规名额、第二十九个仅可能相关名额和第二十九个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第三十次复查，因为浅层队列仍超过其斜坡顶部，而此时每个类别每轮各有二十九个名额，复查到期队列再次成为最大的剩余周期，每轮二十九次复查仍无法在其自身间隔内轮完它；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百四十三个任务之后、第三十次复查、第二十九个仅可能相关名额和第二十九个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第三十个常规名额，因为浅层队列仍超过其斜坡顶部，而此时复查每轮有三十个名额，等待、尚未找到任何帖子、仅可能相关和常规各有二十九个名额，常规是仍为二十九个名额的类别中最陈旧的大型已计入类别，在自然排序中排在整个深度队列之后；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百四十五个任务之后、第三十个常规名额、第三十次复查和第二十九个尚未找到任何帖子名额之后，在没有等待查看待处理时，还有第三十个仅可能相关名额，因为浅层队列仍超过其斜坡顶部，而此时复查和常规每轮各有三十个名额，等待、尚未找到任何帖子和仅可能相关各有二十九个名额，仅可能相关深度是仍为二十九个名额的最大类别，第一条计入帖子可能深藏在未扫描的历史中；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百四十七个任务之后、第三十个仅可能相关名额、第三十个常规名额和第三十次复查之后，在没有等待查看待处理时，还有第三十个尚未找到任何帖子名额，因为浅层队列仍超过其斜坡顶部，而此时仅可能相关、常规和复查每轮各有三十个名额，尚未找到任何帖子和等待各有二十九个名额，尚未找到任何帖子的类别远比等待类别陈旧，靠前的一批扫描可以完成一段较小的历史或找出它的第一个已计入帖子；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第六十四个任务之后、第二十九个等待名额之后，在仍有数百个账号等待时，还有第三十个等待名额，排在后面的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为此时等待是唯一每轮仍为二十九个名额的类别，而尚未找到任何帖子、仅可能相关、常规和复查各有三十个名额，每轮二十九次首次查看仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者在发现环节不断排入更多账号时仍未被扫描；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百四十九个任务之后、第三十个常规、第三十个仅可能相关和第三十个尚未找到任何帖子名额之后，在没有等待查看待处理且浅层队列仍超过其斜坡顶部时，还有第三十一个复查名额，因为此时每个类别每轮各有三十个名额，而复查到期队列仍是最大的剩余轮换队列，每轮三十次复查仍无法在它自己的两到六小时间隔内轮完；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百五十一个任务之后、第三十一个复查、第三十个仅可能相关和第三十个尚未找到任何帖子名额之后，在没有等待查看待处理且浅层队列仍超过其斜坡顶部时，还有第三十一个常规名额，因为此时复查每轮有三十一个名额，而常规、仅可能相关、尚未找到任何帖子和等待各有三十个名额，常规历史是仍停留在三十个名额的最大已计入陈旧类别，每轮三十个常规名额仍无法在暂停模式内轮完；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百五十三个任务之后、第三十一个常规、第三十一个复查和第三十个尚未找到任何帖子名额之后，在没有等待查看待处理且浅层队列仍超过其斜坡顶部时，还有第三十一个仅可能相关名额，因为此时复查和常规每轮各有三十一个名额，而仅可能相关、尚未找到任何帖子和等待各有三十个名额，仅可能相关深度是仍停留在三十个名额的最大类别，每轮三十个仅可能相关名额仍无法在暂停模式内轮完；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第一百五十五个任务之后、第三十一个仅可能相关、第三十一个常规和第三十一个复查名额之后，在没有等待查看待处理且浅层队列仍超过其斜坡顶部时，还有第三十一个尚未找到任何帖子名额，因为此时仅可能相关、常规和复查每轮各有三十一个名额，而尚未找到任何帖子和等待各有三十个名额，尚未找到任何帖子等待历史批次最久，那里的一个批次可以扫完一段小历史或让第一条已计入帖子浮现；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。第六十六个任务之后、第三十个等待名额之后，在仍有数百个账号等待时，还有第三十一个等待名额，排在后面的常规、尚未找到任何帖子、仅可能相关和复查名额之前，因为此时等待是唯一每轮仍为三十个名额的类别，而尚未找到任何帖子、仅可能相关、常规和复查各有三十一个名额，每轮三十次首次查看仍无法在暂停模式内轮完数百个账号的队列，被提及的创作者在发现环节不断排入更多账号时仍未被扫描；它同样在同一轮预算内替代一个自然的已计入深度批次，因此不增加来源负载。直到 2026 年 12 月 29 日达卡时间 08:00 之前，发布冲刺冻结新的发现 intake，让部分计数不再因新账号增长，把同样的扫描预算只用于已计入的部分账号，交替处理历史已完成但最新一端过期的账号（一页最新帖子即可完成标签）与最接近扫完的未完成历史，冲刺期间不复查终身完整账号，并暂停无法完成排行榜账号的尚未找到任何帖子、仅可能相关和等待后台工作；搜索用户名仍可立即使用，被提及线索仍会保存，每个部分标签都和以前一样诚实，因为已删除、私密和来源遗漏的帖子无法用免费来源证明完整。首屏只加载已计入的排行榜账号，因此总计和行无需携带每个仅可能相关摘要即可到达；搜索仅可能相关的用户名仍会打开其已保存的扫描。已保存的排行榜会立即响应首屏并在后台刷新，打开的页面每分钟重新读取一次，因此总计无需等待重建，也不会在标签完成时停留在旧数字。若一个批次在预算内完成一个列表，它会在同一任务中继续另一个列表，而不是让账号重新排队。若列表来源让某个续扫位置失效，该列表会从最新帖子重新开始；已找到的帖子会保留，因此重新计数期间该列表的已扫描数量可能下降。终身完整标签还要求主帖和回复两个列表的最新一端分别都是最新的：若扫描见到的最新主帖或最新回复已超过一周，即使向更早的翻页已完成且另一个列表是最新的，标签仍保持部分，直到来源追上。只是超过一周没有发帖的账号同样保持部分，因为安静的账号和滞后的来源从这里看没有区别；主页会说明更早历史已扫完，最新一端每两小时复查一次。粘贴一条更新链接可立即计入该帖，但不会移动最新见到的日期，也不能证明它与最后扫描帖子之间没有遗漏；若该帖达到或超过已完成列表见到的最新帖子，该列表会回到部分状态，直到缺口翻页翻过那一天。当发现来源找到达到或超过该列表（主帖或回复）见到的最新帖子、且未翻到其以下的帖子时，同样如此。轮换的第一波名额每四轮到达一次历史已扫完账号的复查（有到期账号时），后面的间隔复查会一直保留给历史已扫完的账号，直到本轮已有两个这样的复查落地，让滞后的最新一端不被规模大得多的未完成队列挤掉；未完成账号超过其更长复查间隔的时间更久，否则会占满每一个逾期最久的名额。复查已完成的账号时会重读其最新主帖和最新回复；若新帖子多于一次复查能读的数量，该列表会回到部分状态，直到把缺口翻页扫完，终身标签绝不覆盖未扫描的缺口。缺口翻页翻过此前最新帖子所在日期即停止，不会重读全部历史；而且只有当列表来源本身已提供不旧于证明缺口那条帖子的帖子时，缺口才算关闭。来源仍滞后于那条帖子期间，该列表保持部分状态，不会从滞后的最新一端向下翻页就宣称缺口已覆盖。",
      "列表来源有时对单个账号滞后，其他账号却是最新的。出现这种情况时页面会明确说明，并显示扫描见到的最新帖子。如果你知道更新的帖子，粘贴链接即可立即计入。完全没有 TapeOut 信号的帖子只能这样添加。",
      "帖子日期按 UTC 显示，接近午夜发布的帖子可能显示相邻日期，每月总计也按 UTC 月份。浏览、点赞和评论在计入后仍会变化。重新检查账号会刷新其最新帖子；更早的已计入帖子保留计入时的数字，重新粘贴帖子链接可刷新该帖。若已计入帖子之后在 X 上被删除，它会保留在列表中并显示最后见到的数字，链接打开会显示帖子已不存在。X 公开页面不显示引用数，因此未计入。四个初始账号从 2026 年 12 月 24 日人工核实的小样本开始，之后扫描一直在增长。",
    ],
    footer:"独立社区工具，并非 TapeOut 官方。数字来自免费列表来源的 X 公开页面。如觉数字有误，每个主页的帖子列表都列明了计入的每一帖。",
    back:"全部账号", recent:"最近搜索", clearRecent:"清除",
    fillAll:"请填写所有字段，数字须为 0 或以上，链接须为 X 帖子链接。",
    scanning:"扫描中…", scanned:"已扫描帖子", scannedOfTotal:"已扫描 {n} / {total} 条帖子", found:"找到的 TapeOut 帖子", foundOne:"找到的 TapeOut 帖子", coverage:"扫描覆盖", scannedShort:"已扫描",
    lastUpdated:"更新于", refresh:"检查新帖子", retry:"重试",
    scanFailed:"扫描暂时无法连接列表来源，该账号暂无新数据。该账号也可能不存在、已设为私密或已被停用。没有编造任何数字。请稍后再试，或在下方粘贴帖子链接。",
    noTapeOut:"已扫描的帖子中未找到 TapeOut 帖子。",
    likely:"可能相关", include:"计入", exclude:"不计入", included:"已计入总计",
    confirmedTotal:"已计入总计（含你的选择）", includingLikely:"若计入可能相关帖子",
    pasteLinks:"粘贴帖子链接", pasteSub:"一条或多条，每行一条。浏览、点赞、评论、日期和标题会自动填充，帖子会加入该账号主页和排行榜。按 Ctrl+Enter 添加。",
    pasteBtn:"添加这些链接", pastePlaceholder:"https://x.com/name/status/1234567890",
    manualFallback:"手动添加帖子",
    partialBadge:"部分", lifetimeBadge:"终身完整",
    partialLine:"仍在扫描更早的帖子，总计还会增长。",
    staleCompleteLine:"更早的历史已全部扫完。最新一端已滞后，在见到更新帖子前仍标注为部分。",
    cardStaleLine:"历史已扫完 · 最新一端滞后 · 部分",
    queuedTopNote:"更早的历史已完成。最新一端每两小时在后台复查一次；也可在下方粘贴更新帖子链接立即计入。",
    lifetimeLine:"主帖和回复都已扫描到第一帖。",
    stoppedLine:"扫描中途停止，将从中断处继续。",
    continueScan:"立即继续扫描", scannedBackTo:"扫描已到达",
    replyPost:"回复", repliesFound:"条为回复",
    mainFeed:"主帖", repliesFeed:"回复", backTo:"已扫至", pendingFeed:"尚未开始",
    rankByViews:"浏览排名", showMore:"显示更多帖子", viewsPerMonth:"每月浏览量",
    newestSeen:"扫描见到的最新帖子",
    staleNote:"扫描见到的该账号最新帖子是 {date}。如果已有更新的 TapeOut 帖子，列表来源可能对该账号滞后。在下方粘贴链接可立即计入。",
    countedAcross:"目前已在 {accounts} 个账号中计入 {posts} 条 TapeOut 帖子。",
    requestsSaved:"个申请已保存",
    sortBy:"排序",
    seedNote:"初始样本，2026 年 12 月 24 日人工核实，完整扫描尚待进行。",
    checkingNew:"正在后台检查更新的帖子…",
    boardSearch:"搜索排行榜", boardSearchPh:"按用户名筛选",
    boardEmpty:"排行榜上暂无匹配该名称的账号。在上方搜索该用户名即可扫描。",
    sortedBy:"按{label}排序，从高到低。点按账号打开主页。",
    invalidUser:"这看起来不像 X 用户名。只能用字母、数字和下划线，最多 15 个字符，可带 @。",
    scanningUser:"正在扫描 @{name}：先读最新帖子，再向更早翻页。首次查看通常只需几秒，来源缓慢时需要更久。",
    postSearch:"搜索这些帖子", postSearchPh:"帖子标题中的词",
    postSort:"帖子排序", newest:"最新优先", mostViews:"浏览最多", mostLikes:"点赞最多", mostComments:"评论最多",
    noPostMatch:"没有已计入帖子匹配该搜索。",
    showing:"显示 {shown} / {total}",
    engRate:"每 100 浏览的互动", activeMonths:"活跃月份", activeMonth:"活跃月份",
    sourcesTitle:"数字来源",
    sourcesBody:"帖子列表来自免费公开列表来源，该来源镜像 X 公开时间线。每条已计入帖子的浏览、点赞、评论和转发再通过 FxTwitter 从公开帖子页读取。来源对单个账号停机或滞后时，页面会明确说明并显示见到的最新帖子，不会用猜测填补。若某条已计入帖子的帖子页读取失败或太慢，会使用列表来源的数字，而不是记为零或拖住首次结果，之后检查时会刷新。新用户名会先显示最新一页的列表数字，让首次总计通常在几秒内到达，来源停滞时需要更久；精确的帖子页数字随后在后台替换，信号只在列表页面未显示的文章内部的帖子也会在那时加入，而列表页面已显示的引用、链接、链接预览和图片说明信号在首次查看时已经计入，运行期间主页会明确说明。列表来源限流期间，最新端检查和首次查看会在 FxTwitter 有响应时改为通过它读取最新一页，当前帖子仍可到达，而且这类后台任务每四个就有一个是等待中账号的首次查看，长暂停期间新创作者仍可加入；更早历史的分页等待列表来源恢复。显示的账号帖子总数来自列表页页眉或 FxTwitter 主页读取；后台为未知总数定大小时，会在已有找到帖子的账号和尚未找到帖子的账号之间交替进行，每类都先处理已扫描最少的账号，这样只差一批就能完成的小历史在任一类中都能被识别，不必等在另一类之后。",
    signalsTitle:"什么算 TapeOut 帖子",
    signalsBody:"已确认信号包括 TapeOut、@TapeOutCF 这类以 TapeOut 开头的账号名、tapeout.net、@TapeOutWorld、@Blonskr、@bitcoin2themars、$BEM、TapeCode、TapeHub、TapeDB、TapeTape、TapeSend、TapeSwarm、TapeLaunch、TapeMine、TapeFoundry、TapeRelay、TapeFly、TapeAI、YouTape、TapeCircle、DeWEB、EmberWorld、SUNCROWN、AgentFly、Stego Vaults、Rig Bridge、GAME-1501、SiliCube、TapeGit、TAPELIQUID、TapeFomo、TapeEarn、TapeSurge、TapeExit、TapeYield、TapeBounty、TapeFiLabs、TapeHermes、TapePetDao、Tape_Pool、TapeQR、TapeID、TapeTokFun、Tapemecha、EmberWorldX、TapePool、TapeGame、Tapexo、TAPEBIT、TapeFlow、Tapenote、TapeKit、TapeTok、TapeAIAgent、TapeOracle、TapeWin、TapeKey、TapeStream、TAPEMONKEY、TapeZero、TapeFour、TapeAPI、BEMTranslate、TapeTalk、TapeMind、TapeCard、TapeXNOME、TapeShop、TapeFi、TAPEVEIL、CoTape、AlephTape、Khasiontape、BEMGoGoGo、BEMDomains、gBEM、TapePack、TapePost、TapeNow、TapeAuth、TapeBank、TapeNFT、Tapekoala、TapeOutScan、TapeOutDao、TapeOutNFT、TapeOutMarket、TapeDesk、TapeNode、TapeNews、TapeSign、TapeRobot、TapeStore、TapeIoT、TapeLock、TapeRun、TapeLaunchBot、tpBEM、#TapeCodeTest1、TapeSmart、TapeBrowser、TapeWeb、TapeChat、TapeInfo、TapeMX、TapeDefense、TapeWiki、TapeCampaign、TapeSynth、TapeDeck、TapeFun、TapeOutTranslate、TapeOutFi、TapeOutExplorer、ForgeOut、OpenYouTape、TapeMkt、SiliconZero、OwlGate、FabX、Ignix、AntNestWars、HashPort、ToshX、BlonMars、Voxro、ShieldSuite、TopoSats、ChessArena、OpenHype、Aurum Desk、SIMAN Labs、@fuseboxhq、LingxiPet、AurumCore、Firsto、NODI、TUDA、Chipet、Cerebr、@siroccofinance、烈日王城、余烬世界、拼好矿、Genesis Transistor（创世晶体管）、gTapeout、一城一桌、蚁巢战争、TapeOutX、Fab X、TapeSeek、TapeMicro、TapeForge、TapeTeam、RelayWatch、TaoeTeam、SonicMint、FlapOut、$FAB、$IGNIX、.BEM 域名、UP 大写的 TapeUP、tapeup.io、tapeoutbracelet、GbemN、gnBEM、TapeWorker、TapeVerify、TapePay、TapeWatch、TapeSwap、SiliconX、ANOME、ViperX、OrderGuard、LotGate、gmBEM、KoalaTapeAI、BEM-DRAW、Atropyle、BidNFT、Ecosystem Radar、Agent Factory、创世NFT、TAPQQ、TOPEOUT、TopWorld、tape4fun.com、TapeIndex、TapeRank、TapeCam、EmberPass、AgentFlyBloodline、TapeReels、TapeAccount、TapeBook、TapeDaily、TapeAgent、TapeLive、TapeTube、TapeAcquire、TapeRadar、Tapebox 和 @coinop_tape、@tapeupio 账号名，包括 Tape Code、tape-hub、#Tape_Hub 这类带空格、连字符或下划线写法，无论出现在正文、话题、文章标题或预览、文章内的代码块、链接或媒体链接、引用帖（无论嵌套多深）、文章内嵌入的帖子、提及、链接、链接预览卡片、投票选项、直播标题或开播所用的客户端、帖子所在的社区、帖子的译文或翻译提供方、外部视频链接或缩略图、发帖所用的客户端还是图片说明中。引用帖可通过被引用帖（无论嵌套多深）或自身正文计入。TapeOut 帖子串中的回复（包括被引用的这类回复）也计入。单独的 BEM、Behemoth、COIN-OP（或 coinop）、NAND、LATCH、Spool、PoD、PoB、Proof of Build、Sirocco、Test1、灵犀、Kickoff、Aurum、TAP 标准（TAP-20、TAPs、TAP process）、引用或回复生态账号、分享其直播或视频、在其创建或管理的社区发帖、信号仅出现在帖子的社区笔记中、或信号仅出现在被引用、被回复账号，或所分享直播、视频、社区背后账号的显示名称或个人资料（包括其资料链接、注明的所在地和账号来源）中但该帖正文无信号、Brother Mars 或 Brother Kun（火星哥、火星大哥、火星人大哥）、小孩哥、火星人、无极大哥、战羊、星帅、七公、提及 @BruceBlue、@CryptoLoser9、@xing8047、@web3kexin、@taiyang555、@JackieWupimc、@0x_dadada、@xiaozhanyangx、@iruletrenches、@spongemochi、@zakk_okx、@icp_chinese、@sciencedegens、@izero_313、@ywweb3、@web3lgx、@UnaBehindMars、@KyymYu、@BidNFT、@blueshirt666、@yztc123、@web3rwz、@tapeuptony、@benson_doge、@boostbob、@z357z357、@martin23_sen、@NatalieHol6220、@kabuild2025、@btc1668899、@FelixWu88888、@KLXS1319、@susanryanlin、@tinazhang445、@JackalBTC、@0xkEvinC、@YangDuda28291、@Simon7394466717、@Zexo_hype、@yeerya、@ufobtc27、@misaENFP、@Wangduanniao、@0xFatih、@93bitmap、@yima2026、@LatifureMd、@LT_DCA、@nat_poprika、@20778572aq、@yikunchen1983、@blocksboy、@bitgoldknight、@musinoot、@web3xjq、@zhuoning293、@ysmmweb3、@Xerexx4、@rana_eth47a、@EMPEROR158519、@mr0x_01、@maybe_partha、@biu_X、@yasimin_okay、@Web3_HUUC、@0xweb3_ti、@noahsafu、@Richard_buildai、@thepythonboy352、@Riyad_X1、@0xstormx、@abtonmoy00、@9118liwei、@0x4ae4、@mefta_、@gmharryyy、@sahif727664、@siamdxn、@HanLiDV、@Je_Suis_Una、@bingprog、@Miloxx23、@blmario669、@Moon1ightSt、@EudemoniaCC、@0x_ooorange、@TapeAfeng、@Theairresearch、@RaccooonForge、@jeff_wang、@mycbtc、@zx_hey、@CryptoJimiX、@GKCDAO、@longsun5991、@kabuild131419、@fizzy_web3、@sisidev、@brosick69、@jiangx68993、@glen_ignix、@nftfafafa、@xoomecard、@mememan_okx、@yanzhimin1987、@loyalsiman、@bull_bnb、@Cedar_0x、@Mugiwarabnb、@BIT_672、@berlandId、@MostQin、@naimulislam、@momomo10246、@kvzuobai、@lesslyrain7d、@mingren86、@bitrosteel、@weichixuyan、@chkchow、@sazidonx、@trygris、@ggglgggl123、@ciciyingying、@0xalphana、@zsylxq、@samiul1267、@sapplex、@xyz_pingan、@mdtoukib34567、@heimao8989、@dx_vai_、@0x_ezaz、@ddaryl5f、@cupid_conqueror、@rakibmahmud2025、@arifnasrin48、@toyamoni65、@a_lmbi、@mrgao_re、@rubaetrsr、@rahatirtaza、@Bail_Xlayer、@FreyYeseni35337、@SaimunSiam03、@bowlerrrrt、@LimXone1、@Hjx_Rifat、@yuh5542、@towfikulislam13、@web32049、@zxzxbdsdrw7565、@lloyd_survives、@onchain_circuit、@Man58Aha、@0xManner、@decentstreet、@keinakx、@dc_cap、@Jehan_X_07、@yutin1993、@ivy_rose212、@daishiping1166、@yungkaaii、@novus771、@jaa_toivoton、@11004337cow、@muyitapeout、@xiaoxuxiaoxu791、@easononly、@szdsggszdsgg、@546sats、@ZeroTapeOut、@Sojibcryptoweb3、@pparkdd、@leoneda2009、@JennieSats、@CryptoMeMe_Coin、@nayeem_2181、@LiaX00lpu、@Carryminatee、@Rayhan5511bd、@owenyang888、@fahadempir20221、@clovely_x、@chetouq13、@bemer77、@maidoumeta、@getsarf、@yzm50、@lilmxgma、@hhhIMrich、@PowerArko、@kaiiii_404、@Rahim1466、@ApeMeta8、@quanqi413、@x_gaogaogao、@lianruru7987、@yuhemi3141、@im_comatose、@Hey_sam9、@Xan63Yuno、@StaveLiu、@Arisetushar、@emnxmd、@lucaxchain2、@velora54、@blanks__blanks、@yangning0001、@riaz_btc、@kennnarock9、@oxrio_、@0x_in4nn、@lynex1952、@ashik4837、@xcsm8888、@lexxynovi、@wocean434191、@fishy_frens、@Siyamwr2、@coinyak_io、@crazyboy20042、@binbin181818、@Kakabong08、@tianxinggian、@AnamulHoss2002、@Fatomd33、@uakoder30943、@1houssain3、@thewhoChen、@0xFan_Crypto、@bc1pjackgu、@0xNick666、@kangkang0803、@merm232281、@needle_oyo、@huawuque888、@shenge_99、@Mrly8621、@Nurshid_Web3、@Tasfikw、@DonyXman、@Vissyromuald、@Rakibkhan314、@GuoBTC、@OMNI_KAKAROT、@MrJaPoS0、@marrnueldev、@sobujadhikari24、@sallyge668、@Unlucky654、@Djfkgkgk172828、@mdabdurrahim98、@drag0ooon、@yuri68888、@imchuzi_214、@heizi_crypto、@edwardmastah、@dp520888、@Dailin048650576、@Jackie1101081、@dee_nftarmy、@Rezowan1000、@IvanZhao03158、@sentinel_dapper、@TanvirNotes、@0xTisane、@x24seven、@shobedmolla、@luyuban69、@Mizaza1997_、@supra_bnb、@qgg1688、@diy61342、@Guiller00807039、@MAbdullah76243、@yushanshan1123、@a13xgr3k、@connectfarm1、@sna_zizah17、@hj667737550、@aa_aafeng、@s888888889s、@pucuyus、@mkyryye、@arshyyyibk、@22oldschool、@yuegu411947、@JaMcfLy_、@daxiangabtc、@cheuk_baby，或单独提到 GMGM、CUPID、BATUTU、TapOut、建设者、信仰者、回本周期、长期主义、Salus、@salus_sec、B神、布道者、客栈、LFG、let's build、build together、stay together、改变世界、boss（火星哥）、MORNING FETCH、EVENING FETCH、一起创造、GameFi、FlyWire、BunnyPark、keep building、长期建设、坚持建设、一起见证、属于我们、并肩、冲冲冲、恭喜恭喜、一起成长、未来可期、不忘初心、继续努力、努力建设、生态应用、链上应用、社区投票、生态周报、we build、real builders、拭目以待、让我们一起、一起走、坚持就是胜利、根本停不下来、终将盛大绽放、继续建设、继续加油、知行合一、生态越来越好、做时间的朋友、添砖加瓦、参与进来、并肩作战、勇往直前、热火朝天、蒸蒸日上、越来越强、越来越大、一步一步、走到最后、无限可能、公共账本、志同道合、时间会证明、继续加仓、感谢火星、小伙伴们、经济模型、加密世界、任何人都能、每个人都、所有人都、人人都能、走向世界、里程碑、值得期待、开发者们、感谢所有、每天都在、商业化产品、基础设施、开源项目、更多开发者、让所有人、感谢大家、感谢社区、技术创新、新时代、创造价值、生态正在、希望大家、行情低迷、有价值、持有者、我已经参与、这次支持的是、区块链技术、手续费收入、大文件存储、加密货币、工业革命、加密行业、加密通讯、加密消息、神经网络、排行榜投票啦、从来不是、让区块链、生态的发展、每一个角落、百花齐放、榜一大哥、开发者加入、生态系统、兄弟姐妹们、应用场景、量子计算、社区建设、数字电路、底层协议、数字世界、开源代码、创造未来、钻石手、早期参与者、一起共建、不可篡改、代币经济、直播互动游戏、未来属于、节点注册、创作者计划、分布式存储、链上英伟达、开发者数量、链上网站、可以燎原、天才少年、慢就是快、社区文化、想象空间、参天大树、没有慧根、真实需求、底层逻辑、感谢火星人、电路网表、生态建设者、最优矿机、交给时间、抗量子、持有矿机、大赛投稿、发射平台、技术重回第一生产力，或单独提到 taiyang、Kexin、zakk哥、定投哥、昆哥、开发者加速计划、一步一个脚印、电路容器、一切才刚刚开始、挖矿改变命运、挖矿改变人生、因为热爱所以精彩、社区排行榜投票、默默添砖加瓦、因为你们而不冷、才刚刚开始、可验证生产工具、第三代区块链、相信相信的力量、慌啥子嘛、有自己的节拍、检察官电路、区块链不只承载金融资产、生态开发者、社区开发者、第三方开发者、Build. Prove. Grow.、早间速览、晚间速览、真正的建设者、已经做完的事、每日三路对战、链上蚂蚁、$UP、$TAI、$TAPE、$PSAI、十年之约、gate by gate、fruit fly（TapeFly）、Builder Camp、全力以富、让世界充满、可验证计算、算力单元、火星人大佬、火星大佬、官方最优矿池、星星之火、开发者社区、链上计算、设计大赛、生态建设、活跃开发者、期待看到更多新进展、检察官、Tapestry、gate、Proof of Design、可验证（verifiable）、一起加油、一起努力、一起建设、持续建设、别做旁观者、最优矿池、技术是第一生产力、让技术成为第一生产力、看似投资实则悟道、观察日报、星辰大海、创造新世界、图灵完备、干就完了、everyone is a creator、人人都是建设者、everyone is a builder、每日生态简报、去中心化、onchain circuit（链上电路）、circuit（电路）、logic gate、CPU、chip、transistor（晶体管）、矿机、矿池、官方矿池、挖矿、矿工、算力、巨兽、Canvas、社区基金会、与非门、逻辑门、流片、芯片、门电路、netlist（网表）、人人都是创造者、全力以赴、处理器（processor）、黑客松（hackathon）、基金会、onchain CPU、onchain computer、X Layer 与 circuit 或 processor 同时出现、Ryan 或 Martian 与 circuit、processor、BEM 或 ecosystem 同时出现，只标为可能相关，在你选择计入前不进入总计。与 TapeOut 无关的芯片流片服务 Tiny Tapeout 仅凭自身名称永不计入。粘贴帖子链接会计入该帖，即使它只有可能相关信号，因为这是你亲自选择的。",
    navBoard:"排行榜", navAdd:"添加帖子", navHow:"计数方式",
    totalViews:"全部已计入浏览", signalLabel:"信号",
    cardScanned:"目前已扫描 {n} 条帖子",
    failedLinks:"条链接无法读取", sections:"栏目", accountsWord:"个账号",
    sealNote:"已盖章", independentCard:"独立社区工具，并非 TapeOut 官方",
    queuedNote:"该用户名已加入队列：后台扫描每两分钟运行并持续向更早翻页，直到主帖和回复都到达第一帖，即使关闭本页也会继续。",
    scanProgress:"扫描进度", feedComplete:"已完成", feedScanning:"扫描中", feedStopped:"已停止，将继续", foundLabel:"已找到",
    searchingPanel:"先读最新帖子，再向更早翻页扫描主帖、回复和引用帖。",
    searchingSlow:"免费来源现在较慢。该用户名将加入后台扫描队列，即使离开本页也会每两分钟运行；结果到达后会在此处更新。",
    headerNote:"独立社区统计",
    cardCert:"已计入 TapeOut 帖子证明", cardBest:"浏览量最高的已计入帖子",
    downloaded:"卡片已下载为 PNG，可附到 X 帖子中。",
    invalidLinks:"行不是 X 帖子链接", alreadyCounted:"这些帖子已经计入，数字没有变化。",
    loadingData:"正在加载最新计入总计…",
    dataError:"最新总计无法加载，正在显示本页已有内容。",
    retryLoad:"重新加载", copyFallback:"此处无法自动复制，请选中以下文字复制：",
    requestInvalid:"请先输入有效的 X 用户名：只能用字母、数字和下划线，最多 15 个字符。",
    noCountedYet:"暂无已计入帖子。下方可能相关帖子正在等待你的选择。", pasteField:"要添加的帖子链接，每行一条",
    likelyFoundLine:"已找到 {n} 条可能相关的 TapeOut 帖子 · 若计入为 {views} 浏览 · {likes} 点赞 · {comments} 评论。尚未计入：在下方选择计入后，它会进入所有总计、图表和卡片。",
    cooldown:"刚刷新过，请等几分钟再刷新。",
    cachedNote:"实时扫描刚刚失败，正在显示上次保存的结果。",
    repliesCheckFailed:"最新主帖已检查，但最新回复检查刚刚失败，后台会重试。",
    skippedLinks:"条链接超过 100 条上限未读取，请分第二批再粘贴",
    showMoreAccounts:"显示更多账号", likelyWaiting:"条可能相关帖子在下方等待，尚未计入这些总计",
    duplicateLinks:"条重复链接已忽略", refreshedLinks:"条已计入，数据已刷新",
    communityError:"社区帖子和追踪申请无法加载。",
    decisionsError:"已保存的可能相关帖子选择无法加载，总计可能尚未包含它们。",
    saving:"保存中…", saveFailed:"暂时无法保存，数字没有变化，请稍后再试。",
    languageLabel:"语言", viewsPerDay:"每日浏览量",
    officialSite:"TapeOut 官方网站：tapeout.net",
    loadingProfile:"正在加载该账号已计入的帖子…",
    firstLook:"首次查看：最新帖子使用列表数字，标注为部分。精确的帖子页数字、仅文章信号的帖子以及更早历史会在后台跟进并更新本页。",
    exactUpdating:"正在后台更新精确数字…",
    newestSeenShort:"最新",
    requestTrackingSub:"将账号加入队列，后台扫描会逐步读完其全部历史。",
    avgShort:"平均浏览", preparingCard:"正在准备卡片…", copying:"正在复制…",
    seedExtraNote:"包含 {n} 条扫描尚未到达、已人工核实的初始帖子。",
    pasteOne:"已识别 1 条帖子链接", pasteMany:"已识别 {n} 条帖子链接", pasteCap:"。现在只读取前 100 条，其余请分第二批粘贴。", waitingTop:"列表来源尚未提供最新帖子。此账号仍标注为部分，后台会重试；也可在下方粘贴更新帖子链接立即计入。",
    totalsPartial:"部分总计：扫描仍在向更早翻页，这些数字还会增长。",
    totalsLifetime:"榜上每个账号都已终身完整。",
    scannedTotal:"共已扫描 {n} 条帖子", partialAccounts:"{total} 个账号中 {n} 个为部分",
    clearFilter:"清除筛选", searchThisName:"搜索 @{name}",
    countedFound:"{counted} 条已计入 + {likely} 条可能相关 = 共找到 {found} 条",
    likelyExplain:"只有弱信号，因此在你选择计入前不进入总计。计入一条会同时改变所有总计、图表和卡片。",
    likelyWaitingCount:"{n} 条等待中", likelyIncludedCount:"{n} 条已计入",
    chartShare:"{n}%", chartShareNote:"百分比为占已计入浏览的比例", clearPostSearch:"清除帖子搜索",
    pasteInvalidPreview:"{n} 行不是 X 帖子链接，将被跳过",
    pasteDuplicatePreview:"{n} 条重复链接将被忽略",
    manualFieldError:"请检查{field}字段后重试。",
    trackingAlready:"该用户名已在追踪队列中。",
    methodLead:"三件要知道的事：两个列表都扫完前总计都是部分，弱信号在可能相关中等待，来源滞后时会明确说明而不是猜测。",
    sprintNote:"发布冲刺至 2026 年 12 月 29 日达卡时间 08:00 之前：新的发现 intake 已冻结，全部扫描预算只用于已计入的部分账号，历史已完成且最新一端到期复查的账号以十二分之一的比例与最接近扫完的未完成历史交替，且该顺序在整轮扫描中保持不变，刷新不会再把另一个过期账号排到最前，一轮后段的选取也保持其顺序，不再让位给最新一端未到复查时间的账号，因为其历史批次已受剩余时间限制，其中最接近新鲜界限的过期账号优先，过期账号在较旧一端仍在十四天内时每两小时复查一次，该账号越久没有新帖，复查间隔越长，依次为四、八或二十四小时，安静的账号和失败的最新回复检查等待其间隔后再重试，最接近扫完的未完成历史使用更长的批次，距离扫完约六千帖以内且两端都已新鲜的历史使用最长的收尾批次，某一端因超时或来源 502 停止后只等一个调度周期便重试，不再等满失败退避时间，且刚以这种方式停止的历史在七十五分钟内排序约靠后二千四百帖，让下一层新鲜历史先分页，而不是同一批头部账号每轮重试，且这类两端新鲜的历史排在距离近约六千一百帖以内但最新一端已过期的历史之前，而较旧一端仍在十四天内的过期历史排序只约靠后一千六百帖，让接近新鲜界限且接近扫完的历史能扫完并进入最接近界限的复查周期，且较旧一端已达六至七天的两端新鲜历史排序更靠前，让其历史能在该端过期之前扫完，且收尾批次会在自身预算内为慢页面等待更久，不再因旧的页面上限停止该 feed，即使它在一轮后段开始且预算受剩余时间限制，且若其第一页仍因超时或来源 502 停止，它会在同一预算内转而分页另一个未完成的 feed，而不是让该任务毫无进展地结束，旧历史帖子的精确数字刷新设有上限，让判定读取和分页保留预算，每轮扫描会把本轮改变的账号写入已存榜单，总数保持每轮新鲜，通常的保底和上限暂停，除较旧一端已达六至七天、接近新鲜界限的终身完整账号保留两小时复查周期以便在标签失效前发现新帖子外，终身完整账号不复查，且复查因超时或来源 502 停止的完整账号等待三十分钟后再取得下一个复查位置，让一个失败账号不能轮轮占用界限复查位置，尚未找到任何帖子、仅可能相关和等待后台工作暂停。搜索用户名仍可立即使用，部分标签保持诚实。",
    methodScanTitle:"搜索与终身扫描", methodCountsTitle:"什么计入",
    methodPartialTitle:"部分、终身与缺口", methodLagTitle:"来源滞后时",
    methodDatesTitle:"日期与变化的数字",
    methodDetailSummary:"阅读完整部分与终身规则",
    signalsDetailSummary:"阅读全部已确认与可能相关信号",
    countedRange:"已计入帖子", countedRangeOne:"已计入帖子", scanReached:"扫描已到达", newestSeenLabel:"最新",
    feedState:"状态", feedScanned:"已扫描", feedOldest:"最旧到达", feedNewest:"最新",
    shareCaption:"浏览排名第 {rank} · {count} 条已计入帖子 · {range} · 已扫描 {scanned} 条 · {state}",
    shareCaptionOne:"浏览排名第 {rank} · {count} 条已计入帖子 · {range} · 已扫描 {scanned} 条 · {state}",
    boardSummary:"{accounts} 个账号 · {partial} 个部分",
    heroFacts:"主帖、回复与引用帖 · 从最新到最早",
    heroFacts2:"两个列表都扫完前为部分",
    backToTop:"回到搜索",
    rankOf:"共 {n} 个账号", boardTotals:"{posts} 条已计入帖子 · {views} 浏览 · 已扫描 {scanned} 条",
    chartCaption:"{count} 条已计入帖子 · {range} · {state}",
    chartCaptionOne:"{count} 条已计入帖子 · {range} · {state}",
    statCaption:"{count} 条已计入帖子 · 已扫描 {scanned} 条 · {state}",
    statCaptionOne:"{count} 条已计入帖子 · 已扫描 {scanned} 条 · {state}",
    pasteAccounts:"涉及 {names}", communityShowing:"正在显示 {total} 条社区添加帖子中最新 {shown} 条。",
    requestsShowing:"已保存 {total} 个申请，最新优先：", requestsShowingOne:"已保存 1 个申请，最新优先：", scanReachedOldest:"扫描已到达",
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
// One username parser for search, tracking and the manual form: a
// pasted profile link works in all three, not only in search.
function normalizeInput(value:string){
  // Full-width spellings copied from Chinese pages are the same
  // username and the same link to a reader: ＠ＭｒＫｑｙｒｅ and
  // ｈｔｔｐｓ：／／ｘ．ｃｏｍ／... must work like their ASCII forms
  // in search, tracking, manual add, paste and filters (round 31).
  return value.normalize("NFKC").replace(/[\u200b-\u200d\ufeff\u00ad]/g,"");
}
function parseUsernameInput(value:string){
  return normalizeInput(value).trim()
    .replace(/^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\//i,"")
    .replace(/[/?#].*$/,"").replace(/^@/,"");
}
function isStaleTop(iso:string|null|undefined){
  if(!iso) return false;
  // Dates are day-granular, so compare calendar days: a newest post
  // dated exactly seven days ago is still within the week, whatever
  // hour of that day it was posted (round 13 fairness check).
  const today=new Date().toISOString().slice(0,10);
  const diffDays=Math.round((Date.parse(`${today}T00:00:00Z`)-Date.parse(`${iso}T00:00:00Z`))/86400000);
  return diffDays>7;
}
function isHistoryComplete(cov:{scanState?:string}|null|undefined){
  return cov?.scanState==="complete";
}
// Pagination reaching the first post is not a lifetime total while the
// listing source lags at the newest end: an account whose newest seen
// post is over a week old may have newer posts the source has not
// served yet, so the label stays Partial until the top catches up.
function isDisplayComplete(cov:{scanState?:string;scanned?:number;fetchedAt?:string|null;scannedTo:string|null;postsTo?:string|null;repliesTo?:string|null}|null|undefined){
  // Both feeds must be current at the newest end, judged separately:
  // one current feed must not certify the other feed's stale top or
  // unscanned gap (round 15). Rows from before per-feed dates fall
  // back to the combined newest date.
  // Round 96: a complete empty account has no newest post
  // date to judge, so the check time itself is the newest
  // end: lifetime complete while that check is within the
  // same week, Partial once it ages past it.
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

// Stamped seal pressed onto the card: circular, slightly rotated, uneven
// ink. It carries the tool name, the date and the scan state, and says
// independent community so it never reads as an official TapeOut mark.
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
  // Uneven double ring, drawn a few times with slight offsets like a
  // hand-pressed stamp that did not land perfectly flat.
  const ring=(radius:number,width:number,alpha:number,dx:number,dy:number)=>{
    ctx.save(); ctx.globalAlpha=alpha; ctx.lineWidth=width;
    ctx.beginPath(); ctx.arc(dx,dy,radius,0,Math.PI*2); ctx.stroke(); ctx.restore();
  };
  ring(r,6,0.9,0,0); ring(r-2,3,0.45,1.5,-1); ring(r-13,2.5,0.85,0,0); ring(r-15,1.5,0.4,-1,1.5);
  ctx.save(); ctx.globalAlpha=0.55; ctx.lineWidth=2.5; ctx.setLineDash([0.1,6]); ctx.lineCap="round";
  ctx.beginPath(); ctx.arc(0,0,r-44,0,Math.PI*2); ctx.stroke(); ctx.restore();
  // Ring text around the full circle.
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
  // Small NAND gate mark above the state word.
  ctx.save(); ctx.translate(0,-40); ctx.lineWidth=3.5; ctx.lineCap="round";
  ctx.beginPath(); ctx.moveTo(-34,-11); ctx.lineTo(-14,-11); ctx.moveTo(-34,11); ctx.lineTo(-14,11); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-14,-17); ctx.lineTo(2,-17);
  ctx.arc(2,0,17,-Math.PI/2,Math.PI/2); ctx.lineTo(-14,17); ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.arc(24,0,4.5,0,Math.PI*2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(28.5,0); ctx.lineTo(40,0); ctx.stroke();
  ctx.restore();
  // State word and date in the middle, shrunk to the chord available at
  // their height so LIFETIME and the Chinese date never touch the ring
  // text (measured overlap risk at full card size, round 8).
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
  // Ink texture: deterministic speckles knocked out of the stamp, plus a
  // few heavier ink spots, clipped to the seal.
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
  // Circuit board grid and copper traces, same identity as the site.
  ctx.strokeStyle="rgba(46,230,168,0.08)"; ctx.lineWidth=1;
  for(let x=56;x<W;x+=56){ ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke(); }
  for(let y=56;y<H;y+=56){ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }
  ctx.strokeStyle=brass; ctx.lineWidth=3;
  ctx.beginPath(); ctx.moveTo(46,842); ctx.lineTo(560,842); ctx.lineTo(560,796); ctx.stroke();
  ctx.beginPath(); ctx.arc(560,788,7,0,Math.PI*2); ctx.stroke();
  ctx.strokeStyle=accent;
  ctx.beginPath(); ctx.moveTo(W-46,250); ctx.lineTo(W-300,250); ctx.lineTo(W-300,300); ctx.stroke();
  ctx.beginPath(); ctx.arc(W-300,308,7,0,Math.PI*2); ctx.stroke();
  // Deterministic paper fibre: faint speckles and short strokes, no gradient.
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
  // Fine double frame, like a printed certificate.
  ctx.strokeStyle=deep; ctx.lineWidth=3; ctx.strokeRect(30,30,W-60,H-60);
  ctx.strokeStyle=brass; ctx.lineWidth=1.5; ctx.strokeRect(46,46,W-92,H-92);
  // Printed nameplate on the same warm paper as the site masthead:
  // serif name, small caps note, double rule with a coral segment.
  ctx.fillStyle=deep; ctx.fillRect(46,46,W-92,150);
  ctx.fillStyle=brass; ctx.fillRect(104,84,18,18);
  ctx.fillStyle=brass; ctx.fillRect(46,196,W-92,5);
  ctx.fillStyle=ink; ctx.fillRect(46,208,W-92,1.5);
  ctx.fillStyle=brass; ctx.fillRect(W-236,H-53,190,7);
  // Corner ticks where the double frame meets, like a printed plate mark.
  ctx.strokeStyle=brass; ctx.lineWidth=3;
  for(const [cx,cy,dx,dy] of [[30,30,1,1],[W-30,30,-1,1],[30,H-30,1,-1],[W-30,H-30,-1,-1]] as const){
    ctx.beginPath(); ctx.moveTo(cx+dx*26,cy); ctx.lineTo(cx,cy); ctx.lineTo(cx,cy+dy*26); ctx.stroke();
  }
  // Large NAND gate diagram behind the rank node: the card is a
  // circuit instrument readout, not a certificate.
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
  // Username is the hero; shrink to fit even the longest X handle.
  const nameText=`@${p.username}`;
  let nameSize=122; ctx.font=`700 ${nameSize}px ${serif}`;
  while(ctx.measureText(nameText).width>R-L-250 && nameSize>42){ nameSize-=6; ctx.font=`700 ${nameSize}px ${serif}`; }
  ctx.fillStyle=ink; ctx.fillText(nameText, L, 372);
  // Rank medallion at right of the hero line, clear of the name.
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

  // Ruled stat grid.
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

  // Best post line, truncated with an ellipsis instead of overflowing.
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
  // Coverage footer, kept left of the seal.
  const footerText = scannedCount!==null
    ? `${fill(t.cardScanned,{n:fmt(scannedCount)})} · ${t.trackedOnly}`
    : t.trackedOnly;
  let footSize=25; ctx.font=`400 ${footSize}px ${sans}`; ctx.fillStyle=dim;
  while(ctx.measureText(footerText).width>1010 && footSize>18){ footSize-=1; ctx.font=`400 ${footSize}px ${sans}`; }
  ctx.fillText(footerText, L, 838);
  // Seal stamped over the frame corner, clear of every number.
  drawSeal(ctx, 1424, 772, 80, lang, lifetime);
}

function SearchShell({name,lang}:{name:string;lang:Lang}){
  const t=T[lang];
  const [secs,setSecs]=useState(0);
  useEffect(()=>{
    // The shell sits below the search box; on a phone that is off
    // screen, so bring the username and progress into view at once.
    const scrollTimer=setTimeout(()=>{ const el=document.getElementById("search-shell"); if(!el) return;
      const far=Math.abs(el.getBoundingClientRect().top)>window.innerHeight*2;
      el.scrollIntoView({behavior:far?"auto":scrollBehavior(),block:"start"}); },60);
    const started=Date.now();
    const timer=setInterval(()=>setSecs(Math.floor((Date.now()-started)/1000)),1000);
    return ()=>{ clearInterval(timer); clearTimeout(scrollTimer); };
  },[name]);
  return (
    <section id="search-shell" className="mt-8 border-t-2 pt-6" style={{borderColor:"var(--text)"}} aria-label={fill(t.scanningUser,{name})}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="serif break-all text-4xl font-bold">@{name}</h2>
        <Badge complete={false} lang={lang} />
        <span aria-hidden="true" className="num text-sm tabular-nums" style={{color:"var(--dim)"}}>{secs}s</span>
      </div>
      <p role="status" className="mt-2 flex items-center gap-2 text-sm leading-relaxed" style={{color:"var(--dim)"}}>
        <span aria-hidden="true" className="inline-block h-2.5 w-2.5 shrink-0 animate-pulse rounded-full" style={{background:"var(--accent)"}} />
        {t.searchingPanel}
      </p>
      <p className="mt-1 text-sm leading-relaxed" style={{color:"var(--dim)"}}>{t.firstLook}</p>
      {secs>=8 && <p role="status" className="mt-2 border-l-2 pl-3 text-sm leading-relaxed" style={{borderColor:"var(--accent)",color:"var(--text)"}}>{t.searchingSlow}</p>}
      <div aria-hidden="true" className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
        {[0,1,2,3].map(i=>(
          <div key={i} className="border-t-2 pt-3" style={{borderColor:"var(--text)"}}>
            <div className="h-8 w-3/4 animate-pulse rounded-[2px]" style={{background:"var(--surface2)"}} />
            <div className="mt-2 h-3 w-1/2 animate-pulse rounded-[2px]" style={{background:"var(--surface2)"}} />
          </div>
        ))}
      </div>
    </section>
  );
}

export function App(){
  const [lang,setLangState] = useState<Lang>(()=>{ try{ return localStorage.getItem("tapeout-voice-lang")==="zh"?"zh":"en"; }catch{ return "en"; } });
  function setLang(l:Lang){ setLangState(l); try{ localStorage.setItem("tapeout-voice-lang",l); }catch{ /* private mode */ }
    // Notices are stored as finished sentences; leaving them would mix
    // the old language into the new one (round 15 eye check).
    setNotice(""); setPasteNotice(""); setTrackNotice(""); setManualNotice("");
    setShareNotice(""); setDecisionNotice(""); setCopyFallback(""); setProfileNotice(null); }
  useEffect(()=>{ document.documentElement.lang = lang==="zh"?"zh-CN":"en"; },[lang]);
  const t = T[lang];
  const [query,setQuery] = useState("");
  const [selected,setSelected] = useState<string|null>(null);
  const [notFound,setNotFound] = useState<string|null>(null);
  const [notFoundInfo,setNotFoundInfo] = useState<ScanResult|null>(null);
  const [tab,setTab] = useState<TabKey>("views");
  const [notice,setNotice] = useState("");
  const [pasteNotice,setPasteNotice] = useState("");
  const [trackNotice,setTrackNotice] = useState("");
  const [manualNotice,setManualNotice] = useState("");
  const [shareNotice,setShareNotice] = useState("");
  const [decisionNotice,setDecisionNotice] = useState("");
  // Feedback for work that lands the reader on a profile (paste,
  // manual add, refresh cooldown, manual continue) belongs inside
  // that profile: the page-top notice and the form note are both
  // off screen once the profile scrolls into view (round 30).
  const [profileNotice,setProfileNotice] = useState<{username:string;text:string}|null>(null);
  const [copyFallback,setCopyFallback] = useState("");
  const [requestName,setRequestName] = useState("");
  const cardRef = useRef<HTMLCanvasElement|null>(null);
  const profileHeadingRef = useRef<HTMLHeadingElement|null>(null);
  const panelHeadingRef = useRef<HTMLHeadingElement|null>(null);
  const [boardFilter,setBoardFilter] = useState("");
  const deferredBoardFilter = useDeferredValue(boardFilter);
  const [boardLimit,setBoardLimit] = useState(50);
  const [likelyLimit,setLikelyLimit] = useState(50);
  const [postFilter,setPostFilter] = useState("");
  const deferredPostFilter = useDeferredValue(postFilter);
  const [postSort,setPostSort] = useState<"date"|"views"|"likes"|"comments">("date");
  // Recent searches, capped at two by owner order Dec 24: a short
  // row under search, never a long list.
  const [recent,setRecent] = useState<string[]>(()=>{
    try{ const v=JSON.parse(localStorage.getItem("tapeout-voice-recent")??"[]"); return Array.isArray(v)?v.filter(x=>typeof x==="string").slice(0,2):[]; }catch{ return []; }
  });
  function remember(name:string){
    setRecent(prev=>{
      const next=[name,...prev.filter(x=>x.toLowerCase()!==name.toLowerCase())].slice(0,2);
      try{ localStorage.setItem("tapeout-voice-recent",JSON.stringify(next)); }catch{ /* private mode */ }
      return next;
    });
  }
  const queryClient = useQueryClient();
  // Offline recovery: when the connection comes back, reload the totals
  // and lists instead of leaving an error state until a manual retry.
  useEffect(()=>{
    const onOnline=()=>queryClient.invalidateQueries();
    window.addEventListener("online",onOnline);
    return ()=>window.removeEventListener("online",onOnline);
  },[queryClient]);
  // Set on any deliberate navigation, so a deep-link restore that was
  // waiting for the first load cannot hijack a search the reader has
  // already started in the meantime.
  const interactedRef = useRef(false);
  // Bumped on every deliberate navigation. A paste or manual add that
  // finishes after the reader has searched or opened something else
  // must not hijack the screen back to the pasted account (round 25).
  const navSeqRef = useRef(0);
  const community = useQuery({ queryKey:["community"], queryFn:()=>api.listCommunity({}), staleTime:15000, retry:1 });
  // Round 226: repeat visits render the last board from
  // local storage at once and refresh behind it, instead
  // of placeholders while the summary payload travels.
  const cachedProfiles = useQuery({ queryKey:["cachedProfiles"],
    queryFn:async()=>{ const fresh=await api.listCachedProfiles({seedIds:POSTS.map(x=>statusIdOf(x.url))});
      try{ localStorage.setItem("tapeout-voice-board",JSON.stringify(fresh)); }catch{ /* quota */ }
      return fresh; },
    initialData:(): ApiResponse<typeof api,"listCachedProfiles">|undefined=>{ try{ const v=JSON.parse(localStorage.getItem("tapeout-voice-board")??"null");
      return v && Array.isArray(v.profiles) && v.profiles.length ? v : undefined; }catch{ return undefined; } },
    initialDataUpdatedAt:0, staleTime:15000, retry:1,
    // Sprint round Dec 28 about 15:50 Dhaka: the first
    // screen answered from the stored board at once,
    // but a reader who stayed on the page never saw
    // the refresh behind it, so totals could sit
    // twenty minutes behind the scan while flips
    // landed every few minutes. The page re-reads the
    // stored board once a minute while it stays open;
    // the answer is the same stored snapshot, refreshed
    // behind the response, never a rebuild wait.
    refetchInterval:60000 });
  const [live,setLive] = useState<{profile:Profile;coverage:Coverage}|null>(null);
  const [scanError,setScanError] = useState<string|null>(null);
  const [searchingName,setSearchingName] = useState<string|null>(null);
  const [exactFor,setExactFor] = useState<string[]>([]);
  const [pendingOpen,setPendingOpen] = useState<string|null>(null);
  const [localDecisions,setLocalDecisions] = useState<Record<string,boolean>>({});
  const [pendingDecisions,setPendingDecisions] = useState<ReadonlySet<string>>(new Set());
  const noticeRef = useRef("");
  noticeRef.current = notice;
  // Notices set by work that finishes after a language switch must
  // speak the language now on screen, not the one at tap time.
  const langRef = useRef(lang);
  langRef.current = lang;
  const suppressProfileFocusRef = useRef(false);
  const suppressPanelFocusRef = useRef(false);
  // A background transition (auto-continue or the exact pass turning
  // a zero-found panel into a profile) replaces the current history
  // entry instead of pushing one, so the back button still leaves
  // the page the reader is on (round 29). It starts set so cleaning
  // up an unrecognised hash on first load replaces that entry
  // instead of adding a back step that does nothing (round 30).
  const replaceHistoryRef = useRef(true);
  // A scroll scheduled by work that just finished must not fire
  // after the reader has already navigated somewhere else within
  // the delay: capture the navigation sequence and compare.
  function scrollLater(id:string,delay=80){
    const seq=navSeqRef.current;
    setTimeout(()=>{ if(seq!==navSeqRef.current) return;
      const el=document.getElementById(id); if(!el) return;
      // A smooth scroll across a whole profile post list takes
      // seconds and reads as the page drifting on its own; only
      // nearby targets glide, distant ones jump like an anchor.
      const far=Math.abs(el.getBoundingClientRect().top)>window.innerHeight*2;
      el.scrollIntoView({behavior:far?"auto":scrollBehavior(),block:"start"}); },delay);
  }
  // Progress notes belong to work in flight. Deliberate navigation
  // retires that work, so its note must retire too instead of
  // sitting over the new page forever (round 29).
  const clearTransientNotice=()=>{
    const cur=noticeRef.current; if(!cur) return;
    const scanningPrefix=t.scanningUser.split("{name}")[0]??"";
    if(cur===t.checkingNew || cur===t.scanning || cur.includes(t.loadingProfile)
      || (scanningPrefix && cur.startsWith(scanningPrefix))) setNotice("");
  };
  const clearProfileNotices=()=>{ setShareNotice(""); setCopyFallback(""); setDecisionNotice(""); };
  const invalidate = ()=>queryClient.invalidateQueries({queryKey:["community"]});

  const seedProfile = selected ? PROFILES.find(p=>p.username.toLowerCase()===selected.toLowerCase()) ?? null : null;
  const profile = live && selected && live.profile.username.toLowerCase()===selected.toLowerCase() ? live.profile : seedProfile;
  const coverage: Coverage|null = profile ? (live && live.profile===profile ? live.coverage
    : {scanned:profile.count,scannedFrom:profile.from,scannedTo:profile.to,fetchedAt:null,source:"seed",scanState:"partial"}) : null;
  const decisions = useQuery({ queryKey:["decisions",selected], enabled:!!selected, staleTime:15000, retry:1,
    queryFn:()=>api.listDecisions({username:selected??""}) });
  const { decisionMap, likelyPosts, chosenProfile, includingLikelyProfile } = useMemo(()=>{
    const decisionMap = new Map<string,boolean>();
    // Decisions arrive newest first; first entry wins, so an older
    // duplicate cannot outvote the reader's latest choice.
    for(const d of decisions.data?.decisions??[]){
      const id=statusIdOf(d.url);
      if(!decisionMap.has(id)) decisionMap.set(id,d.included);
    }
    // Optimistic likely choices: totals, card and rank move on the tap
    // itself instead of waiting for the save round trip (round 20).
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
  },[profile,decisions.data,localDecisions]);
  const selectedRef = useRef<string|null>(null);
  selectedRef.current = selected;
  const notFoundRef = useRef<string|null>(null);
  notFoundRef.current = notFound;
  useEffect(()=>{
    // Once the saved choice reads back the same as the optimistic one,
    // drop the local copy: leaving it forever hid later changes made
    // in another view of the same account (round 28).
    if(!profile || !decisions.data) return;
    const saved=new Map<string,boolean>();
    for(const d of decisions.data.decisions){
      const id=statusIdOf(d.url);
      if(!saved.has(id)) saved.set(id,d.included);
    }
    setLocalDecisions(prev=>{
      let changed=false; const next={...prev};
      for(const [k,v] of Object.entries(prev)){
        const [user,id]=k.split(":");
        if(user===profile.username.toLowerCase() && id && saved.get(id)===v){
          delete next[k]; changed=true;
        }
      }
      return changed?next:prev;
    });
  },[profile,decisions.data]);
  const decisionMut = useMutation({ mutationFn:(v:{username:string;url:string;included:boolean})=>api.setDecision(v),
    onMutate:(v)=>{ const key=`${v.username.toLowerCase()}:${statusIdOf(v.url)}`;
      // A set, not one key: tapping include on a second likely post
      // while the first save is still out used to re-enable the first
      // post's buttons, so it could be toggled again and the two saves
      // raced on the server (round 27).
      setPendingDecisions(prev=>new Set(prev).add(key));
      setLocalDecisions(prev=>({...prev,[key]:v.included}));
      return key; },
    onSuccess:(_d,v)=>{ if(selectedRef.current?.toLowerCase()===v.username.toLowerCase()) setDecisionNotice("");
      queryClient.invalidateQueries({queryKey:["decisions"]}); queryClient.invalidateQueries({queryKey:["cachedProfiles"]}); },
    onError:(_e,v,key)=>{ if(key) setLocalDecisions(prev=>{ const next={...prev}; delete next[key]; return next; });
      if(selectedRef.current?.toLowerCase()===v.username.toLowerCase()) setDecisionNotice(T[langRef.current].saveFailed); },
    onSettled:(_d,_e,_v,key)=>{ if(key) setPendingDecisions(prev=>{ const next=new Set(prev); next.delete(key); return next; }); } });
  const communityByName = useMemo(()=>{
    const m=new Map<string,NonNullable<typeof community.data>["posts"]>();
    for(const p of community.data?.posts ?? []){
      const arr=m.get(p.username.toLowerCase())??[]; arr.push(p); m.set(p.username.toLowerCase(),arr);
    }
    return m;
  },[community.data]);
  const communityFor = (name:string)=> communityByName.get(name.toLowerCase()) ?? [];

  const scanSeq = useRef(0);
  const openSeq = useRef(0);
  // Identical profile opens in flight share one request: a double
  // tap, or a suggestion and a board row for the same account,
  // used to fetch the same full post list twice (round 37).
  const openInFlight = useRef(new Map<string,Promise<Awaited<ReturnType<typeof api.getCachedProfile>>>>());
  const [userScanPending,setUserScanPending] = useState(false);
  function openProfile(name:string,keepProfileNotice=false){ interactedRef.current=true; remember(name); navSeqRef.current+=1;
    // Opening a profile is deliberate navigation: a search or cached
    // open started earlier must not land afterwards and hijack the
    // screen back to that account (round 26).
    scanSeq.current+=1; openSeq.current+=1; setSearchingName(null); setPendingOpen(null); setUserScanPending(false);
    if(selectedRef.current?.toLowerCase()!==name.toLowerCase()) clearProfileNotices();
    if(!keepProfileNotice) setProfileNotice(null);
    remember(name); setSelected(name); setNotFound(null); setNotFoundInfo(null); setScanError(null); setNotice("");
    // The profile sits below the hero and search box; on a phone,
    // scrolling to the top left the opened profile just below the
    // fold. Bring the profile itself into view.
    scrollLater("profile"); }
  const userScanSeq = useRef(0);
  const scanMut = useMutation({
    mutationFn:(v:{username:string;force:boolean;bg?:boolean})=>api.searchProfile({username:v.username,force:v.force,background:!!v.bg}),
    onMutate:(v)=>{
      // A background newer-posts check must not invalidate a search
      // the reader started, or a profile open still loading: bumping
      // the sequence counters for it silently dropped that search
      // result and left the tapped row loading forever (round 24).
      // Background results are guarded by the on-screen account.
      if(!v.bg){ scanSeq.current+=1; openSeq.current+=1; userScanSeq.current=scanSeq.current; setUserScanPending(true); setSearchingName(v.username);
        // A deliberate search retires the previous error panel, a
        // tapped row still showing loading, and any profile summary
        // from earlier work: leaving them under the searching shell
        // showed two accounts' states at once (round 30). A
        // zero-found panel for another account is hidden while the
        // search runs instead of cleared, so its history entry
        // survives until the result replaces it.
        setPendingOpen(null); setScanError(null); setProfileNotice(null); }
      return scanSeq.current; },
    onSuccess:(r,_v,seq)=>{
      const tt=T[langRef.current];
      // Board totals refresh even when the reader has navigated away
      // from this search; only the screen takeover is guarded below.
      queryClient.invalidateQueries({queryKey:["cachedProfiles"]});
      // The exact-numbers pass is background work, not a screen
      // takeover: it must run even when the reader has already
      // navigated away from this first look, or the board keeps
      // listing-source numbers until the next top refresh. The
      // enrich result itself is guarded by the on-screen account
      // (round 27).
      if(r.needsEnrich) enrichMut.mutate(r.username);
      // A slower earlier search must not overwrite a newer one.
      // Background checks carry no sequence of their own and are
      // guarded by the on-screen account below instead.
      if(!_v.bg && seq!==scanSeq.current) return;
      if(_v.bg && selectedRef.current?.toLowerCase()!==r.username.toLowerCase()) return;
      if(r.status==="error"){
        // The error panel below carries this text; repeating it in the
        // notice box above showed the same paragraph twice (round 8).
        // A failed search for a new account also closes the previous
        // profile, like a zero-found search does, instead of leaving it
        // under the error panel.
        if(_v.bg){
          // Background work must not replace a correction or summary
          // the reader is looking at; only its own checking note.
          if(!noticeRef.current || noticeRef.current===tt.checkingNew || noticeRef.current===tt.cachedNote)
            setNotice(tt.cachedNote);
          return;
        }
        clearProfileNotices();
        setSelected(null); setLive(null); setNotFound(null); setNotFoundInfo(null);
        setScanError(r.username); setNotice(""); return;
      }
      // A foreground cooldown or cached-result note belongs inside
      // the profile it describes: the reader who tapped refresh is
      // looking at that profile, not at the page top (round 30).
      const fgMessage = !_v.bg && r.message
        ? (r.status==="cooldown"?tt.cooldown
          : r.message.includes("replies check failed")?tt.repliesCheckFailed
          : r.message.includes("has not served")?tt.waitingTop:tt.cachedNote) : null;
      if(_v.bg){
        if(r.message && (!noticeRef.current || noticeRef.current===tt.checkingNew || noticeRef.current===tt.cachedNote))
          setNotice(r.message.includes("replies check failed")?tt.repliesCheckFailed
            : r.message.includes("has not served")?tt.waitingTop:tt.cachedNote);
        else if(!r.message && noticeRef.current===tt.checkingNew) setNotice("");
      } else setNotice("");
            if(r.found===0){ clearProfileNotices();
        // A background check turning the open profile into a
        // zero-found panel must not steal focus or push a history
        // entry over whatever the reader is doing below (round 29).
        if(_v.bg){ suppressPanelFocusRef.current=true; replaceHistoryRef.current=true;
          if(!noticeRef.current || noticeRef.current===tt.checkingNew || noticeRef.current===tt.cachedNote)
            setNotice(r.scanned===0 && r.scanState==="complete" ? tt.emptyAccountSub
              : `${r.scanned} ${tt.scanned}. ${tt.noTapeOut}`); }
        else setProfileNotice({username:r.username,
          text:r.scanned===0 && r.scanState==="complete" ? tt.emptyAccountSub
            : `${r.scanned} ${tt.scanned}. ${tt.noTapeOut}`});
        setSelected(null); setLive(null); setScanError(null); setNotFound(r.username); setNotFoundInfo(r);
        // Foreground search only: a background check must not pull
        // the reader away from a form or section below (round 29).
        if(!_v.bg) scrollLater("not-found");
        return; }
      const prof = profileFromPosts(r.username, withSeed(r.username, r.posts as Post[]));
      const wasOther = selectedRef.current?.toLowerCase()!==r.username.toLowerCase();
      if(wasOther) clearProfileNotices();
      // A background check turning a zero-found panel into a profile
      // is the same background transition auto-continue makes: no
      // focus steal, no extra history entry whose back step lands
      // on the same account and appears broken (round 30).
      if(_v.bg && wasOther){ suppressProfileFocusRef.current=true; replaceHistoryRef.current=true; }
      // Refresh tapped inside the profile, or a search that scrolls
      // to a different profile: the note goes inside it. Searching
      // the account already open from the hero keeps the note at
      // the top, where the reader is looking.
      if(fgMessage){
        if(_v.force || wasOther) setProfileNotice({username:r.username,text:fgMessage});
        else setNotice(fgMessage);
      }
      setLive({profile:prof,coverage:covFrom(r)});
      setSelected(r.username); setNotFound(null); setNotFoundInfo(null); setScanError(null);
      if(wasOther && !_v.bg) scrollLater("profile");
    },
    onError:(_e,v,seq)=>{ const tt=T[langRef.current]; if(v.bg && selectedRef.current?.toLowerCase()!==v.username.toLowerCase()) return;
      // A slower earlier user search failing after a newer one started
      // must not overwrite the newer search's notice or panel.
      if(!v.bg && seq!==userScanSeq.current) return;
      if(v.bg){
        if(!noticeRef.current || noticeRef.current===tt.checkingNew || noticeRef.current===tt.cachedNote)
          setNotice(tt.cachedNote);
        return;
      }
      // Offline refresh of the profile on screen keeps that profile and
      // names the account in the notice; a failed search for a different
      // account gets the error panel with its retry button instead.
      if(selectedRef.current?.toLowerCase()===v.username.toLowerCase()){
        // A failed refresh reports inside the profile it was tapped
        // in; a failed search from the hero reports at the top.
        if(v.force) setProfileNotice({username:v.username,text:`@${v.username}: ${tt.scanFailed}`});
        else setNotice(`@${v.username}: ${tt.scanFailed}`);
        return;
      }
      clearProfileNotices();
      setSelected(null); setLive(null); setNotFound(null); setNotFoundInfo(null);
      setScanError(v.username); setNotice(""); },
    onSettled:(_d,_e,v,seq)=>{
      if(!v?.bg && seq===userScanSeq.current) { setUserScanPending(false); setSearchingName(null); } },
  });
  // Deliberate navigation away (leaderboard, add a post, methodology,
  // back, browser back) retires every pending screen takeover: a slow
  // search, cached open, paste or manual add finishing afterwards
  // still updates the board, but must not pull the reader back to
  // that account (round 26).
  function invalidatePendingNavigation(){
    interactedRef.current=true; navSeqRef.current+=1;
    scanSeq.current+=1; openSeq.current+=1;
    setUserScanPending(false); setSearchingName(null); setPendingOpen(null);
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
        const prof=profileFromPosts(r.username, withSeed(r.username, r.posts as Post[]));
        // Auto-continue turning a zero-found panel into a profile is
        // background work: it must not steal focus from a form the
        // reader is typing in below (round 28).
        if(selectedRef.current?.toLowerCase()!==r.username.toLowerCase()){
          suppressProfileFocusRef.current=true; replaceHistoryRef.current=true; clearProfileNotices();
        }
        setLive({profile:prof,coverage:covFrom(r)});
        setSelected(r.username); setNotFound(null); setNotFoundInfo(null);
      } else if(r.scanned>0){
        setNotFoundInfo(r);
      }
      // A manual continue reports inside the profile or panel the
      // button sits in; an auto batch only touches the page-top
      // note when nothing of the reader's is there (round 30).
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
    // One entry per running pass: two passes for the same account
    // used to share one entry, so the first to finish hid the
    // indicator while the second still ran (round 29).
    onMutate:(username)=>{ setExactFor(prev=>[...prev,username]); },
    onSuccess:(r)=>{
      queryClient.invalidateQueries({queryKey:["cachedProfiles"]});
      const current = selectedRef.current ?? notFoundRef.current;
      if(current?.toLowerCase()!==r.username.toLowerCase()) return;
      if(r.found>0){
        const prof=profileFromPosts(r.username, withSeed(r.username, r.posts as Post[]));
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
  // Leaving a profile before its auto-continue timer fires used to
  // strand that scan state forever: the key stayed marked as
  // continuing, so coming back never scheduled another batch. The
  // key is released on cleanup unless the batch actually fired, and
  // the stopped-retry count only grows on a real attempt, so
  // navigating back and forth cannot exhaust it (round 30).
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[notFound,notFoundInfo]);

  // Opening a cached profile shows it instantly; if the cache is older than
  // ten minutes, quietly check for newer posts behind it. Without this a
  // repeat search would show the same numbers forever.
  async function openCached(c:{username:string;fetchedAt:string|null;lastTopRefreshAt?:string|null},keepProfileNotice=false){
    interactedRef.current=true; remember(c.username); navSeqRef.current+=1;
    // A search started before this tap must not land afterwards and
    // replace the profile the reader just chose (round 26).
    scanSeq.current+=1; setUserScanPending(false); setSearchingName(null);
    setScanError(null);
    if(!keepProfileNotice) setProfileNotice(null);
    const seq = ++openSeq.current;
    // No scroll-to-top jump: the tapped row itself shows the loading
    // state, and the profile scrolls into view once it is ready.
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
      const prof = profileFromPosts(r.username, withSeed(r.username, r.posts as Post[]));
      setLive({profile:prof,coverage:covFrom(r)});
      openProfile(r.username,keepProfileNotice);
      // Age of the newest-end check, not of the last older-history
      // batch: a background batch minutes ago must not suppress the
      // newer-posts check on open (round 31).
      const topAt = c.lastTopRefreshAt ?? c.fetchedAt;
      const age = topAt ? Date.now()-Date.parse(topAt) : Infinity;
      if(age > 10*60*1000){
        // The checking indicator now sits inside the profile; a
        // second copy in the page-top notice only duplicated it.
        scanMut.mutate({username:c.username,force:false,bg:true});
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
  function onSearch(e:FormEvent){
    e.preventDefault();
    interactedRef.current=true; navSeqRef.current+=1;
    const q = parseUsernameInput(query);
    if(!q || !/^[A-Za-z0-9_]{1,15}$/.test(q)){
      // Submitting is deliberate navigation too: a search still in
      // flight must not land afterwards and replace the correction
      // message with that account (round 27).
      scanSeq.current+=1; openSeq.current+=1;
      setUserScanPending(false); setSearchingName(null); setPendingOpen(null);
      setProfileNotice(null);
      setNotice(t.invalidUser); return; }
    if(userScanPending && searchingName?.toLowerCase()===q.toLowerCase()) return;
    const cachedHit = (cachedProfiles.data?.profiles ?? []).find(p=>p.username.toLowerCase()===q.toLowerCase() && p.found>0);
    const hit = PROFILES.find(p=>p.username.toLowerCase()===q.toLowerCase());
        remember(cachedHit?.username ?? hit?.username ?? q);
        if(cachedHit){ openCached(cachedHit); return; }
    if(hit){ openProfile(hit.username); setNotice(t.checkingNew); scanMut.mutate({username:q,force:false}); return; }
    setNotice(fill(t.scanningUser,{name:q}));
    scanMut.mutate({username:q,force:false});
  }

  function openByName(name:string){
    const c=(cachedProfiles.data?.profiles??[]).find(x=>x.username.toLowerCase()===name.toLowerCase() && x.found>0);
    if(c){ openCached(c); return; }
    const hit=PROFILES.find(x=>x.username.toLowerCase()===name.toLowerCase());
    if(hit){ openProfile(hit.username); setNotice(t.checkingNew); scanMut.mutate({username:name,force:false}); return; }
    setNotice(fill(t.scanningUser,{name}));
    scanMut.mutate({username:name,force:false});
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);

  const covMap = useMemo(()=>{
    const m = new Map<string,Coverage>();
    for(const c of cachedProfiles.data?.profiles ?? []) m.set(c.username.toLowerCase(), covFrom(c));
    return m;
  },[cachedProfiles.data]);
  const allProfiles = useMemo(()=>{
    // Summaries already carry counted totals with likely choices applied.
    // Starter accounts merge their hand-checked seed posts by post
    // id, so nothing double counts and totals never drop below the
    // hand-checked figures.
    const cached=cachedProfiles.data?.profiles ?? [];
    const seedNames = new Set(PROFILES.map(p=>p.username.toLowerCase()));
    const summaryProfile=(username:string,count:number,views:number,likes:number,replies:number,reposts:number,from:string,to:string):Profile=>({
      username,posts:[],count,views,likes,replies,reposts,bookmarks:0,
      avg:avgOf(views,count),engagement:likes+replies+reposts,
      best:{username,date:"",title:"",url:`https://x.com/${username}`,views:0,likes:0,replies:0,reposts:0,bookmarks:0},
      from,to,rankViews:0});
    const seedMerged = PROFILES.map(seed=>{
      const c=cached.find(x=>x.username.toLowerCase()===seed.username.toLowerCase() && x.found>0);
      if(!c) return seed;
      // Merge hand-checked seed posts the same way the profile does:
      // absent from the scan they add in full, scanned as likely they
      // still count, and scanned with lower numbers the board keeps
      // the hand-checked figure instead of dropping below it the
      // moment the scan reaches that post (round 32).
      const scannedSeed=new Map((c.starterPosts??[]).map(x=>[x.id,x]));
      const extraSeed=seed.posts.filter(x=>{
        const s=scannedSeed.get(statusIdOf(x.url));
        return !s || !s.counted;
      });
      const dates=[c.from,c.to,...extraSeed.map(x=>x.date)].filter(Boolean).sort() as string[];
      const sum=(k:"views"|"likes"|"replies"|"reposts")=>extraSeed.reduce((a,x)=>a+x[k],0)
        + seed.posts.reduce((a,x)=>{
            const s=scannedSeed.get(statusIdOf(x.url));
            return a+(s&&s.counted?Math.max(0,x[k]-s[k]):0);
          },0);
      return summaryProfile(seed.username,c.count+extraSeed.length,
        c.views+sum("views"),c.likes+sum("likes"),c.replies+sum("replies"),c.reposts+sum("reposts"),
        dates[0]??"",dates[dates.length-1]??"");
    });
    const extra = cached
      .filter(c=>c.found>0 && !seedNames.has(c.username.toLowerCase()))
      .map(c=>summaryProfile(c.username,c.count,c.views,c.likes,c.replies,c.reposts,c.from??"",c.to??""));
    const merged=[...seedMerged,...extra].filter(p=>p.count>0);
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
  // Heavy profile derivations memoized: a lifetime profile carries
  // thousands of posts, and recomputing chart buckets, the filtered
  // list and reply counts on every render (each keystroke, notice or
  // background batch) made taps feel heavy on a phone (round 25).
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
  const requestMut = useMutation({ mutationFn:(username:string)=>api.requestTracking({username}),
    onSuccess:(d)=>{ setTrackNotice(d.duplicate?T[langRef.current].trackingAlready:T[langRef.current].requested); invalidate(); },
    onError:()=>setTrackNotice(T[langRef.current].saveFailed) });
  const addMut = useMutation({ mutationFn:(v:{username:string;url:string})=>api.addCommunityPost(v),
    onMutate:()=>navSeqRef.current,
    onSuccess:(d,v,navAtStart)=>{ const tt=T[langRef.current];
      const msg=d.duplicate?tt.alreadyCounted:tt.added; setManualNotice(msg); invalidate();
      // Beside its own form always; inside the profile it opens
      // while the reader is still where they submitted, so a late
      // completion does not drop a banner over a page they moved
      // to, and the summary is not left off screen at the page top
      // once the profile scrolls into view (rounds 27 and 30).
      if(navAtStart!==navSeqRef.current) return;
      const name=v.username.replace(/^@/,"");
      const hit=PROFILES.find(p=>p.username.toLowerCase()===name.toLowerCase());
      const cachedHit=(cachedProfiles.data?.profiles??[]).find(p=>p.username.toLowerCase()===name.toLowerCase()&&p.found>0);
      if(cachedHit){ openCached(cachedHit,true); setProfileNotice({username:cachedHit.username,text:msg}); }
      else if(hit){ openProfile(hit.username,true); setProfileNotice({username:hit.username,text:msg}); }
      else { clearProfileNotices(); setSelected(null); setLive(null); setNotFound(name); setNotFoundInfo(null);
        setProfileNotice({username:name,text:msg}); scrollLater("not-found"); } },
    onError:()=>setManualNotice(T[langRef.current].saveFailed) });

  const [links,setLinks] = useState("");
  // Preview parsing runs three regex passes over up to 30,000
  // characters; deferring it keeps typing itself instant on a
  // phone while the count catches up a frame later (round 38).
  const deferredLinks = useDeferredValue(links);
  const [listLimit,setListLimit] = useState(50);
  const [communityLimit,setCommunityLimit] = useState(50);
  useEffect(()=>{ setListLimit(50); setLikelyLimit(50); setCommunityLimit(50); setPostFilter(""); setPostSort("date"); },[selected,notFound]);
  const pasteLinkCount = useMemo(()=>new Set([...normalizeInput(deferredLinks).matchAll(/(?:^|[\s"'([{<:,;])(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i(?:\/web)?|[A-Za-z0-9_]{1,15})\/status\/(\d+)(?![A-Za-z0-9])/gi)].map(m=>m[1])).size,[deferredLinks]);
  const pastePreview = useMemo(()=>{
    const normalized=normalizeInput(deferredLinks);
    const all=[...normalized.matchAll(/(?:^|[\s"'([{<:,;])(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i(?:\/web)?|[A-Za-z0-9_]{1,15})\/status\/(\d+)(?![A-Za-z0-9])/gi)];
    const invalid=normalized.split(/\n/).map(x=>x.trim()).filter(Boolean)
      .filter(line=>!/(?:^|[\s"'([{<:,;])(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i(?:\/web)?|[A-Za-z0-9_]{1,15})\/status\/\d+(?![A-Za-z0-9])/i.test(line)).length;
    const accountByKey=new Map<string,string>();
    for(const m of normalized.matchAll(/(?:^|[\s"'([{<:,;])(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/\d+(?![A-Za-z0-9])/gi)){
      const name=m[1]??"";
      if(name && name.toLowerCase()!=="i" && !accountByKey.has(name.toLowerCase()))
        accountByKey.set(name.toLowerCase(),name);
    }
    const accounts=[...accountByKey.values()];
    return {invalid, duplicates:all.length-new Set(all.map(m=>m[1])).size, accounts};
  },[deferredLinks]);
  const linksMut = useMutation({ mutationFn:(v:string)=>api.addPostLinks({links:v}),
    onMutate:()=>navSeqRef.current,
    onSuccess:(r,_v,navAtStart)=>{
      const tt=T[langRef.current];
      queryClient.invalidateQueries({queryKey:["cachedProfiles"]});
      const summary=(r.added===0 && r.failed===0 && r.invalid===0 && r.skipped===0 && !r.duplicates && !r.refreshed ? tt.alreadyCounted
        : `${r.added} ${tt.posts} · ${r.failed} ${tt.failedLinks} · ${r.invalid} ${tt.invalidLinks}${r.skipped?` · ${r.skipped} ${tt.skippedLinks}`:""}${r.duplicates?` · ${r.duplicates} ${tt.duplicateLinks}`:""}${r.refreshed?` · ${r.refreshed} ${tt.refreshedLinks}`:""}`)
        + (r.profiles.length?` · ${r.profiles.map(p=>`@${p.username}`).join(", ")}`:"");
      setPasteNotice(summary);
      if(navAtStart!==navSeqRef.current) return;
      const first=r.profiles[0];
      if(first){ const prof=profileFromPosts(first.username, withSeed(first.username, first.posts as Post[]));
        setLive({profile:prof,coverage:covFrom(first)});
        openProfile(first.username,true);
        // Inside the opened profile, where the reader lands; the
        // form copy and page-top copy were both off screen.
        setProfileNotice({username:first.username,text:summary}); }
    },
    onError:()=>setPasteNotice(T[langRef.current].scanFailed) });
  const [form,setForm] = useState({username:"",url:""});
  const [manualField,setManualField] = useState<string|null>(null);
  function submitAdd(e:FormEvent){
    e.preventDefault();
    // Release hardening: the manual form asks only for the
    // username and post link. Date, title and metrics come
    // from the verified post on the server, so the form no
    // longer invites typed figures that would be ignored.
    const urlMatch = normalizeInput(form.url).trim().match(/^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/(?:i(?:\/web)?|([A-Za-z0-9_]{1,15}))\/status\/(\d+)(?:\/(?:photo|video)\/\d+)?\/?(?:\?.*)?$/i);
    const typedUser = parseUsernameInput(form.username);
    const userOk = /^[A-Za-z0-9_]{1,15}$/.test(typedUser);
    const handleMatches = !!urlMatch && (!urlMatch[1] || urlMatch[1].toLowerCase()===typedUser.toLowerCase());
    const badField = !userOk?t.username : !handleMatches?t.postUrl : null;
    if(badField){
      setManualField(badField);
      setManualNotice(`${fill(t.manualFieldError,{field:badField})} ${t.fillAll}`); return;
    }
    setManualField(null);
    addMut.mutate({ username:typedUser,
      url:`https://x.com/${urlMatch?.[1]??typedUser}/status/${urlMatch?.[2]??""}` });
  }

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
    // A failed draw or save must not leave both card buttons
    // disabled with a Preparing note forever (round 29).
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
    // Background batches rebuild the profile object often; repainting
    // the 1600x900 certificate only when a printed value actually
    // changed keeps scrolling smooth on a phone (round 20).
    const sig=[chosenProfile.username,chosenProfile.count,chosenProfile.views,chosenProfile.likes,
      chosenProfile.replies,chosenProfile.best.url,chosenProfile.best.views,chosenProfile.best.title,
      chosenProfile.best.likes,chosenProfile.best.replies,chosenProfile.best.date,
      chosenProfile.from,chosenProfile.to,lang,isDisplayComplete(coverage),displayRank,
      coverage?.source==="scanned"?coverage.scanned:"",isHistoryComplete(coverage),
      // The seal is stamped with today's date; without the date in
      // the signature a page left open past midnight kept yesterday's
      // seal in the preview while the download stamped today.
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
  const prevNotFoundRef = useRef<string|null>(null);
  useEffect(()=>{
    // Auto-fill the tracking form for the account on screen, but
    // never overwrite a name the reader has typed themselves when a
    // background transition changes the panel (round 29).
    const prev=prevNotFoundRef.current;
    prevNotFoundRef.current=notFound;
    if(notFound) setRequestName(cur=>
      !cur.trim() || cur===`@${prev}` ? `@${notFound}` : cur);
  },[notFound]);
  const profileNoticeBox=(name:string)=> profileNotice && profileNotice.username.toLowerCase()===name.toLowerCase() ? (
    <p role="status" className="mt-4 rounded-[3px] border border-t-2 px-4 py-3.5 text-sm leading-relaxed"
      style={{borderColor:"var(--border)",borderTopColor:"var(--text)",background:"var(--surface)",color:"var(--text)"}}>{profileNotice.text}</p>
  ) : null;
  const inputCls = "min-h-12 w-full rounded-[3px] border px-4 text-base outline-none";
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
          </p>
          </div>
          <div className="hero-action">
          <form onSubmit={onSearch} className="search-form mt-2 flex flex-wrap gap-2">
            <label className="search-label" htmlFor="username-search">{t.searchLabel}</label>
            <input id="username-search" aria-label={t.searchLabel} aria-invalid={notice===t.invalidUser}
              aria-describedby={notice?"page-notice":undefined} value={query} onChange={e=>{setQuery(e.target.value); if(notice===t.invalidUser) setNotice("");}}
              placeholder={t.placeholder} autoComplete="off" autoCapitalize="none"
              className="search-input min-h-14 min-w-0 flex-1 basis-40 border-[1.5px] px-4 text-lg outline-none"
              style={{background:"var(--surface)",borderColor:"var(--text)",color:"var(--text)"}} />
            <button type="submit" aria-label={t.search} aria-busy={userScanPending} className="btn-ink btn-primary min-h-14 shrink-0 px-8 text-base font-bold tracking-wide"
              style={{background:"var(--brass)",color:"#ffffff"}}>{userScanPending?t.scanning:t.search}</button>
          </form>
          {recent.length>0 && !query.trim() && (
            <p className="recent-row mt-3 flex flex-wrap items-center gap-x-2 gap-y-2 text-sm leading-none" aria-label={t.recent}>
              <span className="text-xs font-bold uppercase tracking-[0.1em]" style={{color:"var(--dim)"}}>{t.recent}</span>
              {recent.slice(0,2).map(name=>(
                <button key={name} type="button" aria-label={`@${name}`}
                  onClick={()=>{ setQuery(name); openByName(name); }}
                  className="recent-pill min-w-11 px-3 text-left font-semibold" style={{color:"var(--accent)"}}>@{name}{(()=>{const known=cachedProfiles.isPending?undefined:allProfiles.find(x=>x.username.toLowerCase()===name.toLowerCase()); return known?<span className="num text-xs font-normal" style={{color:"var(--dim)",textDecoration:"none",display:"inline-block"}}> {fmt(known.count)} {known.count===1?t.postOne:t.posts}</span>:null;})()}</button>
              ))}
              <button type="button" aria-label={t.clearRecent}
                onClick={()=>{ setRecent([]); try{ localStorage.removeItem("tapeout-voice-recent"); }catch{ /* ignore */ } document.getElementById("username-search")?.focus(); }}
                className="recent-clear min-w-11 px-2 text-left underline underline-offset-4" style={{color:"var(--dim)"}}>{t.clearRecent}</button>
            </p>
          )}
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
          {scanMut.isPending && searchingName && profile?.username.toLowerCase()!==searchingName.toLowerCase() && (
            <SearchShell name={searchingName} lang={lang} />
          )}
        </section>

        {scanError && (
          <section className="mt-8 border-t-2 pt-6" style={{borderColor:"var(--text)"}} aria-live="polite">
            <h2 ref={panelHeadingRef} tabIndex={-1} className="serif text-[1.75rem] font-bold tracking-tight outline-none">@{scanError}</h2>
            <p className="mt-2 leading-relaxed" style={{color:"var(--dim)"}}>{t.scanFailed}</p>
            <p className="mt-2 leading-relaxed" style={{color:"var(--dim)"}}>{t.queuedNote}</p>
            <button type="button" aria-label={t.retry} disabled={userScanPending && searchingName?.toLowerCase()===scanError.toLowerCase()}
              onClick={()=>scanMut.mutate({username:scanError,force:true})}
              className="btn-ink mt-4 min-h-12 rounded-[3px] px-7 font-bold" style={{background:"var(--text)",color:"var(--bg)"}}>{userScanPending && searchingName?.toLowerCase()===scanError.toLowerCase()?t.scanning:t.retry}</button>
          </section>
        )}
        {notFound && !(searchingName && searchingName.toLowerCase()!==notFound.toLowerCase()) && (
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
            {notFoundInfo && notFoundInfo.scanState!=="complete" && (
              <button type="button" aria-label={t.continueScan} disabled={continueMut.isPending && continueMut.variables?.username.toLowerCase()===notFound.toLowerCase()}
                onClick={()=>continueMut.mutate({username:notFound,manual:true})}
                className="btn-ink mt-4 min-h-12 rounded-[3px] px-7 font-bold disabled:opacity-40" style={{background:"var(--accent)",color:"var(--on-accent)"}}>
                {continueMut.isPending && continueMut.variables?.username.toLowerCase()===notFound.toLowerCase()?t.scanning:t.continueScan}
              </button>
            )}
            {communityFor(notFound).length>0 && (
              <div className="mt-4">
                <p className="font-semibold">{t.communityTotals}: <span className="num">{communityFor(notFound).length} {t.posts} · {fmt(communityFor(notFound).reduce((s,p)=>s+p.views,0))} {t.views}</span></p>
                <ul className="mt-2">{communityFor(notFound).slice(0,communityLimit).map(p=>(
                  <li key={p.id} className="border-t py-3" style={{borderColor:"var(--border)"}}>
                    <span className="mr-2 text-[0.6875rem] font-bold uppercase tracking-[0.08em]" style={{color:"var(--warn)"}}>{t.community} · {t.notVerified}</span>
                    <a href={p.url} target="_blank" rel="noreferrer" className="block py-3 font-semibold underline underline-offset-2 [overflow-wrap:anywhere]">{p.title}</a>
                    <span className="num block text-sm" style={{color:"var(--dim)"}}>{fmtDate(p.date,lang)} · {fmt(p.views)} {t.views} · {fmt(p.likes)} {t.likes} · {fmt(p.replies)} {t.comments}</span>
                  </li>))}
                </ul>
                {communityFor(notFound).length>communityLimit && (
                  <button type="button" aria-label={t.showMore} onClick={()=>setCommunityLimit(n=>n+100)}
                    className="btn-ink mt-4 min-h-12 w-full rounded-[3px] border font-bold sm:w-auto sm:px-8"
                    style={{borderColor:"var(--text)",color:"var(--text)"}}>{t.showMore} ({communityFor(notFound).length-communityLimit})</button>
                )}
              </div>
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
            {/* Why this profile is Partial when a feed waits for the
                listing source or the replies recheck failed: the
                stopped label alone did not say (round 34). Hidden
                when the same note already sits in the profile
                notice above. */}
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
            {scanMut.isPending && scanMut.variables?.bg && scanMut.variables.username.toLowerCase()===profile.username.toLowerCase() && (
              <p className="mt-1 flex items-center gap-2 text-sm" style={{color:"var(--dim)"}} aria-live="polite">
                <span className="inline-block h-2.5 w-2.5 shrink-0 animate-pulse rounded-full" style={{background:"var(--accent)"}} />
                {t.checkingNew}
              </p>
            )}
            {coverage.source==="seed" ? (
              <p className="num mt-3 text-sm leading-relaxed" style={{color:"var(--dim)"}}>{t.seedNote}</p>
            ) : (
              <ScanProgress cov={coverage} found={coverage.found ?? profile.count} counted={chosenProfile.count} likely={likelyPosts.filter(x=>!decisionMap.get(statusIdOf(x.url))).length} lang={lang} scanning={continueMut.isPending && continueMut.variables?.username.toLowerCase()===profile.username.toLowerCase()} />
            )}
            {coverage.source==="scanned" && coverage.found!==undefined && profile.count>coverage.found && (
              <p className="num mt-2 text-sm leading-relaxed" style={{color:"var(--dim)"}}>
                {fill(t.seedExtraNote,{n:fmt(profile.count-coverage.found)})}
              </p>
            )}
            {isStaleTop(coverage.scannedTo) && coverage.source==="scanned" && !isHistoryComplete(coverage) && (
              <p className="mt-3 rounded-[3px] px-4 py-3 text-sm leading-relaxed"
                style={{background:"var(--warn-bg)",color:"var(--warn)"}}>
                {fill(t.staleNote,{date:fmtDate(coverage.scannedTo??"",lang)})}
              </p>
            )}
            <div className="profile-actions mt-4 flex flex-wrap gap-2">
              <button type="button" aria-label={t.refresh} disabled={userScanPending && searchingName?.toLowerCase()===profile.username.toLowerCase()}
                onClick={()=>{ setNotice(""); scanMut.mutate({username:profile.username,force:true}); }}
                className="btn-ink min-h-12 flex-1 basis-48 rounded-[3px] border px-5 text-sm font-bold sm:flex-none sm:basis-auto" style={{borderColor:"var(--text)",color:"var(--text)"}}>
                {userScanPending && searchingName?.toLowerCase()===profile.username.toLowerCase()?`${t.refresh} · ${t.scanning}`:t.refresh}
              </button>
              {coverage.source==="scanned" && coverage.scanState!=="complete" && (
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
            <p className="num mt-3 text-sm" style={{color:"var(--dim)"}}>{rangeLabel(chosenProfile,lang) ? `${rangeLabel(chosenProfile,lang)} · ` : ""}{t.trackedOnly} · {coverage.source==="scanned"
                ? fill(chosenProfile.count===1?t.statCaptionOne:t.statCaption,{count:fmt(chosenProfile.count),scanned:fmt(coverage.scanned),state:isDisplayComplete(coverage)?t.lifetimeBadge:t.partialBadge})
                : fill(chosenProfile.count===1?t.chartCaptionOne:t.chartCaption,{count:fmt(chosenProfile.count),range:rangeLabel(chosenProfile,lang),state:isDisplayComplete(coverage)?t.lifetimeBadge:t.partialBadge})}</p>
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
                {decisionNotice && <p role="alert" className="mt-2 text-sm" style={{color:"var(--warn)"}}>{decisionNotice}</p>}
                <ul className="mt-2">{likelyPosts.slice(0,likelyLimit).map(p=>(
                  <li key={p.url} className="border-t py-4" style={{borderColor:"var(--border)"}}>
                    <span className="mr-2 text-[0.6875rem] font-bold uppercase tracking-[0.08em]" style={{color:"var(--warn)"}}>{t.likely}{p.signal?` · ${signalText(p.signal,lang)}`:""}</span>
                    {decisionMap.get(statusIdOf(p.url)) && <span className="mr-2 text-xs font-semibold" style={{color:"var(--accent)"}}>{t.included}</span>}
                    <a href={p.url} target="_blank" rel="noreferrer" className="block py-3 font-semibold leading-snug underline underline-offset-2 [overflow-wrap:anywhere]">{p.title}</a>
                    <p className="num mt-1 text-sm" style={{color:"var(--dim)"}}>{fmtDate(p.date,lang)} · {fmt(p.views)} {t.views} · {fmt(p.likes)} {t.likes} · {fmt(p.replies)} {t.comments}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button type="button" aria-label={`${t.include} ${p.title}`} aria-pressed={!!decisionMap.get(statusIdOf(p.url))} disabled={pendingDecisions.has(`${profile.username.toLowerCase()}:${statusIdOf(p.url)}`)}
                        onClick={()=>decisionMut.mutate({username:profile.username,url:p.url,included:true})}
                        className="btn-ink min-h-11 flex-1 rounded-[3px] px-5 text-sm font-bold sm:flex-none" style={{background:"var(--accent)",color:"var(--on-accent)"}}>{t.include}</button>
                      <button type="button" aria-label={`${t.exclude} ${p.title}`} aria-pressed={!decisionMap.get(statusIdOf(p.url))} disabled={pendingDecisions.has(`${profile.username.toLowerCase()}:${statusIdOf(p.url)}`)}
                        onClick={()=>decisionMut.mutate({username:profile.username,url:p.url,included:false})}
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
            {communityFor(profile.username).length>0 && (
              <>
                <h3 className="serif mt-12 text-[1.625rem] font-bold tracking-tight">{t.communityTotals}</h3>
                <p className="num mt-1 text-sm" style={{color:"var(--dim)"}}>{communityFor(profile.username).length} {t.posts} · {fmt(communityFor(profile.username).reduce((s,p)=>s+p.views,0))} {t.views} · {fmt(communityFor(profile.username).reduce((s,p)=>s+p.likes,0))} {t.likes} · {fmt(communityFor(profile.username).reduce((s,p)=>s+p.replies,0))} {t.comments}
                  {(community.data?.postsTotal??0)>(community.data?.posts.length??0) && <> · {fill(t.communityShowing,{shown:fmt(community.data?.posts.length??0),total:fmt(community.data?.postsTotal??0)})}</>}</p>
                <ul className="mt-2">{communityFor(profile.username).slice(0,communityLimit).map(p=>(
                  <li key={p.id} className="border-t py-3.5" style={{borderColor:"var(--border)"}}>
                    <span className="mr-2 text-[0.6875rem] font-bold uppercase tracking-[0.08em]" style={{color:"var(--warn)"}}>{t.community} · {t.notVerified}</span>
                    <a href={p.url} target="_blank" rel="noreferrer" className="block py-3 font-semibold underline underline-offset-2 [overflow-wrap:anywhere]">{p.title}</a>
                    <p className="num mt-1 text-sm" style={{color:"var(--dim)"}}>{fmtDate(p.date,lang)} · {fmt(p.views)} {t.views} · {fmt(p.likes)} {t.likes} · {fmt(p.replies)} {t.comments} · {fmt(p.reposts)} {t.reposts}</p>
                  </li>))}
                </ul>
                {communityFor(profile.username).length>communityLimit && (
                  <button type="button" aria-label={t.showMore} onClick={()=>setCommunityLimit(n=>n+100)}
                    className="btn-ink mt-4 min-h-12 w-full rounded-[3px] border font-bold sm:w-auto sm:px-8"
                    style={{borderColor:"var(--text)",color:"var(--text)"}}>{t.showMore} ({communityFor(profile.username).length-communityLimit})</button>
                )}
              </>
            )}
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
            {/* While the first load runs, allProfiles holds only
                the four starter accounts, so the summary line
                read as a four-account board with starter totals
                (round 130 capture). Say loading instead until
                the real totals land; a failed load with no data
                says so the same way. */}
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
                  {/^[A-Za-z0-9_]{1,15}$/.test(parseUsernameInput(boardFilter)) && (
                    <button type="button" aria-label={fill(t.searchThisName,{name:parseUsernameInput(boardFilter)})}
                      onClick={()=>{ const name=parseUsernameInput(boardFilter); setQuery(name); setBoardFilter(""); openByName(name); }}
                      className="font-bold underline underline-offset-4" style={{color:"var(--accent)"}}>{fill(t.searchThisName,{name:parseUsernameInput(boardFilter)})}</button>
                  )}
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
                      else { setLive(null); openProfile(p.username); setNotice(t.checkingNew); scanMut.mutate({username:p.username,force:false}); }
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
                            : t.seedNote}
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

        {community.isError && (
          <p className="mt-8 flex flex-wrap items-center gap-3 text-sm" role="alert" style={{color:"var(--warn)"}}>
            {t.communityError}
            <button type="button" aria-label={t.retryLoad} onClick={()=>community.refetch()}
              className="font-bold underline underline-offset-4">{t.retryLoad}</button>
          </p>
        )}
        {decisions.isError && (
          <p className="mt-8 flex flex-wrap items-center gap-3 text-sm" role="alert" style={{color:"var(--warn)"}}>
            {t.decisionsError}
            <button type="button" aria-label={t.retryLoad} onClick={()=>decisions.refetch()}
              className="font-bold underline underline-offset-4">{t.retryLoad}</button>
          </p>
        )}
        <section className="add-panel mt-12 border-t pt-8" id="add-post" style={{borderColor:"var(--border)"}}>
          <h2 className="serif text-[1.625rem] font-bold tracking-tight">{t.pasteLinks}</h2>
          <p className="mt-2 max-w-[38rem] leading-[1.7]" style={{color:"var(--dim)"}}>{t.pasteSub}</p>
          <textarea {...FIELDS.addPostLinks.links} id="paste-links" aria-label={t.pasteField} aria-describedby="paste-preview" value={links} onChange={e=>setLinks(e.target.value)}
            onKeyDown={e=>{ if((e.ctrlKey||e.metaKey)&&e.key==="Enter"&&links.trim()&&!linksMut.isPending){ e.preventDefault(); linksMut.mutate(links); } }}
            placeholder={t.pastePlaceholder} rows={3}
            className="num mt-4 w-full rounded-[3px] border px-4 py-3 leading-relaxed outline-none" style={inputStyle} />
          {/* Reserved line so the count appearing on the first typed
              character does not push the button down. */}
          <p id="paste-preview" className="num mt-2 min-h-5 text-sm" style={{color:"var(--dim)"}}>
            {links.trim() ? (pasteLinkCount===1 ? t.pasteOne : fill(t.pasteMany,{n:pasteLinkCount})) : ""}
            {pastePreview.accounts.length>0 && <> · {fill(t.pasteAccounts,{names:pastePreview.accounts.slice(0,5).map(x=>`@${x}`).join(", ")})}</>}
            {pasteLinkCount>100 ? t.pasteCap : ""}
            {pastePreview.invalid>0 && <> · {fill(t.pasteInvalidPreview,{n:pastePreview.invalid})}</>}
            {pastePreview.duplicates>0 && <> · {fill(t.pasteDuplicatePreview,{n:pastePreview.duplicates})}</>}
          </p>
          {pasteNotice && <p role="status" className="mt-4 rounded-[3px] border border-t-2 px-4 py-3.5 text-sm leading-relaxed"
            style={{borderColor:"var(--border)",borderTopColor:"var(--text)",background:"var(--surface)"}}>{pasteNotice}</p>}
          <button type="button" aria-label={t.pasteBtn} disabled={linksMut.isPending||!links.trim()}
            onClick={()=>linksMut.mutate(links)}
            className="btn-ink mt-3 min-h-12 w-full rounded-[3px] font-bold disabled:opacity-40 sm:w-auto sm:px-8"
            style={{background:"var(--text)",color:"var(--bg)"}}>
            {linksMut.isPending?`${t.scanning} (${Math.min(pasteLinkCount,100)})`:t.pasteBtn}
          </button>
        </section>

        <section className="forms-panel mt-12 grid gap-10 border-t pt-8 sm:grid-cols-2" style={{borderColor:"var(--border)"}}>
          <form className="form-card" noValidate onSubmit={(e)=>{e.preventDefault(); const u=parseUsernameInput(requestName);
            if(!/^[A-Za-z0-9_]{1,15}$/.test(u)){ setTrackNotice(t.requestInvalid); return; }
            requestMut.mutate(u);}}>
            <h2 className="serif text-[1.375rem] font-bold tracking-tight">{t.requestTracking}</h2>
            <p className="mt-2 text-sm leading-relaxed" style={{color:"var(--dim)"}}>{t.requestTrackingSub}</p>
            <label className="mt-4 block text-sm font-semibold" htmlFor="request-username">{t.username}</label>
            <input {...FIELDS.requestTracking.username} id="request-username" aria-label={`${t.requestTracking} ${t.username}`}
              aria-invalid={trackNotice===t.requestInvalid} aria-describedby={trackNotice?"track-notice":undefined}
              value={requestName}
              onChange={e=>{setRequestName(e.target.value); if(trackNotice===t.requestInvalid) setTrackNotice("");}}
              placeholder="@username" autoComplete="off" autoCapitalize="none" spellCheck={false} className={`mt-1 ${inputCls}`} style={inputStyle} />
            <button type="submit" aria-label={t.requestBtn} disabled={requestMut.isPending}
              className="btn-ink mt-4 min-h-12 w-full rounded-[3px] border font-bold" style={{borderColor:"var(--text)",color:"var(--text)"}}>{requestMut.isPending?t.saving:t.requestBtn}</button>
            {trackNotice && <p id="track-notice" role="status" className="mt-3 text-sm leading-relaxed" style={{color:"var(--dim)"}}>{trackNotice}</p>}
            {(community.data?.requestsTotal??community.data?.requests.length??0)>0 && (
              <p className="num mt-3 text-sm" style={{color:"var(--dim)"}}>{(community.data?.requestsTotal??community.data?.requests.length??0)===1?t.requestsShowingOne:fill(t.requestsShowing,{total:fmt(community.data?.requestsTotal??community.data?.requests.length??0)})} {community.data?.requests.slice(0,5).map(r=>`@${r.username}`).join(", ")}</p>
            )}
          </form>

          <form className="form-card" noValidate onSubmit={submitAdd}>
            <h2 className="serif text-[1.375rem] font-bold tracking-tight">{t.manualFallback}</h2>
            <p className="mt-2 text-sm leading-relaxed" style={{color:"var(--dim)"}}>{t.addPostSub}</p>
            {([
              ["username",t.username,"@username"],["url",t.postUrl,"https://x.com/name/status/123"],
            ] as const).map(([k,label,ph])=>(
              <div key={k} className="mt-3">
                <label className="block text-sm font-semibold" htmlFor={`add-${k}`}>{label}</label>
                <input {...(k==="username"?FIELDS.addCommunityPost.username:FIELDS.addCommunityPost.url)} id={`add-${k}`} aria-label={label} aria-invalid={manualField===label} aria-describedby={manualNotice?"manual-notice":undefined} type="text" placeholder={ph} value={form[k]}
                  autoComplete="off" autoCapitalize="none" spellCheck={false}
                  inputMode={k==="url"?"url":undefined}
                  onChange={e=>{setForm(f=>({...f,[k]:e.target.value})); if(manualField===label) setManualField(null);}}
                  className={`mt-1 ${inputCls}`} style={inputStyle} />
              </div>
            ))}
            <button type="submit" aria-label={t.addBtn} disabled={addMut.isPending}
              className="btn-ink mt-4 min-h-12 w-full rounded-[3px] border font-bold" style={{borderColor:"var(--text)",color:"var(--text)"}}>{addMut.isPending?t.saving:t.addBtn}</button>
            {manualNotice && <p id="manual-notice" role="status" className="mt-3 text-sm leading-relaxed" style={{color:"var(--dim)"}}>{manualNotice}</p>}
          </form>
        </section>

        <section className="method-panel mt-12 border-t pt-8" id="methodology" style={{borderColor:"var(--border)"}}>
          <h2 className="serif text-[1.75rem] font-bold tracking-tight">{t.methodology}</h2>
          <p className="method-lead mt-3 max-w-[38rem] border-l-2 pl-4 text-[1.0625rem] font-semibold leading-[1.65]" style={{borderColor:"var(--accent)"}}>{t.methodLead}</p>
          {Date.now()<Date.parse("2026-12-29T02:00:00Z") && (
            <p className="mt-3 max-w-[38rem] border px-4 py-3 text-sm leading-[1.7]" style={{borderColor:"var(--warn)",color:"var(--dim)"}}>{t.sprintNote}</p>
          )}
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
