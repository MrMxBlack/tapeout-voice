import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { and, asc, desc, eq, gt, inArray, isNotNull, isNull, lt, ne, or, sql } from "drizzle-orm";
import * as schema from "./schema";

const usernameSchema = z.string().trim().min(1).max(64).regex(/^@?[A-Za-z0-9_]{1,15}$/, "Invalid account name");

const SPRINT_END_MS = Date.parse("2026-12-31T02:00:00Z");
const inSprint = () => Date.now() < SPRINT_END_MS;

const scannedPost = z.object({
  username: z.string(), date: z.string(), title: z.string(), url: z.string(),
  views: z.number(), likes: z.number(), replies: z.number(), reposts: z.number(), bookmarks: z.number(),
  tier: z.enum(["confirmed","likely"]).default("confirmed"),
  signal: z.string().default(""),
  kind: z.enum(["post","reply"]).default("post"),
  mentions: z.array(z.string()).default([]),
});
type ScannedPost = z.infer<typeof scannedPost>;

const profileResult = z.object({
  status: z.enum(["ok", "cached", "cooldown", "error"]),
  username: z.string(),
  scanned: z.number(),
  scannedFrom: z.string().nullable(),
  scannedTo: z.string().nullable(),
  found: z.number(),
  posts: z.array(scannedPost),
  fetchedAt: z.string().nullable(),
  message: z.string().nullable(),
  provider: z.string().nullable(),
  scanState: z.enum(["partial","complete","stopped"]).default("partial"),
  postsScanned: z.number().default(0),
  repliesScanned: z.number().default(0),
  postsFrom: z.string().nullable().default(null),
  repliesFrom: z.string().nullable().default(null),
  postsTo: z.string().nullable().default(null),
  repliesTo: z.string().nullable().default(null),
  repliesState: z.enum(["pending","partial","complete","stopped"]).default("pending"),
  mainState: z.enum(["partial","complete","stopped"]).default("partial"),
  needsEnrich: z.boolean().default(false),
  totalPosts: z.number().nullable().default(null),
});
type ProfileResult = z.infer<typeof profileResult>;

const CONFIRMED = ["tapeout.net","tapeoutworld","tapecode","tape code","tape-code","tape_code","tapehub","tape hub","tape hubs","tape-hub","tape_hub","tapedb","tape db","tape dbs","tape-db","tape_db","tapetape","tape tape","tape tapes","tape-tape","tape_tape","tapesend","tape send","tape sends","tape-send","tape_send","tapeswarm","tape swarm","tape swarms","tape-swarm","tape_swarm","tapelaunch","tapelaunches","tape launch","tape launches","tape-launch","tape-launches","tape_launch","tape_launches","tapemine","tape mine","tape mines","tape-mine","tape_mine","tapefoundry","tapefoundries","tape foundry","tape foundries","tape-foundry","tape-foundries","tape_foundry","tape_foundries","taperelay","tape relay","tape relays","tape-relay","tape_relay","tapefly","tapeflies","tape fly","tape flies","tape-fly","tape-flies","tape_fly","tape_flies","tapeai","tape ai","tape ais","tape-ai","tape_ai","youtape","you-tape","you_tape","tapecircle","tape circle","tape circles","tape-circle","tape_circle","emberworld","ember world","ember worlds","ember-world","ember_world","suncrown","sun crown","sun crowns","sun-crown","sun_crown","agentfly","agentflies","agent fly","agent flies","agent-fly","agent-flies","agent_fly","agent_flies","stegovault","stego vaults","stego vault","stego-vault","stego_vaults","stego_vault","rig bridge","rig bridges","rigbridge","rig-bridge","rig_bridge","silicube","sili cube","sili cubes","sili-cube","sili_cube","game1501","game_1501",
  "tapegit","tapeliquid","tapefomo","tapeearn","tapesurge",
  "tapeexit","tapeyield","tapebounty","tapefilabs","tapehermes",
  "tapepetdao","tape_pool","tapeqr","tapeid","tapetokfun","tapemecha",
  "emberworldx",
  "tapepool","tapegame","tapexo","tapebit","tapeflow",
  "tapenote","tapekit","tapetok","tapeaiagent","tapeupio",
  "tapeoracle","tapewin","tapekey","tapestream",
  "tapemonkey","tapezero",
  "tapefour","tapeapi","bemtranslate","tapetalk","tapemind",
  "tapecard","tapexnome","tapeshop","tapefi","tapeveil",
  "cotape","alephtape","khasiontape","bemgogogo","bemdomains",
  "gbem","tapepack","tapepost","tapenow","tapeauth",
  "tapebank","tapenft","tapekoala","tapeoutscan",
  "tapeoutdao","tapeoutnft","tapeoutmarket",
  "tapedesk","tapenode","tapenews","tapesign","taperobot",
  "tapestore","tapeiot","tapelock","taperun","tapelaunchbot",
  "tpbem","tapecodetest1",
  "tapesmart","tapebrowser","tapeweb","tapechat",
  "tapeinfo","tapemx","tapedefense","tapewiki",
  "tapecampaign","tapesynth","tapedeck","tapefun",
  "tapeouttranslate","tapeoutfi","tapeoutexplorer",
  "forgeout","openyoutape","tapemkt",
  "siliconzero","owlgate","fabx","ignix","antnestwars",
  "hashport","toshx","voxro","shieldsuite",
  "toposats","chessarena","openhype","aurum desk",
  "simanlabs","siman labs","fuseboxhq","usefusebox.com",
  "lingxipet","aurumdesk",
  "aurumcore",
  "firsto","firsto.ai","nodi","chipet","cerebr",
  "siroccofinance","app.sirocco.finance",
  "烈日王城","余烬世界","拼好矿",
  "genesis transistor","genesis transistors","创世晶体管",
  "gtapeout",
  "一城一桌","蚁巢战争",
  "tapeoutx",
  "fab x",
  "tapeseek",
  "tapemicro",
  "tapeforge",
  "tapeteam","relaywatch","taoeteam","sonicmint","flapout",
  "tapeup.io",
  "tapeoutbracelet",
  "gbemn","gnbem","tapeworker","tapeverify","tapepay",
  "tapewatch","tapeswap",
  "siliconx","silicon x","anome",
  "viperx","orderguard","lotgate","gmbem","koalatapeai",
  "bem-draw",
  "atropyle",
  "ecosystem radar","agent factory","创世nft","创世 nft",
  "tapqq","topeout","topworld","tape4fun.com",
  "tapeindex","taperank","tapecam","emberpass",
  "agentflybloodline",
  "tapereels","tapeaccount","tapebook","tapedaily",
  "tapeagent","tapelive","tapetube","tapeacquire",
  "taperadar","tapebox"];
const WORD_CHAR = /[a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏]/;
function hasBounded(h:string, needle:string): boolean {
  let from=0;
  for(;;){
    const i=h.indexOf(needle,from);
    if(i<0) return false;
    const before=i===0?"":h[i-1]!;
    const after=h[i+needle.length]??"";
    const digitOk=!/[0-9]$/.test(needle);
    const digitYear=(from:number)=>{
      let j=from;
      if(h[j]==="_" || h[j]==="-") j++;
      if(!/[0-9]/.test(h[j]??"")) return false;
      if(j===from && !digitOk) return false;
      while(/[0-9]/.test(h[j]??"")) j++;
      return !WORD_CHAR.test(h[j]??"");
    };
    if(!WORD_CHAR.test(before) && (!WORD_CHAR.test(after) || digitYear(i+needle.length))) return true;
    if(!needle.includes(" ") && !WORD_CHAR.test(before) && after==="s"
      && (!WORD_CHAR.test(h[i+needle.length+1]??"")
        || digitYear(i+needle.length+1))) return true;
    from=i+1;
  }
}
function detectTier(text:string): {tier:"confirmed"|"likely";signal:string}|null {
  const stripElectronics=(s:string)=>s
    .replace(/tiny[-_ ]?tape[-_ ]?outs?/gi," ")
    .replace(/\bchip tape[-_ ]?outs?\b/gi," ");
  const normalized = stripElectronics(
    text.normalize("NFKC").replace(/[\u200b-\u200d\ufeff\u00ad]/g,""));
  const h = normalized.toLowerCase();
  if(/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])tape[-_]?outs?(?:(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])|_?\d+(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏]))/.test(h)) return {tier:"confirmed",signal:"tapeout"};
  if(/(?<![A-Za-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])TapeOut[A-Z]/.test(normalized)) return {tier:"confirmed",signal:"tapeout"};
  if(/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])[@#]tapeout(?!put)[a-z0-9_]+/.test(h)) return {tier:"confirmed",signal:"tapeout"};
  if(/(?<![A-Za-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])[Tt]apeUP(?![a-z])/.test(normalized))
    return {tier:"confirmed",signal:"TapeUP"};
  if(/(?<![A-Za-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])TUDA(?![a-z0-9_])/.test(normalized))
    return {tier:"confirmed",signal:"TUDA"};
  for(const m of h.matchAll(/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])[@#]([a-z0-9_]{1,15})(?![a-z0-9_])/g)){
    const handle=m[1]??"";
    if(handle==="coinop_tape" || (isEcosystemHandle(handle) && !handle.startsWith("coinop")))
      return {tier:"confirmed",signal:`@${handle}`};
  }
  if(/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])\$bems?(?:(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])|_?\d+(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏]))/.test(h)) return {tier:"confirmed",signal:"$bem"};
  if(/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])\$fab(?:(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])|_?\d+(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏]))/.test(h)) return {tier:"confirmed",signal:"$fab"};
  if(/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])\$ignix(?:(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])|_?\d+(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏]))/.test(h)) return {tier:"confirmed",signal:"$ignix"};
  if(/\.bem(?![a-z0-9_])/.test(h)) return {tier:"confirmed",signal:".bem"};
  if(/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])game[- ]1501s?(?:(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])|[_-]\d+(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏]))/.test(h)) return {tier:"confirmed",signal:"game-1501"};
  for(const k of CONFIRMED) if(hasBounded(h,k)) return {tier:"confirmed",signal:k};
  if(/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])dewebs?(?:(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])|_?\d+(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏]))/.test(h)) return {tier:"confirmed",signal:"deweb"};
  const likely: [boolean,string][] = [
    [/(?<![a-z0-9_$À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])bems?(?:(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])|_?\d+(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏]))/.test(h),"BEM"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])behemoths?(?:(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])|_?\d+(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏]))/.test(h),"Behemoth"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])(?:coin-ops?|coin ops?|coinops?)(?:(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])|_?\d+(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏]))/.test(h),"COIN-OP"],
    [ /(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])nand gates?(?:(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])|_?\d+(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏]))/.test(h),"NAND gate"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])nands?(?:(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])|_?\d+(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏]))/.test(h),"NAND"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])on[ -]?chain circuits?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"onchain circuit"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])circuit processors?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"circuit processor"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])on[ -]?chain cpus?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"onchain CPU"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])on[ -]?chain computers?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"onchain computer"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])x[- ]?layer(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h)&&/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])(?:circuits?|processors?)(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"X Layer + circuit/processor"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])spools?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"Spool"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])pods?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"PoD"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])pobs?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"PoB"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])latch(?:e?s)?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"LATCH"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])proof[ -]of[ -]build(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"Proof of Build"],
    [/(?<![A-Za-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])TAP(?:-\d+|s(?![a-z0-9_])| (?:proces[s]|standards?)(?![a-z0-9_]))/.test(normalized),"TAP standard"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])siroccos?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"Sirocco"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])test1(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"Test1"],
    [/灵犀/.test(h),"灵犀 (LingxiPet)"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])kickoffs?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"Kickoff"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])aurums?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"Aurum"],
    [/链上电路/.test(h),"链上电路 (onchain circuit)"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])transistors?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h)||/晶体管/.test(h),"transistor"],
    [/矿机/.test(h),"矿机 (mining rig)"],
    [/矿池/.test(h),"矿池 (mining pool)"],
    [/与非门/.test(h),"与非门 (NAND gate)"],
    [/逻辑门/.test(h),"逻辑门 (logic gate)"],
    [/巨兽/.test(h),"巨兽 (Behemoth)"],
    [/挖矿/.test(h)||/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])mining(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"挖矿 (mining)"],
    [/矿工/.test(h)||/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])miners?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"矿工 (miner)"],
    [/算力/.test(h),"算力 (hashpower)"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])canvas(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"Canvas"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])circuits?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h)||/电路/.test(h),"circuit (电路)"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])logic gates?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"logic gate"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])cpus?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"CPU"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])chips?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"chip"],
    [/社区基金会/.test(h),"社区基金会 (community foundation)"],
    [/官方矿池/.test(h),"官方矿池 (official mining pool)"],
    [/流片/.test(h),"流片 (tape-out)"],
    [/芯片/.test(h),"芯片 (chip)"],
    [/门电路/.test(h),"门电路 (gate circuit)"],
    [/网表/.test(h)||/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])netlists?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"netlist (网表)"],
    [/人人都是创造者/.test(h),"人人都是创造者 (everyone is a creator)"],
    [/全力以赴/.test(h),"全力以赴 (all in)"],
    [/处理器/.test(h)||/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])processors?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"processor (处理器)"],
    [/黑客松/.test(h)||/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])hackathons?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"hackathon (黑客松)"],
    [/基金会/.test(h),"基金会 (foundation)"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])gates?(?!\.(?:io|com)\b)(?:(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])|_?\d+(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏]))/.test(h),"gate"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])proof[ -]of[ -]design(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"Proof of Design"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])verifiable(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h)||/可验证/.test(h),"verifiable (可验证)"],
    [/一起加油/.test(h),"一起加油 (keep going together)"],
    [/一起努力/.test(h),"一起努力 (work hard together)"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])everyone (?:is|becomes) a creator(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"everyone is a creator"],
    [/一起建设/.test(h),"一起建设 (build together)"],
    [/持续建设/.test(h),"持续建设 (keep building)"],
    [/别做旁观者/.test(h),"别做旁观者 (don't be a bystander)"],
    [/最优矿池/.test(h),"最优矿池 (optimal mining pool)"],
    [/技术是第一生产力|让技术成为第一生产力/.test(h),"技术是第一生产力 (technology first)"],
    [/看似投资.{0,4}实则悟道/.test(h),"看似投资实则悟道 (looks like investing)"],
    [/观察日报/.test(h),"观察日报 (observation daily)"],
    [/星辰大海/.test(h),"星辰大海 (sea of stars)"],
    [/创造新世界/.test(h),"创造新世界 (create a new world)"],
    [/图灵完备/.test(h),"图灵完备 (Turing complete)"],
    [/干就完了/.test(h),"干就完了 (just do it)"],
    [/人人都是建设者/.test(h)||/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])everyone is a builder(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"人人都是建设者 (everyone is a builder)"],
    [/每日生态简报/.test(h),"每日生态简报 (daily ecosystem brief)"],
    [/去中心化/.test(h),"去中心化 (decentralized)"],
    [/开发者加速计划/.test(h),"开发者加速计划 (developer accelerator)"],
    [/一步一个脚印/.test(h),"一步一个脚印 (one step at a time)"],
    [/电路容器/.test(h),"电路容器 (circuit container)"],
    [/一切才刚刚开始/.test(h),"一切才刚刚开始 (just beginning)"],
    [/挖矿改变(?:命运|人生)/.test(h),"挖矿改变命运 (mining changes fate)"],
    [/因为热爱.{0,3}所以精彩/.test(h),"因为热爱所以精彩 (because of love)"],
    [/社区排行榜投票/.test(h),"社区排行榜投票 (community leaderboard vote)"],
    [/添砖加瓦/.test(h),"添砖加瓦 (adding bricks)"],
    [/因为你们而不冷/.test(h),"因为你们而不冷 (because of you)"],
    [/才刚刚开始/.test(h),"才刚刚开始 (just beginning)"],
    [/可验证生产工具/.test(h),"可验证生产工具 (verifiable production tools)"],
    [/第三代区块链/.test(h),"第三代区块链 (third-generation blockchain)"],
    [/相信相信的力量/.test(h),"相信相信的力量 (believe in belief)"],
    [/慌啥子嘛|有自己的节拍/.test(h),"慌啥子嘛 (slow down)"],
    [/检察官电路/.test(h),"检察官电路 (prosecutor circuit)"],
    [/区块链不[只止]/.test(h),"区块链不只承载金融资产 (more than financial assets)"],
    [/生态开发者|社区开发者|第三方开发者/.test(h),"生态开发者 (ecosystem developers)"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])build[.,]? prove[.,]? grow(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"Build. Prove. Grow."],
    [/早间速览|晚间速览/.test(h),"早间速览 (morning brief)"],
    [/官方最优矿池/.test(h),"官方最优矿池 (official optimal pool)"],
    [/星星之火/.test(h),"星星之火 (a single spark)"],
    [/开发者社区/.test(h),"开发者社区 (developer community)"],
    [/(?<![a-z0-9_])\$(?:up|tai)(?![a-z0-9_])/.test(h),"$UP / $TAI"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])gate by gate(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"gate by gate"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])fruit ?fly(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"fruit fly (TapeFly)"],
    [/真正的建设者/.test(h),"真正的建设者 (true builders)"],
    [/已经做完的事/.test(h),"已经做完的事 (already done)"],
    [/每日三路对战|链上蚂蚁/.test(h),"每日三路对战 (AntNestWars)"],
    [/十年之约/.test(h),"十年之约 (ten-year promise)"],
    [/(?<![a-z0-9_])\$(?:tape|psai)(?![a-z0-9_])/.test(h),"$TAPE / $PSAI"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])builder camps?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"Builder Camp"],
    [/全力以富/.test(h),"全力以富 (all in, wealth spelling)"],
    [/让世界充满/.test(h),"让世界充满 (fill the world)"],
    [/可验证计算/.test(h),"可验证计算 (verifiable computation)"],
    [/算力单元/.test(h),"算力单元 (hashpower unit)"],
    [/火星人?大佬/.test(h),"火星人大佬 (Brother Mars)"],
    [/链上计算/.test(h),"链上计算 (onchain computing)"],
    [/设计大赛/.test(h),"设计大赛 (design contest)"],
    [/生态建设/.test(h),"生态建设 (ecosystem building)"],
    [/活跃开发者/.test(h),"活跃开发者 (active developers)"],
    [/期待看到更多新进展/.test(h),"期待看到更多新进展 (leaderboard vote)"],
    [/检察官/.test(h),"检察官 (prosecutor)"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])tapestry(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"Tapestry"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])(?:gmgm|cupid|batutu|tapout)(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"GMGM / CUPID / BATUTU / TapOut"],
    [/建设者/.test(h),"建设者 (builder)"],
    [/信仰者/.test(h),"信仰者 (believer)"],
    [/回本周期/.test(h),"回本周期 (payback period)"],
    [/长期主义/.test(h),"长期主义 (long-termism)"],
    [/(?<![a-z0-9_])salus_sec(?![a-z0-9_])/.test(h)
      ||/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])salus(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"Salus"],
    [/布道者/.test(h),"布道者 (evangelist)"],
    [/客栈/.test(h),"客栈 (the inn series)"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])lfg(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"LFG"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])let'?s build(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"let's build"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])(?:build|stay) together(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"build together / stay together"],
    [/改变世界/.test(h),"改变世界 (change the world)"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])boss(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"boss (Brother Mars)"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])(?:morning|evening) fetch(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"MORNING FETCH / EVENING FETCH"],
    [/一起创造/.test(h),"一起创造 (create together)"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])gamefi(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"GameFi"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])(?:flywire|bunnypark)(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"FlyWire / BunnyPark"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])keep building(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"keep building"],
    [/长期建设|坚持建设/.test(h),"长期建设 (long-term building)"],
    [/一起见证|属于我们|并肩/.test(h),"一起见证 (witness together)"],
    [/冲冲冲|恭喜恭喜/.test(h),"冲冲冲 (charge)"],
    [/一起成长|未来可期|不忘初心/.test(h),"一起成长 (grow together)"],
    [/继续努力|努力建设/.test(h),"继续努力 (keep working)"],
    [/生态应用|链上应用/.test(h),"生态应用 (ecosystem application)"],
    [/社区投票|生态周报/.test(h),"社区投票 (community vote)"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])we build(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"we build"],
    [/(?<![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])real builders?(?![a-z0-9_À-ÖØ-öø-ÿĀ-ſƀ-ɏͰ-ϿЀ-ӿ԰-֏])/.test(h),"real builders"],
    [/拭目以待/.test(h),"拭目以待 (wait and see)"],
    [/让我们一起|一起走/.test(h),"让我们一起 (together)"],
    [/坚持就是胜利/.test(h),"坚持就是胜利 (persistence wins)"],
    [/根本停不下来/.test(h),"根本停不下来 (cannot stop)"],
    [/终将盛大绽放/.test(h),"终将盛大绽放 (bloom in the end)"],
    [/继续建设/.test(h),"继续建设 (keep building)"],
    [/继续加油/.test(h),"继续加油 (keep cheering)"],
    [/知行合一/.test(h),"知行合一 (knowing and doing)"],
    [/生态越来越好/.test(h),"生态越来越好 (ecosystem improving)"],
    [/做时间的朋友/.test(h),"做时间的朋友 (friend of time)"],
    [/参与进来/.test(h),"参与进来 (join in)"],
    [/并肩作战|勇往直前/.test(h),"并肩作战 (side by side)"],
    [/热火朝天|蒸蒸日上/.test(h),"热火朝天 (buzzing)"],
    [/越来越强|越来越大/.test(h),"越来越强 (getting stronger)"],
    [/一步一步/.test(h),"一步一步 (step by step)"],
    [/走到最后/.test(h),"走到最后 (walk to the end)"],
    [/无限可能/.test(h),"无限可能 (unlimited possibility)"],
    [/公共账本/.test(h),"公共账本 (public ledger)"],
    [/志同道合/.test(h),"志同道合 (like minded)"],
    [/时间会证明/.test(h),"时间会证明 (time will prove)"],
    [/继续加仓/.test(h),"继续加仓 (keep adding)"],
    [/感谢火星/.test(h),"感谢火星 (thanks Mars)"],
    [/小伙伴们/.test(h),"小伙伴们 (little partners)"],
    [/经济模型/.test(h),"经济模型 (economic model)"],
    [/加密世界/.test(h),"加密世界 (crypto world)"],
    [/任何人都能/.test(h),"任何人都能 (anyone can)"],
    [/每个人都|所有人都|人人都能/.test(h),"每个人都 (everyone)"],
    [/走向世界/.test(h),"走向世界 (toward the world)"],
    [/里程碑/.test(h),"里程碑 (milestone)"],
    [/值得期待/.test(h),"值得期待 (worth awaiting)"],
    [/开发者们/.test(h),"开发者们 (developers)"],
    [/感谢所有/.test(h),"感谢所有 (thanks to all)"],
    [/每天都在/.test(h),"每天都在 (every day)"],
    [/商业化产品/.test(h),"商业化产品 (commercial product)"],
    [/基础设施/.test(h),"基础设施 (infrastructure)"],
    [/开源项目/.test(h),"开源项目 (open source project)"],
    [/更多开发者/.test(h),"更多开发者 (more developers)"],
    [/让所有人/.test(h),"让所有人 (let everyone)"],
    [/感谢大家|感谢社区/.test(h),"感谢大家 (thanks everyone)"],
    [/技术创新/.test(h),"技术创新 (technology innovation)"],
    [/新时代/.test(h),"新时代 (new era)"],
    [/创造价值/.test(h),"创造价值 (create value)"],
    [/生态正在/.test(h),"生态正在 (ecosystem unfolding)"],
    [/希望大家/.test(h),"希望大家 (hope everyone)"],
    [/行情低迷/.test(h),"行情低迷 (market downturn)"],
    [/有价值/.test(h),"有价值 (valuable)"],
    [/持有者/.test(h),"持有者 (holders)"],
    [/我已经参与/.test(h),"我已经参与 (already joined)"],
    [/这次支持的是/.test(h),"这次支持的是 (supporting this time)"],
    [/区块链技术/.test(h),"区块链技术 (blockchain technology)"],
    [/手续费收入/.test(h),"手续费收入 (fee income)"],
    [/大文件存储/.test(h),"大文件存储 (large file storage)"],
    [/加密货币/.test(h),"加密货币 (cryptocurrency)"],
    [/工业革命/.test(h),"工业革命 (industrial revolution)"],
    [/加密行业/.test(h),"加密行业 (crypto industry)"],
    [/加密通讯|加密消息/.test(h),"加密通讯 (encrypted communication)"],
    [/神经网络/.test(h),"神经网络 (neural network)"],
    [/排行榜投票啦/.test(h),"排行榜投票啦 (leaderboard vote)"],
    [/从来不是/.test(h),"从来不是 (never was)"],
    [/让区块链/.test(h),"让区块链 (let the blockchain)"],
    [/生态的发展/.test(h),"生态的发展 (ecosystem development)"],
    [/每一个角落/.test(h),"每一个角落 (every corner)"],
    [/百花齐放/.test(h),"百花齐放 (hundred flowers blooming)"],
    [/榜一大哥/.test(h),"榜一大哥 (top brother)"],
    [/开发者加入/.test(h),"开发者加入 (developers joining)"],
    [/生态系统/.test(h),"生态系统 (ecosystem)"],
    [/兄弟姐妹们/.test(h),"兄弟姐妹们 (brothers and sisters)"],
    [/应用场景/.test(h),"应用场景 (application scenario)"],
    [/量子计算/.test(h),"量子计算 (quantum computing)"],
    [/社区建设/.test(h),"社区建设 (community building)"],
    [/数字电路/.test(h),"数字电路 (digital circuit)"],
    [/底层协议/.test(h),"底层协议 (underlying protocol)"],
    [/数字世界/.test(h),"数字世界 (digital world)"],
    [/开源代码/.test(h),"开源代码 (open source code)"],
    [/创造未来/.test(h),"创造未来 (create the future)"],
    [/钻石手/.test(h),"钻石手 (diamond hands)"],
    [/早期参与者/.test(h),"早期参与者 (early participant)"],
    [/一起共建/.test(h),"一起共建 (build together)"],
    [/不可篡改/.test(h),"不可篡改 (immutable)"],
    [/代币经济/.test(h),"代币经济 (token economics)"],
    [/直播互动游戏/.test(h),"直播互动游戏 (live interactive game)"],
    [/未来属于/.test(h),"未来属于 (the future belongs to)"],
    [/节点注册/.test(h),"节点注册 (node registration)"],
    [/创作者计划/.test(h),"创作者计划 (creator program)"],
    [/分布式存储/.test(h),"分布式存储 (distributed storage)"],
    [/链上英伟达/.test(h),"链上英伟达 (onchain Nvidia)"],
    [/开发者数量/.test(h),"开发者数量 (developer count)"],
    [/链上网站/.test(h),"链上网站 (onchain website)"],
    [/可以燎原/.test(h),"可以燎原 (a spark can start a prairie fire)"],
    [/天才少年/.test(h),"天才少年 (genius youth)"],
    [/慢就是快/.test(h),"慢就是快 (slow is fast)"],
    [/社区文化/.test(h),"社区文化 (community culture)"],
    [/想象空间/.test(h),"想象空间 (imagination space)"],
    [/参天大树/.test(h),"参天大树 (towering tree)"],
    [/没有慧根/.test(h),"没有慧根 (no wisdom root)"],
    [/真实需求/.test(h),"真实需求 (real demand)"],
    [/底层逻辑/.test(h),"底层逻辑 (underlying logic)"],
    [/电路网表/.test(h),"电路网表 (circuit netlist)"],
    [/生态建设者/.test(h),"生态建设者 (ecosystem builder)"],
    [/最优矿机/.test(h),"最优矿机 (optimal mining rig)"],
    [/交给时间/.test(h),"交给时间 (leave it to time)"],
    [/抗量子/.test(h),"抗量子 (post-quantum)"],
    [/持有矿机/.test(h),"持有矿机 (holding a rig)"],
    [/大赛投稿/.test(h),"大赛投稿 (contest submission)"],
    [/发射平台/.test(h),"发射平台 (launch platform)"],
    [/技术重回第一生产力/.test(h),"技术重回第一生产力 (technology first)"],
  ];
  for(const [hit,label] of likely) if(hit) return {tier:"likely",signal:label};
  return null;
}
function quoteChain(tweet:Record<string,unknown>): Record<string,unknown>[] {
  const out:Record<string,unknown>[]=[];
  const seen=new Set<string>();
  let cur=(tweet.quote??null) as Record<string,unknown>|null;
  while(cur && out.length<5){
    const id=str(cur.id);
    if(id && seen.has(id)) break;
    if(id) seen.add(id);
    out.push(cur);
    cur=(cur.quote??null) as Record<string,unknown>|null;
  }
  return out;
}
function quoteTombstone(tweet:Record<string,unknown>):
  {parent:Record<string,unknown>;id:string}|null {
  const chain=quoteChain(tweet);
  const last=chain.at(-1);
  if(!last) return null;
  const author=(last.author??{}) as Record<string,unknown>;
  if(str(last.text)||str(author.screen_name)||str(author.username))
    return null;
  const id=str(last.id);
  if(!id) return null;
  const parent=chain.length>1?chain[chain.length-2]:tweet;
  return parent?{parent,id}:null;
}
function articleTweetIds(tweet:Record<string,unknown>): string[] {
  const out:string[]=[];
  for(const holder of [tweet,...quoteChain(tweet)]){
    const article=(holder.article??null) as Record<string,unknown>|null;
    const content=(article?.content??null) as Record<string,unknown>|null;
    const entityMap=content&&Array.isArray(content.entityMap)
      ?content.entityMap:[];
    for(const e of entityMap){
      const value=((e as Record<string,unknown>).value??null) as Record<string,unknown>|null;
      const data=(value?.data??null) as Record<string,unknown>|null;
      const id=str(data?.tweetId);
      if(/^\d+$/.test(id) && id!==str(holder.id)
        && !out.includes(id)) out.push(id);
      if(out.length>=3) return out;
    }
  }
  return out;
}
function embeddedPosts(tweet:Record<string,unknown>): Record<string,unknown>[] {
  const out:Record<string,unknown>[]=[];
  const seen=new Set<Record<string,unknown>>();
  const walk=(holder:Record<string,unknown>)=>{
    const embedded=holder.__embedded;
    if(!Array.isArray(embedded)) return;
    for(const e of embedded){
      if(!e || typeof e!=="object") continue;
      const post=e as Record<string,unknown>;
      if(seen.has(post)) continue;
      seen.add(post);
      out.push(post);
      walk(post);
      for(const quote of quoteChain(post)) walk(quote);
    }
  };
  for(const holder of [tweet,...quoteChain(tweet)]) walk(holder);
  return out;
}
function replyParentId(tweet:Record<string,unknown>): string {
  const replying=tweet.replying_to;
  const fromObject=replying && typeof replying==="object"
    ? str((replying as Record<string,unknown>).status) : "";
  const id=str(tweet.replying_to_status)||fromObject;
  return /^\d+$/.test(id) && id!==str(tweet.id) ? id : "";
}
function replyingHandle(holder:Record<string,unknown>): string {
  const replying=holder.replying_to;
  return typeof replying==="string" ? replying.replace(/^@/,"")
    : replying && typeof replying==="object"
      ? str((replying as Record<string,unknown>).screen_name)
        || str((replying as Record<string,unknown>).username)
      : "";
}
function replyParents(tweet:Record<string,unknown>): Record<string,unknown>[] {
  const out:Record<string,unknown>[]=[];
  const seen=new Set<Record<string,unknown>>();
  const walk=(holder:Record<string,unknown>)=>{
    const parent=holder.__replyParent;
    if(!parent || typeof parent!=="object") return;
    const post=parent as Record<string,unknown>;
    if(seen.has(post)) return;
    seen.add(post);
    out.push(post);
    walk(post);
  };
  for(const holder of [tweet,...quoteChain(tweet),
    ...embeddedPosts(tweet)]) walk(holder);
  return out;
}
function signalsOf(tweet:Record<string,unknown>): string {
  const parts:string[]=[];
  const collect=(t:Record<string,unknown>)=>{
    parts.push(str(t.text));
    const article=(t.article??null) as Record<string,unknown>|null;
    if(article){
      parts.push(str(article.title),str(article.preview_text));
      const content=(article.content??null) as Record<string,unknown>|null;
      const blocks=content&&Array.isArray(content.blocks)?content.blocks:[];
      for(const b of blocks) parts.push(str((b as Record<string,unknown>).text));
      const entityMap=content&&Array.isArray(content.entityMap)
        ?content.entityMap:[];
      for(const e of entityMap){
        const value=((e as Record<string,unknown>).value??null) as Record<string,unknown>|null;
        const data=(value?.data??null) as Record<string,unknown>|null;
        if(data) parts.push(str(data.markdown),str(data.url));
      }
      const articleMedia=[article.cover_media,
        ...(Array.isArray(article.media_entities)
          ?article.media_entities:[])];
      for(const m of articleMedia){
        const info=((m as Record<string,unknown>|null)?.media_info??null) as Record<string,unknown>|null;
        if(info) parts.push(str(info.ext_alt_text),str(info.alt_text));
        if(info) parts.push(str(info.expanded_url),str(info.display_url));
      }
    }
    const rawText=(t.raw_text??null) as Record<string,unknown>|null;
    if(rawText) parts.push(str(rawText.text));
    const facets=rawText&&Array.isArray(rawText.facets)?rawText.facets:[];
    for(const f of facets){ const fo=f as Record<string,unknown>; parts.push(str(fo.original),str(fo.replacement),str(fo.display)); }
    const media=(t.media??null) as Record<string,unknown>|null;
    const photos=media&&Array.isArray(media.photos)?media.photos:[];
    for(const ph of photos){ const po=ph as Record<string,unknown>; parts.push(str(po.alt_text),str(po.altText)); }
    const videos=media&&Array.isArray(media.videos)?media.videos:[];
    for(const vd of videos){ const vo=vd as Record<string,unknown>; parts.push(str(vo.alt_text),str(vo.altText)); }
    const allMedia=media&&Array.isArray(media.all)?media.all:[];
    for(const m of allMedia){ const mo=m as Record<string,unknown>; parts.push(str(mo.alt_text),str(mo.altText)); }
    const card=(t.card??null) as Record<string,unknown>|null;
    if(card){
      parts.push(str(card.title),str(card.description),
        str(card.domain),str(card.url),str(card.card_name));
      const cardImage=(card.image??null) as Record<string,unknown>|null;
      if(cardImage) parts.push(str(cardImage.alt),str(cardImage.alt_text));
    }
    const poll=(t.poll??null) as Record<string,unknown>|null;
    const choices=poll&&Array.isArray(poll.choices)?poll.choices:[];
    for(const c of choices) parts.push(str((c as Record<string,unknown>).label));
    const broadcast=(media?.broadcast??null) as Record<string,unknown>|null;
    if(broadcast) parts.push(str(broadcast.title));
    if(broadcast) parts.push(str(broadcast.source));
    const external=(media?.external??null) as Record<string,unknown>|null;
    if(external) parts.push(str(external.url));
    if(external) parts.push(str(external.thumbnail_url));
    const community=(t.community??null) as Record<string,unknown>|null;
    if(community){
      parts.push(str(community.name),str(community.topic));
      const tags=Array.isArray(community.search_tags)?community.search_tags:[];
      for(const tag of tags) parts.push(str(tag));
    }
    const translation=(t.translation??null) as Record<string,unknown>|null;
    if(translation) parts.push(str(translation.text));
    if(translation) parts.push(str(translation.provider));
    parts.push(str(t.source));
  };
  collect(tweet);
  for(const quote of quoteChain(tweet)) collect(quote);
  const collectEmbedded=(t:Record<string,unknown>,depth:number)=>{
    if(depth>2) return;
    for(const embedded of embeddedPosts(t)){
      collect(embedded);
      for(const quote of quoteChain(embedded)) collect(quote);
      collectEmbedded(embedded,depth+1);
    }
  };
  collectEmbedded(tweet,0);
  return parts.filter(Boolean).join("\n");
}
const ECOSYSTEM_HANDLES = ["tapeoutworld",
  "tapecode","tapehub","tapedb","tapetape","tapesend","tapeswarm",
  "tapelaunch","tapemine","tapefoundry","taperelay","tapefly","tapeai",
  "tapecircle","emberworld","suncrown","agentfly",
  "stegovault","rigbridge","silicube","game1501","deweb","coinop",
  "tapegit","tapeliquid","tapeupio","tapefomo","tapeearn",
  "tapesurge","tapeexit","tapeyield","tapebounty","tapefilabs",
  "tapehermes","tapepetdao","tape_pool","tapeqr","tapeid",
  "tapetokfun","tapemecha","emberworldx",
  "tapepool","tapegame","tapexo","tapebit","tapeflow",
  "tapenote","tapekit","tapetok","tapeaiagent",
  "0xtapeoracle","tapewin","tapekey",
  "tapekeyofficial","tapestream","tapestreamx",
  "tapemonkey","tapemonkeworld","tapezero",
  "tapefour","tapeapi","bemtranslate","tapetalk","tapemind",
  "tapecard","tapexnome","tapeshop","tapefi","tapeveil",
  "cotape","alephtape","khasiontape","bemgogogo","bemdomains",
  "tapepack","tapepost","tapenow","tapeauth","tapebank",
  "tapenft","tapekoala",
  "tapedesk","tapenode","tapenews","tapesign","taperobot",
  "tapestore","tapeiot","tapelock","taperun","tapelaunchbot",
  "tapesmart","tapebrowser","tapeweb","tapechat",
  "tapeinfo","tapemx","tapedefense","tapewiki",
  "tapecampaign","tapesynth","tapedeck","tapefun",
  "tapemineworld","tapebitprotocol",
  "forgeout","openyoutape","tapemkt",
  "siliconzerolab","owlgatecli","fabx_global","ignixbot",
  "antnestwars","hashport01","toshprotocol","toshxguys",
  "askvoxro","shieldsuite","chessarenahq","openhypecom",
  "aurumworid",
  "simanlabs","fuseboxhq","lingxipet",
  "firstoai","chipet_","siroccofinance","netlayerlabs",
  "fruitfly_world","kick0ff_",
  "tapeoutmarket_x","anome_official",
  "viperx_site","koalatapeai","tapebox"];
function hasEcosystemSignal(name:string): boolean {
  return /tape|deweb|ember|suncrown|coinop|(^|_)bem|bem(_|\d|$)|(^|_)nand|nand(_|\d|$)/i.test(name);
}
function isEcosystemHandle(name:string): boolean {
  const h=name.toLowerCase();
  if(h.startsWith("tapeout") && !h.startsWith("tapeoutput")) return true;
  return ECOSYSTEM_HANDLES.some(n=>h===n || h.startsWith(`${n}_`)
    || h.endsWith(`_${n}`) || h.includes(`_${n}_`)
    || new RegExp(`^${n}\\d+$`).test(h));
}
const PLATFORM_BRANDS = ["binance","bnbchain","okx","coinbase","bybit",
  "kucoin","mexc","huobi","kraken","metamask","opensea","uniswap","bitget",
  "chainlink","gateio","phantom","ethereum","solana","bitcoin",
  "polygon","arbitrum","optimism","avalanche","cardano","dogecoin","tether",
  "hyperliquid","tangem","solflare","pancakeswap",
  "bscscan","etherscan",
  "helius","dune",
  "youtube","tiktok","openai","chatgpt","anthropic","claudeai",
  "ledger",
  "polymarket","nvidia",
  
  "biconomy","uxuy",
  "blockaid",
  "galxe",
  
  "spacex",
  "tesla","a16z","googledeepmind","certik","layerzero",
  "morpho","pumpfun","coingecko",
  "nousresearch","anchorage","bluewallet","techflow",
  "bitkey","panews",
  "moonpay","alchemy","safepal",
  "starlink",
  "dexscreener",
  "aave","zama","nimiq","acurast","watcherguru",
  "1inch","bitgo","safeheron",
  "huggingface","lbank","fireblocks","trustwallet",
  "unisat","swapspace","metaera",
  "movachain","worldliberty","github","paypal",
  "robinhood","debox","unitedstables","ourbit",
  "fourdotmeme","fourmeme","openfour","pharos",
  "kaitoai","weex","nearprotocol",
  "flapdotsh","pancakefi",
  "thinkymachines","coinmarketcap","defillama","gmgn",
  "cerebras",
  "superteam",
  "htx","onekey","toobit","changelly","virtuals",
  "tron","bingx","netflix","injective",
  "higgsfield","stacks","vercel","soneium","stellar",
  "quicknode","concordium","mclaren","pudgypenguins",
  "0xpolygon","suinetwork",
  "emcd",
  "0g","anoma",
  "predictdotfun","google",
  "polyester",
  "aptos",
  "deribit",
  "metaearth",
  "supabase",
  "antigravity",
  "blockbeats",
  "zcash",
  "gemini",
  "cointelegraph",
  "ripple","walletv",
  "brave",
  "coinw",
  "bifu",
  "ethena"];
function isPlatformHandle(name:string): boolean {
  const h=name.toLowerCase();
  if(h==="tinytapeout") return true;
  if(isEcosystemHandle(name)) return false;
  if(hasEcosystemSignal(h)) return false;
  if(h==="base"||h==="grok"||h==="x"||h==="wallet"||h==="web3") return true;
  if(h==="boredapeyc"||h==="unchained") return true;
  if(h==="gate"||h==="fableborne") return true;
  if(h==="aiatmeta"||h==="aiatamd"||h==="hackquest_") return true;
  if(h==="_metaearth_") return true;
  if(h==="swipe1official") return true;
  if(h==="coindcx"||h==="zerohedge") return true;
  if(h==="kintsu"||h==="naixos") return true;
  if(h==="fomo") return true;
  if(h==="cat_"||h==="hackaday") return true;
  if(h==="manutd") return true;
  if(h==="celo"||h==="circle") return true;
  if(h==="suinetwork"||h==="backpack"||h==="backpack_cn") return true;
  if(h==="monad"||h==="meta") return true;
  if(h==="yeet"||h==="stable"||h==="1win") return true;
  if(h==="giverep"||h==="muse"||h==="life") return true;
  if(h==="typesafeai"||h==="rarelistio"||h==="enter_elysium") return true;
  if(h==="reuters"||h==="floraai") return true;
  if(h==="colosseum") return true;
  if(h==="urbit") return true;
  if(h==="nearlegion"||h==="buildonbase") return true;
  if(h==="ritualfnd") return true;
  if(h==="dorahacks"||h==="evenrealities") return true;
  if(h==="nearbuilders"||h==="tapup") return true;
  if(h==="strategy") return true;
  if(h==="polkadot"||h==="cursor_ai") return true;
  if(h==="foresight_news") return true;
  if(h==="xhunt_ai"||h==="backreachai") return true;
  if(h==="cournotprotocol"||h==="midnightntwrk"
    ||h==="midnight_skills"||h==="goplussecurity"
    ||h==="stake") return true;
  if(h==="bankrbot"||h==="cityofstonks"||h==="rgbmap_") return true;
  if(h==="buzzchain_io"||h==="theagentfirm") return true;
  if(h==="heyelsaai"||h==="antseed") return true;
  if(h==="minara"||h==="brainx") return true;
  if(h==="dydx"||h==="katana") return true;
  if(h==="playjadebound"||h==="shadowfib"||h==="sealedinai") return true;
  if(/^gate_[a-z]+$/.test(h)
    ||/^gate(?:arabic|african|africa|asia|europe|latam|mena|india|turkiye|vietnam|indonesia|korea|japan|dubai)(?:hq)?_?$/.test(h)
    ||/_gate$/.test(h)) return true;
  if(h==="chainersgame"||h==="code") return true;
  return PLATFORM_BRANDS.some(n=>h===n || h.startsWith(n)
    || h.startsWith(`${n}_`) || h.endsWith(`_${n}`)
    || (h.length>n.length+2 && h.endsWith(n)));
}
function isGenericProjectHandle(name:string): boolean {
  return !hasEcosystemSignal(name) && !isEcosystemHandle(name)
    && (/^official_/i.test(name)
      || /^android_?user\d+$/i.test(name)
      || /trading_?$/i.test(name)
      || /ventures_?$/i.test(name)
      || /gpt_?$/i.test(name)
      || /born_?$/i.test(name)
      || /valley_?$/i.test(name)
      || /crypt_?$/i.test(name)
      || /tech(?:cn)?_?$/i.test(name)
      || /investing_?$/i.test(name)
      || /flow_?$/i.test(name)
      || /hood_?$/i.test(name)
      || /music_?$/i.test(name)
      || /sprout_?$/i.test(name)
      || /security_?$/i.test(name)
      || /club_?$/i.test(name)
      || /firm_?$/i.test(name)
      || /_ent_?$/i.test(name)
      || /seed_?$/i.test(name)
      || /(studios?|media)_?$/i.test(name)
      || /_rh_?$/i.test(name)
      || /_fi_?$/i.test(name)
      || /(research|onbase)_?$/i.test(name)
      || /pos_?$/i.test(name)
      || /target_?$/i.test(name)
      || /data\d*_?$/i.test(name)
      || /labs?\d+_?$/i.test(name)
      || /ioai_?$/i.test(name)
      || /asia_?$/i.test(name)
      || /^(xlayer|join[a-z])/i.test(name)
      || /airdrop/i.test(name)
      || /dotinc_?$/i.test(name)
      || /Win_?$/.test(name)
      || /_net$/i.test(name)
      || /^(chain|coin|defi|crypt0)/i.test(name)
      || /^eth[_0-9]/i.test(name)
      || /^onchain/i.test(name)
      || /^predict/i.test(name)
      || /(official|network|labs?|dao|protocol|global|dotsh|dotfun|dotxyz|form|wallet|market|xlayer|trade|coin|credit|terminal|tools|xyz|com|dex|nft|hq|hub|fun|info|pass|bnb|meme|app|codes|makers|agents?|games|gameio|game|chain|layer|daily|doge|intents|exchange|museum|swap|eth|studios?|defi|developers|devs|updates|robotics|tech|tweets|replay|vestor|stock|social|family|oficial|doctor|builders?|nfts|traders?|flap|finance|capital|news|world|pumps|zk|bets|bot|predict|group|desk|token|org|bsc|build|link|punks|fund|ticker|net|moon|wire|agi|street|whale|prime|wizard|founder|onchain|cards|bombers|soft)_?$/i.test(name)
      || /(space|team\d+|word)_?$/i.test(name)
      || /(nftminer|scientificins|fx)\d*_?$/i.test(name)
      || /pump/i.test(name)
      || /(simracing|forever)_?$/i.test(name)
      || /_code$/i.test(name)
      || /cto_?$/i.test(name)
      || /(contextdev|gold)_?$/i.test(name)
      || /_ci$/i.test(name)
      || /^(token|network)/i.test(name)
      || /(layer\d+|onada|dev|_edge)_?$/i.test(name)
      || /(_inu|games?\d+|pool)_?$/i.test(name)
      || /[^_]io_?$/i.test(name)
      || /offcial\d*_?$/i.test(name)
      || /official/i.test(name)
      || /_nod$/i.test(name)
      || /_top$/i.test(name)
      || /intel(_[a-z])?_?$/i.test(name)
      || /_(cn|zh|jp|kr|vi|vn|id|tr|en|io|xyz|ai|team|com)$/i.test(name)
      || /btc|xbt|bnb|web3|meme|hodl|multisig|wallet|crypto|markets|krypt|coin|agentic|brc20|satoshi|binance|foundation/i.test(name)
      || /(_eco|spaceco)_?$/i.test(name)
      || /(news|cash|mkts)_?$/i.test(name)
      || /^hype\d/i.test(name)
      || /_war_?$/i.test(name)
      || /([a-z])\1{4,}/i.test(name)
      || /^([a-z]{2,4})\d{2,}.*\1\d*$/i.test(name)
      || /(Fi|AI|Ai)\d*$/.test(name));
}
function isGenericFoundZeroHandle(name:string): boolean {
  return isGenericProjectHandle(name)
    || /(meme|btc|eth|sol|bnb|fi)$/i.test(name)
    || /btc|xbt/i.test(name) || /^crypto/i.test(name);
}
function mediaHandles(holder:Record<string,unknown>|null): {broadcasters:string[];publishers:string[]} {
  const broadcasters:string[]=[]; const publishers:string[]=[];
  const media=(holder?.media??null) as Record<string,unknown>|null;
  const broadcast=(media?.broadcast??null) as Record<string,unknown>|null;
  const broadcaster=(broadcast?.broadcaster??null) as Record<string,unknown>|null;
  const bName=str(broadcaster?.username)||str(broadcaster?.screen_name);
  if(bName) broadcasters.push(bName);
  const author=(holder?.author??{}) as Record<string,unknown>;
  const authorKey=(str(author.screen_name)||str(author.username)).toLowerCase();
  const items=[...(Array.isArray(media?.videos)?media.videos:[]),
    ...(Array.isArray(media?.all)?media.all:[])];
  for(const item of items){
    const publisher=((item as Record<string,unknown>).publisher??null) as Record<string,unknown>|null;
    const pName=str(publisher?.screen_name)||str(publisher?.username);
    if(pName && pName.toLowerCase()!==authorKey
      && !publishers.some(x=>x.toLowerCase()===pName.toLowerCase()))
      publishers.push(pName);
  }
  return {broadcasters,publishers};
}
function communityHandles(holder:Record<string,unknown>|null): string[] {
  const community=(holder?.community??null) as Record<string,unknown>|null;
  if(!community) return [];
  const author=(holder?.author??{}) as Record<string,unknown>;
  const authorKey=(str(author.screen_name)||str(author.username)).toLowerCase();
  const out:string[]=[];
  for(const role of [community.creator,community.admin]){
    const user=(role??null) as Record<string,unknown>|null;
    const name=str(user?.screen_name)||str(user?.username);
    if(name && name.toLowerCase()!==authorKey
      && !out.some(x=>x.toLowerCase()===name.toLowerCase()))
      out.push(name);
  }
  return out;
}
function communityNoteText(holder:Record<string,unknown>|null): string {
  const note=(holder?.community_note??null) as Record<string,unknown>|null;
  if(!note) return "";
  const parts=[str(note.text)];
  const facets=Array.isArray(note.facets)?note.facets:[];
  for(const f of facets){ const fo=f as Record<string,unknown>;
    parts.push(str(fo.original),str(fo.replacement),str(fo.display)); }
  return parts.filter(Boolean).join("\n");
}
function profileText(user:Record<string,unknown>|null): string {
  if(!user) return "";
  const parts=[str(user.description),str(user.location)];
  const raw=(user.raw_description??null) as Record<string,unknown>|null;
  if(raw){
    parts.push(str(raw.text));
    const facets=Array.isArray(raw.facets)?raw.facets:[];
    for(const f of facets){ const fo=f as Record<string,unknown>;
      parts.push(str(fo.original),str(fo.replacement),str(fo.display)); }
  }
  const website=(user.website??null) as Record<string,unknown>|null;
  if(website) parts.push(str(website.url),str(website.display_url));
  parts.push(str(user.url));
  const about=(user.about_account??null) as Record<string,unknown>|null;
  if(about) parts.push(str(about.based_in),str(about.source));
  const verification=(user.verification??null) as Record<string,unknown>|null;
  const verifiedBy=str(verification?.verified_by).replace(/^@/,"");
  if(verifiedBy) parts.push(`@${verifiedBy}`);
  return parts.filter(Boolean).join("\n");
}
function displayNameSignals(tweet:Record<string,unknown>,
  quotes:Record<string,unknown>[]):
  {role:string;name:string;kind:string}[] {
  const author=(tweet.author??{}) as Record<string,unknown>;
  const authorKey=(str(author.screen_name)
    ||str(author.username)).toLowerCase();
  const out:{role:string;name:string;kind:string}[]=[];
  const add=(role:string,handle:string,name:string,
    kind="display name")=>{
    if(name && handle.toLowerCase()!==authorKey
      && !out.some(x=>x.role===role && x.name===name
        && x.kind===kind))
      out.push({role,name,kind});
  };
  for(const quote of quotes){
    const qa=(quote.author??{}) as Record<string,unknown>;
    add(`quoted @${str(qa.screen_name)||str(qa.username)}`,
      str(qa.screen_name)||str(qa.username),str(qa.name));
    add(`quoted @${str(qa.screen_name)||str(qa.username)}`,
      str(qa.screen_name)||str(qa.username),profileText(qa),
      "profile");
  }
  for(const embedded of embeddedPosts(tweet)){
    const ea=(embedded.author??{}) as Record<string,unknown>;
    add(`embedded @${str(ea.screen_name)||str(ea.username)}`,
      str(ea.screen_name)||str(ea.username),str(ea.name));
    add(`embedded @${str(ea.screen_name)||str(ea.username)}`,
      str(ea.screen_name)||str(ea.username),profileText(ea),
      "profile");
  }
  for(const holder of [tweet,...quotes,...embeddedPosts(tweet)]){
    const replying=holder.replying_to;
    if(replying && typeof replying==="object"){
      const r=replying as Record<string,unknown>;
      add(`reply to @${replyingHandle(holder)}`,
        replyingHandle(holder),str(r.display_name));
    }
  }
  for(const parent of replyParents(tweet)){
    const pa=(parent.author??{}) as Record<string,unknown>;
    add(`reply to @${str(pa.screen_name)||str(pa.username)}`,
      str(pa.screen_name)||str(pa.username),str(pa.name));
    add(`reply to @${str(pa.screen_name)||str(pa.username)}`,
      str(pa.screen_name)||str(pa.username),profileText(pa),
      "profile");
  }
  for(const holder of [tweet,...quotes,...embeddedPosts(tweet),
    ...replyParents(tweet)]){
    const media=(holder?.media??null) as Record<string,unknown>|null;
    const broadcast=(media?.broadcast??null) as Record<string,unknown>|null;
    const broadcaster=(broadcast?.broadcaster??null) as Record<string,unknown>|null;
    if(broadcaster) add(
      `live broadcast by @${str(broadcaster.username)||str(broadcaster.screen_name)}`,
      str(broadcaster.username)||str(broadcaster.screen_name),
      str(broadcaster.display_name)||str(broadcaster.name));
    const items=[...(Array.isArray(media?.videos)?media.videos:[]),
      ...(Array.isArray(media?.all)?media.all:[])];
    for(const item of items){
      const publisher=((item as Record<string,unknown>).publisher??null) as Record<string,unknown>|null;
      if(publisher){
        add(
          `video by @${str(publisher.screen_name)||str(publisher.username)}`,
          str(publisher.screen_name)||str(publisher.username),
          str(publisher.name));
        add(
          `video by @${str(publisher.screen_name)||str(publisher.username)}`,
          str(publisher.screen_name)||str(publisher.username),
          profileText(publisher),"profile");
      }
    }
    const community=(holder?.community??null) as Record<string,unknown>|null;
    for(const role of [community?.creator,community?.admin]){
      const user=(role??null) as Record<string,unknown>|null;
      if(user){
        add(
          `community by @${str(user.screen_name)||str(user.username)}`,
          str(user.screen_name)||str(user.username),str(user.name));
        add(
          `community by @${str(user.screen_name)||str(user.username)}`,
          str(user.screen_name)||str(user.username),
          profileText(user),"profile");
      }
    }
  }
  return out;
}
function detectTweet(tweet:Record<string,unknown>,depth=0): {tier:"confirmed"|"likely";signal:string}|null {
  const direct = detectTier(signalsOf(tweet));
  if(direct?.tier==="confirmed") return direct;
  let parentLikely:{tier:"confirmed"|"likely";signal:string}|null=null;
  if(depth<2){
    for(const parent of replyParents(tweet)){
      const parentDet=detectTweet(parent,depth+1);
      if(parentDet?.tier==="confirmed")
        return {tier:"confirmed",
          signal:`reply in TapeOut thread (${parentDet.signal})`};
      if(parentDet && !parentLikely)
        parentLikely={tier:"likely",
          signal:`reply in TapeOut thread (${parentDet.signal})`};
    }
  }
  if(direct) return direct;
  if(parentLikely) return parentLikely;
  const quotes=quoteChain(tweet);
  for(const quote of quotes){
    const qa=(quote.author??{}) as Record<string,unknown>;
    const qName=str(qa.screen_name)||str(qa.username);
    if(qName && isEcosystemHandle(qName))
      return {tier:"likely",signal:`quoted @${qName}`};
  }
  for(const embedded of embeddedPosts(tweet)){
    const ea=(embedded.author??{}) as Record<string,unknown>;
    const eName=str(ea.screen_name)||str(ea.username);
    if(eName && isEcosystemHandle(eName))
      return {tier:"likely",signal:`embedded @${eName}`};
  }
  for(const holder of [tweet,...quotes,...embeddedPosts(tweet)]){
    const rName=replyingHandle(holder);
    if(rName && isEcosystemHandle(rName))
      return {tier:"likely",signal:`reply to @${rName}`};
  }
  for(const holder of [tweet,...quotes,...embeddedPosts(tweet),
    ...replyParents(tweet)]){
    const {broadcasters,publishers}=mediaHandles(holder);
    for(const bName of broadcasters)
      if(isEcosystemHandle(bName))
        return {tier:"likely",signal:`live broadcast by @${bName}`};
    for(const pName of publishers)
      if(isEcosystemHandle(pName))
        return {tier:"likely",signal:`video by @${pName}`};
    for(const cName of communityHandles(holder))
      if(isEcosystemHandle(cName))
        return {tier:"likely",signal:`community by @${cName}`};
  }
  for(const {role,name,kind} of displayNameSignals(tweet,quotes)){
    const nameDet=detectTier(name);
    if(nameDet?.tier==="confirmed")
      return {tier:"likely",signal:`${role} ${kind}: ${nameDet.signal}`};
  }
  for(const holder of [tweet,...quotes,...embeddedPosts(tweet)]){
    const noteDet=detectTier(communityNoteText(holder));
    if(noteDet)
      return {tier:"likely",signal:`community note: ${noteDet.signal}`};
  }
  return null;
}
function mentionsOf(text:string): string[] {
  const seen=new Set<string>(); const out:string[]=[];
  for(const m of text.matchAll(/(?<![A-Za-z0-9_])@([A-Za-z0-9_]{2,15})(?![A-Za-z0-9_])/g)){
    const name=m[1]??""; const key=name.toLowerCase();
    if(!name || /^\d+$/.test(name) || seen.has(key)) continue;
    seen.add(key); out.push(name);
    if(out.length>=20) break;
  }
  return out;
}
function isGluedTimeHandle(name:string, author:string): boolean {
  const key=name.toLowerCase(); const authorKey=author.toLowerCase();
  if(!authorKey || !key.startsWith(authorKey) || key===authorKey) return false;
  const suffix=key.slice(authorKey.length);
  return /^\d+[smhd]$/.test(suffix)
    || /^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)$/.test(suffix)
    || /^\d{1,2}(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)$/.test(suffix);
}
function tweetMentions(tweet:Record<string,unknown>): string[] {
  const extra:string[]=[];
  const quotes=quoteChain(tweet);
  for(const quote of quotes){
    const qa=(quote.author??{}) as Record<string,unknown>;
    const qName=str(qa.screen_name)||str(qa.username);
    if(qName) extra.push(qName);
  }
  for(const holder of [tweet,...quotes,...embeddedPosts(tweet)]){
    const rName=replyingHandle(holder);
    if(rName) extra.push(rName);
  }
  for(const embedded of embeddedPosts(tweet)){
    const ea=(embedded.author??{}) as Record<string,unknown>;
    const eName=str(ea.screen_name)||str(ea.username);
    if(eName) extra.push(eName);
  }
  const parents=replyParents(tweet);
  for(const parent of parents){
    const pa=(parent.author??{}) as Record<string,unknown>;
    const pName=str(pa.screen_name)||str(pa.username);
    if(pName) extra.push(pName);
  }
  for(const holder of [tweet,...quotes,...embeddedPosts(tweet),
    ...parents]){
    const {broadcasters,publishers}=mediaHandles(holder);
    extra.push(...broadcasters,...publishers);
    extra.push(...communityHandles(holder));
  }
  const notes=[tweet,...quotes,...embeddedPosts(tweet),...parents]
    .map(h=>communityNoteText(h))
    .filter(Boolean).join("\n");
  const parentText=parents.map(p=>signalsOf(p)).join("\n");
  const names=displayNameSignals(tweet,quotes)
    .map(x=>x.name).join("\n");
  return mentionsOf(`${signalsOf(tweet)}\n${extra.map(n=>`@${n}`).join("\n")}\n${notes}\n${names}\n${parentText}`);
}
const CACHE_MS = 10 * 60 * 1000;
function statusId(url:string): string { return url.match(/status\/(\d+)/)?.[1] ?? url.toLowerCase(); }
function dedupePosts(posts:ScannedPost[]): ScannedPost[] {
  const byId=new Map<string,ScannedPost>();
  for(const p of posts){ const id=statusId(p.url);
    const prev=byId.get(id);
    if(!prev) byId.set(id,p);
    else byId.set(id,{...prev,
      tier:prev.tier==="confirmed"||p.tier==="confirmed"?"confirmed":"likely",
      signal:prev.tier==="confirmed"?prev.signal:p.signal,
      views:Math.max(prev.views,p.views),likes:Math.max(prev.likes,p.likes),
      replies:Math.max(prev.replies,p.replies),reposts:Math.max(prev.reposts,p.reposts),
      bookmarks:Math.max(prev.bookmarks,p.bookmarks),
      mentions:mentionsOf([...prev.mentions,...p.mentions].map(n=>`@${n}`).join("\n"))}); }
  return [...byId.values()].sort((a,b)=>b.date.localeCompare(a.date));
}
const COOLDOWN_MS = 10 * 60 * 1000;

function num(v: unknown): number { return typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0; }
function str(v: unknown): string { return typeof v === "string" ? v : ""; }
function parseStoredPosts(json: string): ScannedPost[] {
  try {
    const v: unknown = JSON.parse(json);
    if (!Array.isArray(v)) return [];
    const out: ScannedPost[] = [];
    for (const x of v) {
      if (!x || typeof x !== "object") continue;
      const o = x as Record<string, unknown>;
      if (typeof o.url !== "string" || typeof o.date !== "string") continue;
      const storedTier = o.tier === "likely" ? "likely" : "confirmed";
      const title = str(o.title);
      const rejudged = storedTier === "likely" ? detectTier(title) : null;
      const upgraded = rejudged?.tier === "confirmed" ? rejudged : null;
      const authorKey = str(o.username).toLowerCase();
      const titleTier = authorKey==="tinytapeout"
        || /tiny[-_ ]?tape[-_ ]?outs?/i.test(title)
        ? rejudged ?? detectTier(title) : null;
      if(authorKey==="tinytapeout"
        && !(titleTier?.tier==="confirmed"
          && titleTier.signal!=="tapeout")) continue;
      const demoted = storedTier==="confirmed"
        && /tiny[-_ ]?tape[-_ ]?outs?/i.test(title)
        && titleTier?.tier==="likely" ? titleTier : null;
      if(storedTier==="likely" && str(o.signal)==="onchain (链上)") continue;
      out.push({ username: str(o.username), date: o.date, title, url: o.url,
        views: num(o.views), likes: num(o.likes), replies: num(o.replies),
        reposts: num(o.reposts), bookmarks: num(o.bookmarks),
        tier: upgraded ? "confirmed" : demoted ? "likely" : storedTier,
        signal: upgraded ? upgraded.signal
          : demoted ? demoted.signal : str(o.signal),
        kind: o.kind === "reply" ? "reply" : "post",
        mentions: Array.isArray(o.mentions)
          ? o.mentions.filter((x):x is string=>typeof x==="string"&&/^[A-Za-z0-9_]{2,15}$/.test(x)
              && !isGluedTimeHandle(x,str(o.username))).slice(0,20)
          : [] });
    }
    return out;
  } catch { return []; }
}

function mapStatus(raw: Record<string, unknown>, handle: string): { post: ScannedPost; scannedDate: string; isReply: boolean; isRepost: boolean; match: boolean } | null {
  const author = (raw.author ?? {}) as Record<string, unknown>;
  const authorName = str(author.screen_name) || str(author.username);
  const isRepost = Boolean(raw.reposted_by) || Boolean(raw.retweeted_status) || (authorName !== "" && authorName.toLowerCase() !== handle.toLowerCase());
  const isReply = Boolean(raw.replying_to) || Boolean(raw.replying_to_status) || Boolean(raw.in_reply_to_status_id);
  const article = (raw.article ?? null) as Record<string, unknown> | null;
  const text = str(raw.text) || str((raw.raw_text as Record<string, unknown> | undefined)?.text);
  const articleTitle = article ? str(article.title) : "";
  const detection = detectTweet(raw);
  const match = detection !== null;
  const ts = typeof raw.created_timestamp === "number" ? raw.created_timestamp * 1000
    : raw.created_at ? Date.parse(str(raw.created_at)) : NaN;
  const date = Number.isFinite(ts) ? new Date(ts).toISOString().slice(0, 10) : "";
  const id = str(raw.id);
  const url = str(raw.url) || (id ? `https://x.com/${authorName || handle}/status/${id}` : "");
  if (!url || !date) return null;
  const title = titleOf(articleTitle || text);
  return {
    scannedDate: date, isReply, isRepost, match,
    post: {
      username: authorName || handle, date, title, url,
      views: num(raw.views), likes: num(raw.likes), replies: num(raw.replies),
      reposts: num(raw.reposts ?? raw.retweets), bookmarks: num(raw.bookmarks),
      tier: detection?.tier ?? "confirmed", signal: detection?.signal ?? "",
      kind: isReply ? "reply" as const : "post" as const,
      mentions: tweetMentions(raw),
    },
  };
}


type LiveResult = { scanned:number; scannedFrom:string|null; scannedTo:string|null; posts:ScannedPost[]; provider:string; nextCursor?:string|null; complete?:boolean; listingFirst?:boolean; emptyHistory?:boolean; scannedDates?:string[]; gapProved?:string|null; gapProvedReplies?:string|null; gapProvedTop?:string|null; gapProvedRepliesTop?:string|null;
  postsFrom?:string|null; postsTo?:string|null;
  repliesScanned?:number; repliesFrom?:string|null; repliesTo?:string|null;
  repliesCursor?:string|null; repliesComplete?:boolean;
  leadMentions?: {name:string;count:number}[];
  totalPosts?: number|null };
const UA = { "User-Agent": "TapeOutVoice/1.0 (independent community stats)", Accept: "application/json, text/html" };
async function readCapped(res:Response, capBytes:number): Promise<string> {
  if(!res.body) return (await res.text()).slice(0,capBytes);
  const reader=res.body.getReader();
  const chunks:Uint8Array[]=[]; let total=0;
  for(;;){
    const {done,value}=await reader.read();
    if(done) break;
    if(value){ total+=value.byteLength;
      if(total>capBytes){ await reader.cancel().catch(()=>{}); throw new Error("Source response too large"); }
      chunks.push(value); }
  }
  const merged=new Uint8Array(total); let at=0;
  for(const c of chunks){ merged.set(c,at); at+=c.byteLength; }
  return new TextDecoder().decode(merged);
}
function finish(scanned:number, dates:string[], found:ScannedPost[], provider:string): LiveResult {
  dates.sort(); found.sort((a,b)=>b.date.localeCompare(a.date));
  return { scanned, scannedFrom: dates[0] ?? null, scannedTo: dates[dates.length-1] ?? null, posts: found, provider, scannedDates: dates };
}
function isTapeOut(text:string){ return detectTier(text)!==null; }
function titleOf(text:string){ const line=text.split("\n").map(x=>x.trim()).find(Boolean) ?? "TapeOut post";
  const chars=[...line]; return chars.length>140?`${chars.slice(0,137).join("")}...`:line; }
function gapCursor(cursor:string, gapDate:string, topDate?:string){
  return `${cursor}#gap=${gapDate}${topDate?`#top=${topDate}`:""}`;
}
function parseGapCursor(cursor:string|null): {path:string|null; gapDate:string|null; topDate:string|null} {
  if(!cursor) return {path:null,gapDate:null,topDate:null};
  const m=cursor.match(/^(.*)#gap=(\d{4}-\d{2}-\d{2})(?:#top=(\d{4}-\d{2}-\d{2}))?$/);
  return m ? {path:m[1]?m[1]:null,gapDate:m[2]??null,topDate:m[3]??null}
    : {path:cursor,gapDate:null,topDate:null};
}

let fxStatusesNextStartAt=0;
let fxStatusesChain:Promise<void>=Promise.resolve();
let fxPaceQueued=0;
function fxStatusesPace(maxWaitMs=20000):Promise<void>{
  const estimatedWait=fxPaceQueued*2000
    +Math.max(0,fxStatusesNextStartAt-Date.now());
  if(estimatedWait>maxWaitMs)
    return Promise.reject(new Error(
      "FxTwitter newest page cooling down after repeated failures"));
  fxPaceQueued++;
  const turn=fxStatusesChain.then(async()=>{
    try{
      const wait=Math.max(0,fxStatusesNextStartAt-Date.now());
      if(wait>0) await new Promise(r=>setTimeout(r,wait));
      fxStatusesNextStartAt=Date.now()+2000;
    }finally{ fxPaceQueued--; }
  });
  fxStatusesChain=turn.catch(()=>{});
  return turn;
}
let fxPausedUntil=0;
let fxFailStreak=0;
const fxCoolingDown=()=>Date.now()<fxPausedUntil;
let fxProbePromise:Promise<void>|null=null;
function noteFxStatusesResult(ok:boolean){
  if(ok){
    if(fxFailStreak>0||fxPausedUntil>0){
      fxFailStreak=0; fxPausedUntil=0; persistListingState();
    }
    return;
  }
  fxFailStreak++;
  if(fxFailStreak>=4)
    fxPausedUntil=Math.max(fxPausedUntil,
      Date.now()+(fxFailStreak>=8?20:10)*60*1000);
  persistListingState();
}
let fxProfilePausedUntil=0;
let fxProfileFailStreak=0;
const fxProfileCoolingDown=()=>Date.now()<fxProfilePausedUntil;
function noteFxProfileResult(ok:boolean){
  if(ok){
    if(fxProfileFailStreak>0||fxProfilePausedUntil>0){
      fxProfileFailStreak=0; fxProfilePausedUntil=0;
      persistListingState();
    }
    return;
  }
  fxProfileFailStreak++;
  if(fxProfileFailStreak>=4)
    fxProfilePausedUntil=Math.max(fxProfilePausedUntil,
      Date.now()+(fxProfileFailStreak>=8?20:10)*60*1000);
  persistListingState();
}
async function fxProfileTotal(handle:string): Promise<number|null> {
  if(fxProfileCoolingDown()) return null;
  try{ await fxStatusesPace(8000); }
  catch{ return null; }
  if(fxProfileCoolingDown()) return null;
  try{
    const res=await fetch(
      `https://api.fxtwitter.com/2/profile/${encodeURIComponent(handle)}`,
      {headers:UA,signal:AbortSignal.timeout(6000)});
    const body=await readCapped(res,500_000)
      .then(x=>JSON.parse(x) as Record<string,unknown>).catch(()=>null);
    const user=(body?.user??null) as Record<string,unknown>|null;
    const statuses=user&&typeof user.statuses==="number"
      ? user.statuses : NaN;
    const name=user?str(user.screen_name):"";
    if(body?.code!==200||!user
      ||name.toLowerCase()!==handle.toLowerCase()
      ||!Number.isInteger(statuses)||statuses<0)
      throw new Error(`FxTwitter profile code ${body?.code??res.status}`);
    noteFxProfileResult(true);
    return statuses;
  }catch{
    noteFxProfileResult(false);
    return null;
  }
}
async function fxStatuses(handle:string, background=false): Promise<LiveResult> {
  if(background&&fxCoolingDown())
    throw new Error("FxTwitter newest page cooling down after repeated failures");
  let probeSettled:(()=>void)|null=null;
  if(background&&fxFailStreak>=4){
    const probeWaitDeadline=Date.now()+20000;
    while(fxProbePromise){
      const remaining=probeWaitDeadline-Date.now();
      if(remaining<=0)
        throw new Error("FxTwitter newest page cooling down after repeated failures");
      await Promise.race([fxProbePromise,
        new Promise<void>(resolve=>setTimeout(resolve,remaining))]);
      if(fxCoolingDown())
        throw new Error("FxTwitter newest page cooling down after repeated failures");
      if(fxFailStreak<4) break;
    }
    if(fxFailStreak>=4&&!fxProbePromise)
      fxProbePromise=new Promise<void>(resolve=>{ probeSettled=resolve; });
  }
  try{
  await fxStatusesPace(background?12000:20000);
  if(background&&fxCoolingDown())
    throw new Error("FxTwitter newest page cooling down after repeated failures");
  const started=Date.now();
  try{
    const res = await fetch(
      `https://api.fxtwitter.com/2/profile/${encodeURIComponent(handle)}/statuses?count=20`,
      {headers:UA,signal:AbortSignal.timeout(8000)});
    const body = await readCapped(res,2_000_000)
      .then(x=>JSON.parse(x) as Record<string,unknown>).catch(()=>null);
    const code = body && typeof body.code==="number" ? body.code : res.status;
    const results = body && Array.isArray(body.results) ? body.results : [];
    if(code!==200 || results.length===0)
      throw new Error(`FxTwitter statuses code ${code}`);
    let scanned=0;
    const dates:string[]=[], found:ScannedPost[]=[], seen=new Set<string>();
    const leadCounts=new Map<string,{name:string;count:number}>();
    const nested:{raw:Record<string,unknown>;
      parent:Record<string,unknown>|null;id:string;
      embeddedIds:string[];
      replyParents:{holder:Record<string,unknown>;id:string}[];
      mentions:string[]}[]=[];
    for(const item of results){
      const raw = ((item as Record<string,unknown>).status ?? item) as Record<string,unknown>;
      const m = mapStatus(raw,handle); if(!m) continue;
      scanned++;
      if(!m.isRepost) dates.push(m.scannedDate);
      for(const name of m.post.mentions){
        if(name.toLowerCase()===handle.toLowerCase()) continue;
        const lead=leadCounts.get(name.toLowerCase())??{name,count:0};
        lead.count++; leadCounts.set(name.toLowerCase(),lead);
      }
      if(m.isRepost||seen.has(m.post.url)) continue;
      const weak=m.match && m.post.tier!=="confirmed";
      if(!m.match || weak){
        const tomb=quoteTombstone(raw);
        const embeddedIds=articleTweetIds(raw);
        const replyParents=[raw,...quoteChain(raw)]
          .map(holder=>({holder,id:replyParentId(holder)}))
          .filter(x=>x.id).slice(0,3);
        if((tomb||embeddedIds.length>0||replyParents.length>0)
          && nested.length<4){
          nested.push({raw,parent:tomb?.parent??null,
            id:tomb?.id??"",embeddedIds,
            replyParents,
            mentions:m.post.mentions});
          continue;
        }
        if(!m.match) continue;
      }
      seen.add(m.post.url); found.push(m.post);
    }
    if(nested.length>0){
      const inners=await Promise.all(nested.map(async n=>{
        const inner=n.id
          ? await enrich("i",n.id,6000,!background).catch(()=>null)
          : null;
        const embedded=(await Promise.all(n.embeddedIds.map(id=>
          enrich("i",id,6000,!background).catch(()=>null))))
          .filter((x):x is Record<string,unknown>=>!!x);
        const replyParents=await Promise.all(
          n.replyParents.map(async x=>({
            holder:x.holder,
            post:await enrich("i",x.id,6000,!background)
              .catch(()=>null)})));
        return {inner,embedded,replyParents};
      }));
      nested.forEach((n,i)=>{
        const got=inners[i];
        if(got?.inner && n.parent) n.parent.quote=got.inner;
        if(got && got.embedded.length>0) n.raw.__embedded=got.embedded;
        if(got) for(const x of got.replyParents)
          if(x.post) x.holder.__replyParent=x.post;
        const m=mapStatus(n.raw,handle);
        if(!m||m.isRepost||!m.match||seen.has(m.post.url)) return;
        seen.add(m.post.url); found.push(m.post);
        for(const name of m.post.mentions){
          if(name.toLowerCase()===handle.toLowerCase()
            || n.mentions.some(x=>x.toLowerCase()===name.toLowerCase()))
            continue;
          const lead=leadCounts.get(name.toLowerCase())??{name,count:0};
          lead.count++; leadCounts.set(name.toLowerCase(),lead);
        }
      });
    }
    if(scanned===0) throw new Error("FxTwitter statuses returned no posts");
    recordSample(fxSamples,Date.now()-started,true);
    noteFxStatusesResult(true);
    const done=finish(scanned,dates,found,"FxTwitter newest page");
    done.leadMentions=[...leadCounts.values()];
    return done;
  }catch(e){
    recordSample(fxSamples,Date.now()-started,false);
    noteFxStatusesResult(false);
    throw e instanceof Error?e:new Error("FxTwitter statuses unavailable");
  }
  } finally {
    const settle=probeSettled as (()=>void)|null;
    if(settle){
      fxProbePromise=null;
      settle();
    }
  }
}

function decodeEntities(t:string){
  const chr=(n:number)=>Number.isInteger(n)&&n>=0&&n<=0x10FFFF?String.fromCodePoint(n):"";
  const named:Record<string,string>={amp:"&",lt:"<",gt:">",quot:'"',apos:"'",
    nbsp:" ",hellip:"…",mdash:"—",ndash:"–",rsquo:"’",lsquo:"‘",rdquo:"”",ldquo:"“"};
  return t.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-z]+);/g,(m,body:string)=>{
    if(body.startsWith("#x")) return chr(parseInt(body.slice(2),16));
    if(body.startsWith("#")) return chr(Number(body.slice(1)));
    return named[body]??m;
  });
}
function stripTags(html:string){
  return decodeEntities(html.replace(/<br\s*\/?>/gi,"\n")
    .replace(/<\/(?:p|div|li|h[1-6])>/gi,"\n").replace(/<[^>]+>/g,"")).trim();
}
function parseStat(item:string, icon:string): number {
  const m = item.match(new RegExp(`icon-${icon}"[^>]*></span>\\s*([\\d.,]+\\s*[KMBkmb]?)`));
  if(!m||!m[1]) return 0;
  const raw=m[1].replace(/,/g,"").trim();
  const suffix=raw.slice(-1).toUpperCase();
  const mult = suffix==="K"?1000:suffix==="M"?1000000:suffix==="B"?1000000000:1;
  return Math.round(parseFloat(raw)*mult)||0;
}
type SourceSample={at:number;ms:number;ok:boolean};
const listingSamples:SourceSample[]=[];
const fxSamples:SourceSample[]=[];
function recordSample(list:SourceSample[],ms:number,ok:boolean){
  list.push({at:Date.now(),ms,ok});
  while(list.length>24) list.shift();
}
function sourceDegraded(list:SourceSample[],slowMs:number):boolean{
  const fresh=list.filter(s=>Date.now()-s.at<10*60*1000);
  if(fresh.length<4) return false;
  const failures=fresh.filter(s=>!s.ok).length;
  if(failures>=Math.ceil(fresh.length/2)) return true;
  const sorted=fresh.map(s=>s.ms).sort((a,b)=>a-b);
  const median=sorted[Math.floor(sorted.length/2)]??0;
  return median>slowMs;
}
const LISTING_HOSTS=["nitter.cf","xitter.cf","teapawt.net","teapawt.org",
  "teapaw.org","nitter.gq","xitter.gq"];
const listingHostRestUntil=new Map<string,number>();
let listingHostCursor=0;
function listingHostOrder(offset=0):string[]{
  const start=(listingHostCursor+offset)%LISTING_HOSTS.length;
  listingHostCursor++;
  const rotated=LISTING_HOSTS.map((_,i)=>LISTING_HOSTS[(start+i)%LISTING_HOSTS.length]!);
  const now=Date.now();
  return [...rotated.filter(h=>(listingHostRestUntil.get(h)??0)<=now),
    ...rotated.filter(h=>(listingHostRestUntil.get(h)??0)>now)];
}
function markListingHost(host:string,ok:boolean,rateLimited=false){
  if(ok) listingHostRestUntil.delete(host);
  else listingHostRestUntil.set(host,Date.now()+(rateLimited?120000:60000));
  if(rateLimited) listingHedgeSuppressedUntil=Math.max(
    listingHedgeSuppressedUntil,Date.now()+60000);
}
let listingHedgeSuppressedUntil=0;
let listingPausedUntil=0;
let listingPauseMs=60000;
let listingProbeInFlight=false;
const listingPaused=()=>Date.now()<listingPausedUntil;
const listingRecoveryPending=()=>listingPausedUntil>0&&!listingPaused();
let listingProbeSettled:(()=>void)|null=null;
let listingProbePromise:Promise<void>|null=null;
let listingLastRefusalAt=0;
let listingCautiousUntil=0;
const listingCautious=()=>Date.now()<listingCautiousUntil;
function noteListingRateLimited(retryAfterMs:number){
  if(listingPaused()){
    listingPausedUntil=Math.max(listingPausedUntil,
      Date.now()+Math.min(960000,retryAfterMs));
    listingLastRefusalAt=Date.now();
    persistListingState();
    return;
  }
  if(Date.now()-listingLastRefusalAt>30*60*1000)
    listingPauseMs=60000;
  listingLastRefusalAt=Date.now();
  const pause=Math.min(960000,Math.max(retryAfterMs,listingPauseMs));
  listingPausedUntil=Math.max(listingPausedUntil,Date.now()+pause);
  listingHedgeSuppressedUntil=Math.max(
    listingHedgeSuppressedUntil,listingPausedUntil);
  listingPauseMs=Math.min(960000,pause*2);
  persistListingState();
}
function noteListingSuccess(probe=false){
  if(!probe) return;
  const wasPaused=listingPausedUntil>0;
  listingPausedUntil=0;
  if(wasPaused&&Date.now()-listingLastRefusalAt<=30*60*1000){
    listingCautiousUntil=Math.max(listingCautiousUntil,
      Date.now()+180000);
    listingHedgeSuppressedUntil=Math.max(
      listingHedgeSuppressedUntil,listingCautiousUntil);
  }
  if(wasPaused) persistListingState();
}
const listingDegraded=()=>sourceDegraded(listingSamples,4000)
  || listingPaused() || listingCautious()
  || (listingLastRefusalAt>0
    && Date.now()-listingLastRefusalAt<30*60*1000);
const fxDegraded=()=>sourceDegraded(fxSamples,3500)
  || fxCoolingDown() || fxFailStreak>=2;
function retryAfterMs(res:Response):number{
  const raw=res.headers.get("retry-after");
  if(!raw) return 60000;
  const secs=Number(raw);
  if(Number.isFinite(secs)&&secs>0)
    return Math.min(600000,Math.max(30000,secs*1000));
  const at=Date.parse(raw);
  return Number.isFinite(at)
    ? Math.min(600000,Math.max(30000,at-Date.now())) : 60000;
}
let listingActive=0;
const listingWaiters:{rank:number;grant:()=>void;fail:(e:Error)=>void}[]=[];
let listingNextStartAt=0;
const listingPaceMs=()=>{
  if(!listingLastRefusalAt) return 1000;
  const since=Date.now()-listingLastRefusalAt;
  return since<30*60*1000?3000:since<60*60*1000?2000:1000;
};
type PaceWaiter={rank:number;grant:()=>void};
const paceWaiters:PaceWaiter[]=[];
let paceCurrent:{waiter:PaceWaiter;
  timer:ReturnType<typeof setTimeout>}|null=null;
function pumpPace(){
  if(paceCurrent||paceWaiters.length===0) return;
  let best=0;
  for(let i=1;i<paceWaiters.length;i++)
    if((paceWaiters[i]?.rank??9)<(paceWaiters[best]?.rank??9)) best=i;
  const waiter=paceWaiters.splice(best,1)[0];
  if(!waiter) return;
  const wait=Math.max(0,listingNextStartAt-Date.now());
  const timer=setTimeout(()=>{
    paceCurrent=null;
    listingNextStartAt=Date.now()+listingPaceMs();
    waiter.grant();
    pumpPace();
  },wait);
  paceCurrent={waiter,timer};
}
function paceTurn(rank:number,signal:AbortSignal):Promise<void>{
  if(signal.aborted)
    return Promise.reject(new Error("The operation timed out."));
  if(rank===0){
    listingNextStartAt=Math.max(listingNextStartAt,
      Date.now()+listingPaceMs());
    return Promise.resolve();
  }
  return new Promise<void>((resolve,reject)=>{
    const waiter:PaceWaiter={rank,
      grant:()=>{ signal.removeEventListener("abort",onAbort); resolve(); }};
    const onAbort=()=>{
      if(paceCurrent?.waiter===waiter){
        clearTimeout(paceCurrent.timer);
        paceCurrent=null;
        pumpPace();
      } else {
        const i=paceWaiters.indexOf(waiter);
        if(i>=0) paceWaiters.splice(i,1);
      }
      reject(new Error("The operation timed out."));
    };
    signal.addEventListener("abort",onAbort,{once:true});
    paceWaiters.push(waiter);
    pumpPace();
  });
}
function acquireListingSlot(rank:number,signal:AbortSignal):Promise<()=>void>{
  const gateLimit=()=>listingCautious()?2:6;
  const pump=()=>{
    while(listingActive<gateLimit() && listingWaiters.length>0){
      const next=listingWaiters.shift();
      if(!next) break;
      listingActive++;
      next.grant();
    }
  };
  const release=()=>{ listingActive--; pump(); };
  if(signal.aborted)
    return Promise.reject(new Error("The operation timed out."));
  pump();
  if(listingActive<gateLimit()+(rank===0?2:0)
    && (listingWaiters.length===0 || rank===0)){
    listingActive++;
    return paceTurn(rank,signal).then(()=>release,
      (e:unknown)=>{ release(); throw e; });
  }
  return new Promise<()=>void>((resolve,reject)=>{
    const waiter={rank,
      grant:()=>{
        void paceTurn(rank,signal).then(()=>{
          signal.removeEventListener("abort",onAbort);
          resolve(release);
        },(e:unknown)=>{ release(); reject(e); });
      },
      fail:(e:Error)=>reject(e)};
    const onAbort=()=>{
      const i=listingWaiters.indexOf(waiter);
      if(i<0) return;
      listingWaiters.splice(i,1);
      waiter.fail(new Error("The operation timed out."));
    };
    signal.addEventListener("abort",onAbort,{once:true});
    const firstLower=listingWaiters.findIndex(w=>w.rank>rank);
    if(firstLower>=0) listingWaiters.splice(firstLower,0,waiter);
    else listingWaiters.push(waiter);
  });
}
type ListingStateSnapshot={pausedUntil:number;pauseMs:number;
  lastRefusalAt:number;cautiousUntil:number;
  hedgeSuppressedUntil:number;nextStartAt:number;
  fxPausedUntil:number;fxFailStreak:number;
  fxProfilePausedUntil:number;fxProfileFailStreak:number};
let listingStateSaver:((s:ListingStateSnapshot)
  =>Promise<ListingStateSnapshot>)|null=null;
let listingPersistTimer:ReturnType<typeof setTimeout>|null=null;
function persistListingState(){
  if(!listingStateSaver||listingPersistTimer) return;
  listingPersistTimer=setTimeout(()=>{
    listingPersistTimer=null;
    const saver=listingStateSaver;
    if(!saver) return;
    void saver({pausedUntil:listingPausedUntil,pauseMs:listingPauseMs,
      lastRefusalAt:listingLastRefusalAt,cautiousUntil:listingCautiousUntil,
      hedgeSuppressedUntil:listingHedgeSuppressedUntil,
      nextStartAt:listingNextStartAt,
      fxPausedUntil,fxFailStreak,
      fxProfilePausedUntil,fxProfileFailStreak})
      .then(merged=>{
        if(merged.lastRefusalAt>listingLastRefusalAt)
          listingPauseMs=merged.pauseMs;
        listingLastRefusalAt=Math.max(
          listingLastRefusalAt,merged.lastRefusalAt);
        listingCautiousUntil=Math.max(
          listingCautiousUntil,merged.cautiousUntil);
        listingHedgeSuppressedUntil=Math.max(
          listingHedgeSuppressedUntil,
          merged.hedgeSuppressedUntil);
        listingNextStartAt=Math.max(
          listingNextStartAt,merged.nextStartAt);
        if(merged.pausedUntil>listingPausedUntil
          ||(merged.pausedUntil===0
            &&listingPausedUntil<=Date.now()))
          listingPausedUntil=merged.pausedUntil;
        if(merged.fxPausedUntil>fxPausedUntil){
          fxPausedUntil=merged.fxPausedUntil;
          fxFailStreak=Math.max(fxFailStreak,
            merged.fxFailStreak);
        } else if(merged.fxPausedUntil===0
          &&fxPausedUntil<=Date.now()){
          fxPausedUntil=0;
          if(merged.fxFailStreak===0) fxFailStreak=0;
        }
        if(merged.fxProfilePausedUntil>fxProfilePausedUntil){
          fxProfilePausedUntil=merged.fxProfilePausedUntil;
          fxProfileFailStreak=Math.max(fxProfileFailStreak,
            merged.fxProfileFailStreak);
        } else if(merged.fxProfilePausedUntil===0
          &&fxProfilePausedUntil<=Date.now()){
          fxProfilePausedUntil=0;
          if(merged.fxProfileFailStreak===0)
            fxProfileFailStreak=0;
        }
      }).catch(()=>{});
  },250);
}
async function hydrateListingState(ctx:Ctx){
  const db=ctx.db<typeof schema>();
  listingStateSaver=async(s)=>{
    const now=Date.now();
    const rows=await db.select().from(schema.listingState)
      .where(eq(schema.listingState.id,1)).limit(1)
      .catch(()=>[]);
    const row=rows[0];
    if(row){
      const pausedUntil=s.pausedUntil>now
        ||row.pausedUntil>now
        ? Math.max(s.pausedUntil,row.pausedUntil)
        : s.pausedUntil===row.pausedUntil ? s.pausedUntil
        : s.pausedUntil===0
          ? (s.lastRefusalAt>=row.lastRefusalAt
            ? 0 : row.pausedUntil)
          : row.pausedUntil===0
            ? (s.lastRefusalAt>row.lastRefusalAt
              ? s.pausedUntil : 0)
            : Math.max(s.pausedUntil,row.pausedUntil);
      const fxPausedUntil=s.fxPausedUntil>now
        ||row.fxPausedUntil>now
        ? Math.max(s.fxPausedUntil,row.fxPausedUntil)
        : s.fxPausedUntil>0&&row.fxPausedUntil===0 ? 0
        : s.fxPausedUntil===0&&row.fxPausedUntil>0
          ? (s.fxFailStreak===0 ? 0 : row.fxPausedUntil)
          : Math.max(s.fxPausedUntil,row.fxPausedUntil);
      const fxProfilePausedUntil=s.fxProfilePausedUntil>now
        ||row.fxProfilePausedUntil>now
        ? Math.max(s.fxProfilePausedUntil,
          row.fxProfilePausedUntil)
        : s.fxProfilePausedUntil>0
          &&row.fxProfilePausedUntil===0 ? 0
        : s.fxProfilePausedUntil===0
          &&row.fxProfilePausedUntil>0
          ? (s.fxProfileFailStreak===0
            ? 0 : row.fxProfilePausedUntil)
          : Math.max(s.fxProfilePausedUntil,
            row.fxProfilePausedUntil);
      s={...s,pausedUntil,fxPausedUntil,
        fxProfilePausedUntil,
        lastRefusalAt:Math.max(s.lastRefusalAt,
          row.lastRefusalAt),
        pauseMs:row.lastRefusalAt>s.lastRefusalAt
          ? row.pauseMs
          : s.lastRefusalAt>row.lastRefusalAt
            ? s.pauseMs
            : Math.max(s.pauseMs,row.pauseMs),
        cautiousUntil:Math.max(s.cautiousUntil,
          row.cautiousUntil),
        hedgeSuppressedUntil:Math.max(
          s.hedgeSuppressedUntil,
          row.hedgeSuppressedUntil),
        nextStartAt:Math.max(s.nextStartAt,row.nextStartAt),
        fxFailStreak:fxPausedUntil===0
          &&s.fxPausedUntil===0&&row.fxPausedUntil>0
          ? 0
          : fxPausedUntil===row.fxPausedUntil
            &&row.fxPausedUntil>s.fxPausedUntil
            ? Math.max(s.fxFailStreak,row.fxFailStreak)
            : s.fxFailStreak,
        fxProfileFailStreak:fxProfilePausedUntil===0
          &&s.fxProfilePausedUntil===0
          &&row.fxProfilePausedUntil>0
          ? 0
          : fxProfilePausedUntil===row.fxProfilePausedUntil
            &&row.fxProfilePausedUntil
              >s.fxProfilePausedUntil
            ? Math.max(s.fxProfileFailStreak,
              row.fxProfileFailStreak)
            : s.fxProfileFailStreak};
    }
    await db.insert(schema.listingState).values({id:1,...s})
      .onConflictDoUpdate({target:schema.listingState.id,set:s});
    return s;
  };
  try{
    const rows=await db.select().from(schema.listingState)
      .where(eq(schema.listingState.id,1)).limit(1);
    const row=rows[0];
    if(!row) return;
    listingPausedUntil=Math.max(listingPausedUntil,row.pausedUntil);
    if(row.lastRefusalAt>=listingLastRefusalAt)
      listingPauseMs=Math.max(listingPauseMs,row.pauseMs);
    listingLastRefusalAt=Math.max(listingLastRefusalAt,row.lastRefusalAt);
    listingCautiousUntil=Math.max(listingCautiousUntil,row.cautiousUntil);
    listingHedgeSuppressedUntil=Math.max(
      listingHedgeSuppressedUntil,row.hedgeSuppressedUntil);
    listingNextStartAt=Math.max(listingNextStartAt,row.nextStartAt);
    if(row.fxPausedUntil>Date.now()){
      fxPausedUntil=Math.max(fxPausedUntil,row.fxPausedUntil);
      fxFailStreak=Math.max(fxFailStreak,row.fxFailStreak);
    } else if(!fxCoolingDown()){
      fxFailStreak=Math.max(fxFailStreak,row.fxFailStreak);
    }
    if(row.fxProfilePausedUntil>Date.now()){
      fxProfilePausedUntil=Math.max(fxProfilePausedUntil,
        row.fxProfilePausedUntil);
      fxProfileFailStreak=Math.max(fxProfileFailStreak,
        row.fxProfileFailStreak);
    } else if(!fxProfileCoolingDown()){
      fxProfileFailStreak=Math.max(fxProfileFailStreak,
        Math.min(row.fxProfileFailStreak,3));
    }
  }catch{ /* memory state still governs this run */ }
}
const listingRetryable=(e:unknown)=>{
  const msg=e instanceof Error?e.message:String(e);
  return /HTTP (429|5\d\d)/.test(msg)
    || /timed out|timeout|fetch failed|network|ECONN|ENOTFOUND|EAI_AGAIN/i.test(msg)
    || /RSS returned no posts/.test(msg)
    || (e instanceof Error && e.name==="TimeoutError");
};
async function raceListingHosts(
  load:(host:string,signal:AbortSignal)=>Promise<string>,
  timeoutMs:number, staggerMs:number, urgent=false,
): Promise<string> {
  const probeWaitDeadline=Date.now()+timeoutMs;
  for(;;){
    if(listingPaused())
      throw new Error("Nitter timeline HTTP 429");
    if(!(listingPausedUntil>0 && listingProbeInFlight
      && listingProbePromise)) break;
    const remaining=probeWaitDeadline-Date.now();
    if(remaining<=0)
      throw new Error("Nitter timeline HTTP 429");
    await Promise.race([listingProbePromise,
      new Promise<void>(resolve=>setTimeout(resolve,remaining))]);
  }
  const probe=listingPausedUntil>0;
  if(probe){
    listingProbeInFlight=true;
    listingProbePromise=new Promise<void>(resolve=>{
      listingProbeSettled=resolve;
    });
  }
  const hosts=listingHostOrder().slice(0,probe?1:3);
  const deadline=Date.now()+timeoutMs;
  return await new Promise<string>((resolve,reject)=>{
    let settled=false;
    let startedCount=0;
    let finishedCount=0;
    let lastError:unknown=null;
    let factError:unknown=null;
    const startedFlags=hosts.map(()=>false);
    const timers:ReturnType<typeof setTimeout>[]=[];
    const controllers:AbortController[]=[];
    const cleanup=()=>{
      for(const t of timers) clearTimeout(t);
      for(const c of controllers) c.abort();
    };
    const settleProbe=()=>{
      if(!probe) return;
      listingProbeInFlight=false;
      const settle=listingProbeSettled;
      listingProbeSettled=null;
      listingProbePromise=null;
      settle?.();
    };
    const finishOk=(body:string)=>{
      if(settled) return;
      settled=true; cleanup();
      noteListingSuccess(probe);
      settleProbe();
      resolve(body);
    };
    const finishErr=(e:unknown)=>{
      if(settled) return;
      settled=true; cleanup();
      settleProbe();
      reject(e instanceof Error?e:new Error("Nitter timeline unavailable"));
    };
    const maybeFail=()=>{
      if(settled) return;
      const allStarted=startedCount>=hosts.length;
      if(finishedCount>=startedCount
        && (allStarted || deadline-Date.now()<1500))
        finishErr(factError??lastError);
    };
    const startAttempt=(index:number)=>{
      if(settled || startedFlags[index]) return;
      const host=hosts[index];
      if(!host) return;
      if(!probe && listingPaused()){
        startedFlags[index]=true; startedCount++; finishedCount++;
        lastError=new Error("Nitter timeline HTTP 429");
        if(finishedCount>=startedCount) finishErr(lastError);
        return;
      }
      const remaining=deadline-Date.now();
      if(remaining<1500){
        startedFlags[index]=true; startedCount++; finishedCount++;
        maybeFail(); return;
      }
      startedFlags[index]=true; startedCount++;
      const controller=new AbortController();
      controllers.push(controller);
      const timer=setTimeout(()=>{
        controller.abort(new Error("The operation timed out."));
      },remaining);
      timers.push(timer);
      void (async()=>{
        let releaseSlot:(()=>void)|null=null;
        try{
          releaseSlot=await acquireListingSlot(
            index===0||finishedCount>0 ? (urgent?0:1)
              : (urgent?1:2),controller.signal);
          if(settled) return;
          if(listingPaused()){
            finishedCount++;
            lastError=new Error("Nitter timeline HTTP 429");
            if(finishedCount>=startedCount) finishErr(lastError);
            else maybeFail();
            return;
          }
          if(deadline-Date.now()<1500){
            finishedCount++;
            lastError=new Error("The operation timed out.");
            if(finishedCount>=startedCount) finishErr(lastError);
            else maybeFail();
            return;
          }
          const body=await load(host,controller.signal);
          if(settled) return;
          markListingHost(host,true);
          finishOk(body);
        }catch(e){
          if(settled) return;
          finishedCount++;
          if(!releaseSlot){ lastError=e; maybeFail(); return; }
          if(!listingRetryable(e)){
            noteListingSuccess(probe);
            factError=e;
            if(finishedCount>=startedCount) finishErr(e);
            else if(urgent){
              timers.push(setTimeout(()=>{
                if(!settled && factError) finishErr(factError);
              },1500));
              maybeFail();
            }
            else maybeFail();
            return;
          }
          lastError=e;
          markListingHost(host,false,
            /HTTP 429/.test(e instanceof Error?e.message:""));
          const next=startedFlags.findIndex(f=>!f);
          if(next>=0) startAttempt(next);
          maybeFail();
        }finally{
          clearTimeout(timer);
          releaseSlot?.();
        }
      })();
    };
    const hedgesSuppressed=Date.now()<listingHedgeSuppressedUntil
      || (!urgent&&listingLastRefusalAt>0
        && Date.now()-listingLastRefusalAt<30*60*1000);
    hosts.forEach((_,i)=>{
      if(i===0) startAttempt(0);
      else if(!hedgesSuppressed)
        timers.push(setTimeout(()=>startAttempt(i),staggerMs*i));
    });
    timers.push(setTimeout(()=>{
      finishErr(factError??lastError
        ??new Error("The operation timed out."));
    },timeoutMs+500));
  });
}
function listingMedianMs(): number {
  const fresh=listingSamples.filter(s=>Date.now()-s.at<10*60*1000 && s.ok);
  if(fresh.length<4) return 0;
  const sorted=fresh.map(s=>s.ms).sort((a,b)=>a-b);
  return sorted[Math.floor(sorted.length/2)]??0;
}

let enrichActive=0;
const enrichWaiters:{resolve:()=>void;reject:(e:Error)=>void;timer:ReturnType<typeof setTimeout>;priority:boolean}[]=[];
const enrichGateLimit=()=>fxDegraded()?6:16;
function pumpEnrichWaiters(){
  while(enrichActive<enrichGateLimit() && enrichWaiters.length>0){
    const next=enrichWaiters.shift();
    if(!next) break;
    clearTimeout(next.timer);
    enrichActive++;
    next.resolve();
  }
}
async function withEnrichSlot<T>(fn:()=>Promise<T>, waitMs:number, priority=false): Promise<T|null> {
  pumpEnrichWaiters();
  if(enrichActive>=enrichGateLimit() || enrichWaiters.length>0){
    if(enrichWaiters.length>=600) return null;
    const started=await new Promise<boolean>((resolve)=>{
      const waiter={resolve:()=>resolve(true),reject:()=>resolve(false),priority,
        timer:setTimeout(()=>{
          const i=enrichWaiters.indexOf(waiter);
          if(i>=0){ enrichWaiters.splice(i,1); resolve(false); }
        },Math.max(250,waitMs))};
      const firstNormal=priority?enrichWaiters.findIndex(w=>!w.priority):-1;
      if(firstNormal>=0) enrichWaiters.splice(firstNormal,0,waiter);
      else enrichWaiters.push(waiter);
    });
    if(!started) return null;
  } else enrichActive++;
  try{ return await fn(); }
  finally{
    enrichActive--;
    pumpEnrichWaiters();
  }
}
async function enrich(handle:string, id:string, timeoutMs=6000, priority=false): Promise<Record<string,unknown>|null> {
  if(!priority && (fxCoolingDown() || fxProbePromise))
    return null;
  let probeSettled:(()=>void)|null=null;
  if(!priority && fxFailStreak>=4){
    fxProbePromise=new Promise<void>(resolve=>{ probeSettled=resolve; });
  } else if(priority && (fxCoolingDown() || fxFailStreak>=4)){
    const probeWaitDeadline=Date.now()+timeoutMs;
    while(fxProbePromise){
      const remaining=probeWaitDeadline-Date.now();
      if(remaining<=0) return null;
      await Promise.race([fxProbePromise,
        new Promise<void>(resolve=>setTimeout(resolve,remaining))]);
      if(fxCoolingDown()) return null;
      if(fxFailStreak<4) break;
    }
    if(fxFailStreak>=4&&!fxProbePromise)
      fxProbePromise=new Promise<void>(resolve=>{ probeSettled=resolve; });
  }
  try{
  return await coalesce(`enrich-post:${handle.toLowerCase()}:${id}`, async ()=>{
    const started=Date.now();
    return withEnrichSlot(async ()=>{
      if(fxCoolingDown() && !probeSettled) return null;
      try{
        const remaining=Math.max(750,timeoutMs-(Date.now()-started));
        const fetchStarted=Date.now();
        const r=await fetch(`https://api.fxtwitter.com/${encodeURIComponent(handle)}/status/${id}`,{headers:UA,signal:AbortSignal.timeout(remaining)});
        const b=await readCapped(r,1_000_000).then(x=>JSON.parse(x) as Record<string,unknown>).catch(()=>null);
        const tweet=(b?.tweet??b?.status??null) as Record<string,unknown>|null;
        const ok=!!tweet && b?.code===200;
        recordSample(fxSamples,Date.now()-fetchStarted,ok);
        if(ok) noteFxStatusesResult(true);
        else if(r.status===403||r.status===429||r.status>=500)
          noteFxStatusesResult(false);
        if(ok && tweet && detectTweet(tweet)?.tier!=="confirmed"){
          const seenIds=new Set<string>([id]);
          const fetchChild=async(handle:string,childId:string):
            Promise<Record<string,unknown>|null>=>{
            const budget=timeoutMs-(Date.now()-started);
            if(budget<=1000 || seenIds.has(childId)) return null;
            seenIds.add(childId);
            const childStarted=Date.now();
            try{
              const cr=await fetch(
                `https://api.fxtwitter.com/${encodeURIComponent(handle)}/status/${childId}`,
                {headers:UA,signal:AbortSignal.timeout(budget)});
              const cb=await readCapped(cr,1_000_000)
                .then(x=>JSON.parse(x) as Record<string,unknown>)
                .catch(()=>null);
              const child=(cb?.tweet??cb?.status??null) as Record<string,unknown>|null;
              const childOk=!!child && cb?.code===200;
              recordSample(fxSamples,Date.now()-childStarted,childOk);
              if(childOk) noteFxStatusesResult(true);
              else if(cr.status===403||cr.status===429||cr.status>=500)
                noteFxStatusesResult(false);
              return childOk ? child : null;
            }catch(e){
              if(!(e instanceof Error && e.name==="TimeoutError"))
                noteFxStatusesResult(false);
              return null;
            }
          };
          const confirmed=()=>
            detectTweet(tweet)?.tier==="confirmed";
          const deepen=async(holder:Record<string,unknown>,
            depth:number):Promise<void>=>{
            if(confirmed()) return;
            const tomb=quoteTombstone(holder);
            const quote=(holder.quote??null) as Record<string,unknown>|null;
            const qa=(quote?.author??{}) as Record<string,unknown>;
            const target=tomb
              ? {handle:"i",id:tomb.id,parent:tomb.parent}
              : quote && str(quote.id) && !quote.quote
                ? {handle:str(qa.screen_name)||str(qa.username)||"i",
                    id:str(quote.id),parent:holder}
                : null;
            if(target){
              const inner=await fetchChild(target.handle,target.id);
              if(inner){
                target.parent.quote=inner;
                if(depth<1) await deepen(inner,depth+1);
              }
            }
            if(confirmed()) return;
            const embeddedIds=articleTweetIds(holder)
              .filter(x=>!seenIds.has(x)).slice(0,2);
            if(embeddedIds.length>0){
              const embedded:Record<string,unknown>[]=[];
              for(const embeddedId of embeddedIds){
                const child=await fetchChild("i",embeddedId);
                if(child) embedded.push(child);
                if(embedded.length>0 && detectTweet(
                  {...holder,__embedded:embedded})?.tier==="confirmed")
                  break;
              }
              if(embedded.length>0){
                const prior=Array.isArray(holder.__embedded)
                  ? holder.__embedded as Record<string,unknown>[] : [];
                holder.__embedded=[...prior,...embedded];
                if(depth<1)
                  for(const child of embedded){
                    if(confirmed()) break;
                    await deepen(child,depth+1);
                  }
              }
            }
            if(confirmed()) return;
            const parentId=replyParentId(holder);
            if(parentId){
              const parent=await fetchChild("i",parentId);
              if(parent){
                holder.__replyParent=parent;
                if(depth<1) await deepen(parent,depth+1);
              }
            }
            if(depth<1){
              for(const level of quoteChain(holder))
                if(str(level.id)) seenIds.add(str(level.id));
              for(const level of quoteChain(holder)){
                if(confirmed()) break;
                await deepen(level,depth+1);
              }
            }
          };
          await deepen(tweet,0);
        }
        return ok ? tweet : null;
      }catch(e){
        recordSample(fxSamples,Date.now()-started,false);
        if(!(e instanceof Error && e.name==="TimeoutError"))
          noteFxStatusesResult(false);
        return null;
      }
    }, timeoutMs, priority);
  });
  } finally {
    const settle=probeSettled as (()=>void)|null;
    if(settle){
      fxProbePromise=null;
      settle();
    }
  }
}
const nitterPageCache=new Map<string,{at:number;html:string}>();
let nitterPageCacheBytes=0;
function cacheListingPage(path:string, html:string){
  const prev=nitterPageCache.get(path);
  if(prev){ nitterPageCacheBytes-=prev.html.length; nitterPageCache.delete(path); }
  nitterPageCache.set(path,{at:Date.now(),html});
  nitterPageCacheBytes+=html.length;
  while(nitterPageCache.size>50 || nitterPageCacheBytes>24_000_000){
    const oldest=nitterPageCache.keys().next().value;
    if(!oldest || oldest===path) break;
    nitterPageCacheBytes-=nitterPageCache.get(oldest)?.html.length??0;
    nitterPageCache.delete(oldest);
  }
}
function dropListingPage(path:string){
  const prev=nitterPageCache.get(path);
  if(prev){ nitterPageCacheBytes-=prev.html.length; nitterPageCache.delete(path); }
}
function listingFallback(chunk:string): {tier:"confirmed"|"likely";signal:string}|null {
  const blocks=[...chunk.matchAll(/tweet-content[^>]*>([\s\S]*?)(?:<div class="quote|<div class="attachments|<div class="tweet-stats|<\/div><div class="quote)/g)]
    .map(m=>stripTags(m[1]??""));
  const quotedText=blocks.length>1?(blocks[1]??""):"";
  const quotedRaw=quotedText?detectTier(quotedText):null;
  const quotedDet=quotedRaw?{tier:quotedRaw.tier,
    signal:quotedRaw.signal.includes("quote")
      ?quotedRaw.signal:`${quotedRaw.signal} · quoted post`}:null;
  const alts=[...chunk.matchAll(/alt="([^"]*)"/g)]
    .map(m=>decodeEntities(m[1]??"")).filter(Boolean);
  const links=[...chunk.matchAll(/href="(https?:\/\/[^"]+)"/g)]
    .map(m=>decodeEntities(m[1]??""))
    .filter(u=>!/^https?:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\//i.test(u));
  const previews=[...chunk.matchAll(/class="attachments[^"]*"[^>]*>([\s\S]*?)(?:<div class="quote|<div class="tweet-stats|$)/g)]
    .map(m=>stripTags(m[1]??"")).filter(Boolean);
  const surfaceDet=detectTier([...alts,...links,...previews].join("\n"));
  if(quotedDet?.tier==="confirmed") return quotedDet;
  if(surfaceDet?.tier==="confirmed") return surfaceDet;
  if(quotedDet) return quotedDet;
  if(surfaceDet) return surfaceDet;
  const quotedAuthor=chunk.match(/quote-link" href="\/([A-Za-z0-9_]{1,15})\/status\//)?.[1]
    ??chunk.match(/class="quote[^"]*"[\s\S]{0,600}?class="username" href="\/([A-Za-z0-9_]{1,15})"/)?.[1];
  if(quotedAuthor && isEcosystemHandle(quotedAuthor))
    return {tier:"likely",signal:`quoted @${quotedAuthor}`};
  const replyingTo=chunk.match(/replying-to[\s\S]{0,200}?href="\/([A-Za-z0-9_]{1,15})"/i)?.[1]
    ??chunk.match(/Replying to\s*<a[^>]*href="\/([A-Za-z0-9_]{1,15})"/i)?.[1];
  if(replyingTo && isEcosystemHandle(replyingTo))
    return {tier:"likely",signal:`reply to @${replyingTo}`};
  return null;
}
async function nitterTimeline(handle:string, startPath?:string|null, limit=200, mode:"posts"|"replies"="posts", budgetMs=60000, opts:{listingFirst?:boolean;background?:boolean;historyBatch?:boolean;finishBatch?:boolean}={}): Promise<LiveResult> {
  let path = startPath ?? (mode==="replies" ? `/${encodeURIComponent(handle)}/with_replies` : `/${encodeURIComponent(handle)}`);
  let nextCursor: string|null = null;
  const started=Date.now();
  let scanned=0; const dates:string[]=[], seen=new Set<string>();
  type Disc={id:string;date:string;text:string;views:number;likes:number;replies:number;reposts:number;parentSignal:string;parentTier:"confirmed"|"likely"|null;fallbackSignal:string;fallbackTier:"confirmed"|"likely"|null;quote:boolean;judge:boolean;mentions:string[]};
  const candidates:Disc[]=[];
  const leadCounts=new Map<string,{name:string;count:number}>();
  const leadMentionsOf=()=>[...leadCounts.values()];
  const enrichPromises:Promise<Record<string,unknown>|null>[]=[];
  let exactQueued=0;
  const queueEnrich=(c:Disc)=>{
    const elapsed=Date.now()-started;
    const needsJudgement=c.judge && !detectTier(c.text) && !c.parentTier;
    const exactCap=fxDegraded()||(opts.historyBatch&&inSprint())?8:24;
    if(elapsed>=budgetMs || (!needsJudgement && exactQueued>=exactCap)){
      enrichPromises.push(Promise.resolve(null)); return;
    }
    if(!needsJudgement) exactQueued++;
    enrichPromises.push(enrich(handle,c.id,
      Math.max(1500,Math.min(needsJudgement&&fxDegraded()?8000:4000,budgetMs-elapsed)),
      needsJudgement));
  };
  const visited=new Set<string>();
  let sawLink=false;
  let feedEnded=false;
  let totalPosts:number|null=null;
  for (let page=0; page<60 && scanned<limit; page++) {
    if(visited.has(path)) { nextCursor=null; break; }
    visited.add(path);
    let html="";
    const cachedPage=nitterPageCache.get(path);
    if(cachedPage && Date.now()-cachedPage.at<60000){ html=cachedPage.html;
      nitterPageCache.delete(path); nitterPageCache.set(path,cachedPage); }
    else if(cachedPage) dropListingPage(path);
    else try{
      const pageTimeout=opts.listingFirst?(opts.background?14000:9000)
        : budgetMs>=20000
          ? Math.max(mode==="replies"?11000:10000,
              Math.min(opts.historyBatch&&inSprint()
                &&(opts.finishBatch||budgetMs>45000)
                ?(page===0?30000:24000)
                :(page===0?20000:18000),
                budgetMs-(Date.now()-started)-4000))
          : Math.min(mode==="replies"?11000:10000,
              Math.max(4000,budgetMs-(Date.now()-started)-2000));
      const pageStarted=Date.now();
      const medianPageMs=listingMedianMs();
      const raceStagger=opts.listingFirst&&!opts.background?2500
        :Math.min(12000,Math.max(6000,Math.floor(medianPageMs*1.25)));
      try{
        html=await raceListingHosts(async(host,signal)=>{
          const res=await fetch(`https://${host}${path}`,
            {headers:{...UA,Accept:"text/html"},signal});
          if(!res.ok){
            const errBody=await readCapped(res,200_000).catch(()=>"");
            if(/X has suspended this account|Account suspended/i.test(errBody))
              throw new Error(`Account not found on the listing source (suspended on X, HTTP ${res.status})`);
            if(/is protected|Only followers this account has approved/i.test(errBody))
              throw new Error(`Account not found on the listing source (protected on X, HTTP ${res.status})`);
            if(res.status===429) noteListingRateLimited(retryAfterMs(res));
            throw new Error(`Nitter timeline HTTP ${res.status}`);
          }
          return await readCapped(res,3_000_000);
        },pageTimeout,raceStagger,
          !!opts.listingFirst&&!opts.background);
        recordSample(listingSamples,Date.now()-pageStarted,true);
      }catch(e){
        recordSample(listingSamples,Date.now()-pageStarted,false);
        throw e;
      }
      cacheListingPage(path,html);
    }catch(e){
      if(page===0) throw e;
      nextCursor=path; break;
    }
    if(totalPosts===null){
      const stat=html.match(/profile-stat-header">Tweets<\/span><span class="profile-stat-num" title="([\d,]+)"/);
      const parsed=stat?.[1]?Number(stat[1].replace(/,/g,"")):NaN;
      if(Number.isInteger(parsed)&&parsed>=0) totalPosts=parsed;
    }
    const chunks = html.split('class="timeline-item ').slice(1);
    if(!/tweet-link" href="\//.test(html)
      && (sawLink || (startPath??"").includes("cursor=")
        || totalPosts===0)){
      feedEnded=true; nextCursor=null; break;
    }
    if(!/tweet-link" href="\//.test(html) && page===0
      && !(startPath??"").includes("cursor=")
      && chunks.length>0){
      if(/is protected|Only followers this account has approved/i.test(html))
        throw new Error("Account not found on the listing source (protected on X)");
      if(/X has suspended this account|Account suspended/i.test(html))
        throw new Error("Account not found on the listing source (suspended on X)");
      throw new Error("Nitter timeline returned no posts");
    }
    if (chunks.length===0) {
      if(page===0){
        if(/is protected|Only followers this account has approved/i.test(html))
          throw new Error("Account not found on the listing source (protected on X)");
        if(/X has suspended this account|Account suspended/i.test(html))
          throw new Error("Account not found on the listing source (suspended on X)");
        if(/profile-stat-header">Tweets<\/span><span class="profile-stat-num" title="0">/.test(html)){
          const done=finish(0,[],[],mode==="replies"?"Nitter replies (no posts yet)":"Nitter discovery (no posts yet)");
          done.nextCursor=null; done.complete=true;
          done.listingFirst=!!opts.listingFirst; done.leadMentions=[];
          done.emptyHistory=true; done.totalPosts=totalPosts??0;
          done.repliesScanned=0; done.repliesFrom=null; done.repliesTo=null;
          done.repliesCursor=null; done.repliesComplete=true;
          return done;
        }
        throw new Error("Nitter timeline returned no posts");
      }
      nextCursor=null; break;
    }
    let added=0;
    let prevText=""; let prevIsThread=false;
    for (const chunk of chunks) {
      const parentText=prevIsThread?prevText:"";
      const ownContent=chunk.match(/tweet-content[^>]*>([\s\S]*?)(?:<div class="quote|<div class="attachments|<div class="tweet-stats|<\/div><div class="quote)/);
      prevText=ownContent?stripTags(ownContent[1]??""):"";
      prevIsThread=/thread-(first|middle)/.test(chunk.slice(0,160));
      const link = chunk.match(/tweet-link" href="\/([^/"]+)\/status\/(\d+)/);
      if(!link) continue;
      sawLink=true;
      const author=link[1]??"", id=link[2]??"";
      if(seen.has(id)) continue;
      seen.add(id);
      const isThreadReply=/thread-last/.test(chunk.slice(0,160));
      if(mode==="replies" && !(author.toLowerCase()===handle.toLowerCase() && isThreadReply)) continue;
      scanned++; added++;
      const dateTitle = chunk.match(/tweet-date"><a [^>]*title="([^"]+)"/)?.[1] ?? "";
      const parsed = Date.parse(dateTitle.replace("·",""));
      const date = Number.isFinite(parsed)?new Date(parsed).toISOString().slice(0,10):"";
      if(date) dates.push(date);
      const dataUser = chunk.match(/^author-([^" ]+)/)?.[1] ?? author;
      const isRepost = dataUser.toLowerCase()!==handle.toLowerCase() || /retweeted by/i.test(chunk.slice(0,600));
      const isReply = isThreadReply || /replying-to|Replying to/i.test(chunk.slice(0,2500));
      const contentMatch = chunk.match(/tweet-content[^>]*>([\s\S]*?)(?:<div class="quote|<div class="attachments|<div class="tweet-stats|<\/div><div class="quote)/);
      const text = contentMatch?stripTags(contentMatch[1]??""):"";
      if(isRepost||!date) continue;
      if(mode==="posts" && isReply) continue;
      const parentDet = mode==="replies" ? detectTier(parentText) : null;
      const attrText=[...chunk.matchAll(/(?:alt|title|href)="([^"]*)"/g)]
        .map(m=>decodeEntities(m[1]??"")).join("\n");
      for(const name of mentionsOf(`${text}\n${parentText}\n${attrText}`)){
        const leadKey=name.toLowerCase();
        if(leadKey===handle.toLowerCase() || isGluedTimeHandle(name,handle)) continue;
        const lead=leadCounts.get(leadKey)??{name,count:0};
        lead.count++; leadCounts.set(leadKey,lead);
      }
      const chunkSignal=detectTier(`${stripTags(chunk)}\n${attrText}`);
      const judge=!!chunkSignal || /class="quote|class="attachments|\/i\/article|https?:\/\/|t\.co\//i.test(chunk);
      if(!chunkSignal && !parentDet && !judge) continue;
      const fallback=detectTier(text)?.tier!=="confirmed"
        && parentDet?.tier!=="confirmed"
        ? listingFallback(chunk) : null;
      candidates.push({id,date,text,views:parseStat(chunk,"views"),likes:parseStat(chunk,"heart"),
        replies:parseStat(chunk,"comment"),reposts:parseStat(chunk,"retweet"),
        parentSignal:parentDet?.signal??"",parentTier:parentDet?.tier??null,
        fallbackSignal:fallback?.signal??"",fallbackTier:fallback?.tier??null,
        quote:/class="quote/.test(chunk),judge,
        mentions:mentionsOf(`${text}\n${attrText}`)});
    }
    if(!opts.listingFirst) for(const c of candidates.slice(enrichPromises.length)) queueEnrich(c);
    const cursorHref = html.match(/href="(\/[^"]*\?cursor=[^"]+)"/)?.[1]?.replace(/&amp;/g,"&");
    nextCursor = cursorHref ?? null;
    const pageReserve=4000;
    const medianPage=listingMedianMs();
    const finishBatch=!!opts.historyBatch&&inSprint()
      &&(!!opts.finishBatch||budgetMs>45000);
    if(!cursorHref || visited.has(cursorHref) || Date.now()-started>Math.min(finishBatch?(mode==="replies"?54000:48000):(mode==="replies"?48000:40000),Math.floor(budgetMs*(finishBatch?0.92:0.87)))
      || (budgetMs-(Date.now()-started)<Math.max(mode==="replies"?9000:10000,
        medianPage>0?Math.floor(medianPage*0.9)+pageReserve:0))) {
      if(cursorHref && visited.has(cursorHref)) nextCursor=null;
      break;
    }
    void added;
    path = cursorHref;
    await new Promise(r=>setTimeout(r,200));
  }
  if(scanned===0 && !sawLink && !feedEnded) throw new Error("Nitter timeline returned no posts");
  if(scanned===0){
    const done=finish(0,dates,[],mode==="replies"?"Nitter replies + FxTwitter":"Nitter discovery + FxTwitter");
    done.nextCursor=nextCursor; done.complete=!nextCursor; done.totalPosts=totalPosts;
    done.leadMentions=leadMentionsOf();
    return done;
  }
  const found:ScannedPost[]=[];
  const listingDetection=(c:Disc)=>{
    const baseDetection=detectTier(c.text)
      ?? (c.parentTier?{tier:c.parentTier,signal:`reply in TapeOut thread (${c.parentSignal})`}:null);
    return c.fallbackTier==="confirmed"
      && baseDetection?.tier!=="confirmed"
      ? {tier:c.fallbackTier,signal:c.fallbackSignal}
      : baseDetection
        ?? (c.fallbackTier?{tier:c.fallbackTier,signal:c.fallbackSignal}:null);
  };
  if(opts.listingFirst){
    for(const c of candidates){
      const detection=listingDetection(c);
      if(detection) found.push({username:handle,date:c.date,title:titleOf(c.text),
        url:`https://x.com/${handle}/status/${c.id}`,views:c.views,likes:c.likes,
        replies:c.replies,reposts:c.reposts,bookmarks:0,tier:detection.tier,
        signal:detection.signal,kind:mode==="replies"?"reply":"post",mentions:c.mentions});
    }
    const done=finish(scanned,dates,found,"Nitter listing (first look)");
    done.nextCursor=nextCursor; done.complete=!nextCursor; done.totalPosts=totalPosts; done.listingFirst=true;
    done.leadMentions=leadMentionsOf();
    return done;
  }
  let enriched=await Promise.all(enrichPromises);
  const retryIdx=candidates.map((c,j)=>({c,j})).filter(({c,j})=>!enriched[j] && c.judge && !detectTier(c.text) && !c.parentTier);
  if(retryIdx.length && Date.now()-started<budgetMs){
    await new Promise(r=>setTimeout(r,600));
    const retried=await Promise.all(retryIdx.map(({c})=>enrich(handle,c.id,Math.max(1500,Math.min(6000,budgetMs-(Date.now()-started))),true)));
    enriched=[...enriched];
    retryIdx.forEach(({j},k)=>{ enriched[j]=retried[k]??null; });
  }
  candidates.forEach((c,j)=>{
      const tweet=enriched[j];
      if(tweet){
        if(mode==="posts" && (tweet.replying_to||tweet.replying_to_status)) return;
        const author=(tweet.author??{}) as Record<string,unknown>;
        const authorName=str(author.screen_name);
        if(authorName && authorName.toLowerCase()!==handle.toLowerCase()) return;
        const article=(tweet.article??null) as Record<string,unknown>|null;
        const exactDetection=detectTweet(tweet)
          ?? (c.parentTier?{tier:c.parentTier,signal:`reply in TapeOut thread (${c.parentSignal})`}:null);
        const fallbackDetection=listingDetection(c);
        const detection=fallbackDetection?.tier==="confirmed"
          && exactDetection?.tier!=="confirmed"
          ? fallbackDetection
          : exactDetection ?? fallbackDetection;
        if(!detection) return;
        const usedListingDetection=detection===fallbackDetection
          && detection!==exactDetection;
        found.push({username:handle,date:c.date,
          title:titleOf(article&&str(article.title)?str(article.title):(str(tweet.text)||c.text)),
          url:`https://x.com/${handle}/status/${c.id}`,
          views:typeof tweet.views==="number"?num(tweet.views):c.views,
          likes:typeof tweet.likes==="number"?num(tweet.likes):c.likes,
          replies:typeof tweet.replies==="number"?num(tweet.replies):c.replies,
          reposts:typeof (tweet.retweets??tweet.reposts)==="number"?num(tweet.retweets??tweet.reposts):c.reposts,
          bookmarks:num(tweet.bookmarks),
          tier:detection.tier,
          signal:!usedListingDetection&&tweet.quote&&!detectTier(c.text)&&!c.parentTier&&!detection.signal.includes("quote")
            ?`${detection.signal} · quoted post`:detection.signal,
          kind:mode==="replies"?"reply":"post",
          mentions:mentionsOf([...c.mentions,...tweetMentions(tweet)].map(n=>`@${n}`).join("\n"))});
      } else {
        const detection=listingDetection(c);
        if(detection) found.push({username:handle,date:c.date,title:titleOf(c.text),
          url:`https://x.com/${handle}/status/${c.id}`,views:c.views,likes:c.likes,
          replies:c.replies,reposts:c.reposts,bookmarks:0,tier:detection.tier,signal:detection.signal,
          kind:mode==="replies"?"reply":"post",mentions:c.mentions});
      }
  });
  const done=finish(scanned,dates,found,mode==="replies"?"Nitter replies + FxTwitter":"Nitter discovery + FxTwitter");
  done.nextCursor=nextCursor; done.complete=!nextCursor; done.totalPosts=totalPosts;
  done.leadMentions=leadMentionsOf();
  return done;
}

async function nitterRss(handle:string, urgent=false): Promise<LiveResult> {
  const xml=await raceListingHosts(async(host,signal)=>{
    const res=await fetch(`https://${host}/${encodeURIComponent(handle)}/rss`,
      {headers:UA,signal});
    if(!res.ok){
      if(res.status===429) noteListingRateLimited(retryAfterMs(res));
      throw new Error(`Nitter RSS HTTP ${res.status}`);
    }
    const body=await readCapped(res,2_000_000);
    if(!/<item>/.test(body))
      throw new Error("Nitter RSS returned no posts");
    return body;
  },urgent?7000:11000,urgent?2000:3000,urgent);
  const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(m=>m[1]??"");
  if(items.length===0) throw new Error("Nitter RSS returned no posts");
  const dates:string[]=[], candidates:{id:string;date:string;text:string;fallbackTier:"confirmed"|"likely"|null;fallbackSignal:string;mentions:string[]}[]=[];
  for(const item of items.slice(0,200)){
    const link=item.match(/<link>([^<]+)<\/link>/)?.[1]??"";
    const id=link.match(/status\/(\d+)/)?.[1]??"";
    const pub=item.match(/<pubDate>([^<]+)<\/pubDate>/)?.[1]??"";
    const parsed=Date.parse(pub);
    const date=Number.isFinite(parsed)?new Date(parsed).toISOString().slice(0,10):"";
    if(date) dates.push(date);
    const title=stripTags(item.match(/<title>([\s\S]*?)<\/title>/)?.[1]??"");
    const descHtml=(item.match(/<description>([\s\S]*?)<\/description>/)?.[1]??"")
      .replace(/<!\[CDATA\[|\]\]>/g,"");
    const desc=stripTags(descHtml);
    const ownText = desc.split(/<hr|—{3,}/)[0] ?? desc;
    const descDecoded=decodeEntities(descHtml);
    const attrText=[...descDecoded
      .matchAll(/(?:alt|title|href)="([^"]*)"/g)]
      .map(m=>decodeEntities(m[1]??"")).join("\n");
    const judge=/<hr|<img|<video|class="quote|class="attachments|\/i\/article|https?:\/\/|t\.co\//i
      .test(`${descDecoded}\n${attrText}`);
    if(!(id&&date&&(judge||isTapeOut(`${title}\n${desc}\n${attrText}`)))) continue;
    const linkAuthor=link.match(/\/([A-Za-z0-9_]{1,15})\/status\/\d+/)?.[1]??"";
    const ownPost=linkAuthor.toLowerCase()===handle.toLowerCase()
      && !/^RT by @/i.test(title) && !/^R to @/i.test(title);
    let fallback:{tier:"confirmed"|"likely";signal:string}|null=null;
    if(ownPost){
      const descParts=descDecoded.split(/<hr[^>]*>|—{3,}/);
      const ownDet=detectTier(stripTags(descParts[0]??""));
      const quotedText=descParts.slice(1).map(p=>stripTags(p)).join("\n");
      const quotedRaw=quotedText?detectTier(quotedText):null;
      const quotedDet=quotedRaw?{tier:quotedRaw.tier,
        signal:quotedRaw.signal.includes("quote")
          ?quotedRaw.signal:`${quotedRaw.signal} · quoted post`}:null;
      const alts=[...descDecoded.matchAll(/alt="([^"]*)"/g)]
        .map(m=>decodeEntities(m[1]??"")).filter(Boolean);
      const links=[...descDecoded.matchAll(/href="(https?:\/\/[^"]+)"/g)]
        .map(m=>decodeEntities(m[1]??""))
        .filter(u=>!/^https?:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\//i.test(u));
      const previews=[...descDecoded.matchAll(/class="attachments[^"]*"[^>]*>([\s\S]*?)(?:<div class="quote|<div class="tweet-stats|$)/g)]
        .map(m=>stripTags(m[1]??"")).filter(Boolean);
      const surfaceDet=detectTier([...alts,...links,...previews].join("\n"));
      fallback=[ownDet,quotedDet,surfaceDet].find(d=>d?.tier==="confirmed")
        ?? ownDet ?? quotedDet ?? surfaceDet;
    }
    candidates.push({id,date,text:title||ownText,
      fallbackTier:fallback?.tier??null,fallbackSignal:fallback?.signal??"",
      mentions:mentionsOf(`${ownText}\n${attrText}`)
        .filter(n=>n.toLowerCase()!==handle.toLowerCase()
          && !isGluedTimeHandle(n,handle))});
  }
  const found:ScannedPost[]=[];
  let unproven=0;
  const rssBatch=candidates.slice(0,30);
  const rssTweets=await Promise.all(rssBatch.map(c=>
    enrich(handle,c.id,urgent?3000:6000)));
  candidates.forEach((c,idx)=>{
    const tweet=idx<rssBatch.length?rssTweets[idx]:null;
    if(tweet){
      if(tweet.replying_to||tweet.replying_to_status) return;
      const author=(tweet.author??{}) as Record<string,unknown>;
      const authorName=str(author.screen_name)||str(author.username);
      if(tweet.reposted_by||tweet.retweeted_status
        || (authorName && authorName.toLowerCase()!==handle.toLowerCase())) return;
      const article=(tweet.article??null) as Record<string,unknown>|null;
      const exactDet=detectTweet(tweet);
      const detection=c.fallbackTier==="confirmed"
        && exactDet?.tier!=="confirmed"
        ? {tier:c.fallbackTier,signal:c.fallbackSignal}
        : exactDet
          ?? (c.fallbackTier?{tier:c.fallbackTier,signal:c.fallbackSignal}:null);
      if(!detection) return;
      found.push({username:handle,date:c.date,title:titleOf(article&&str(article.title)?str(article.title):c.text),
        url:`https://x.com/${handle}/status/${c.id}`,views:num(tweet.views),likes:num(tweet.likes),
        replies:num(tweet.replies),reposts:num(tweet.retweets??tweet.reposts),bookmarks:num(tweet.bookmarks),
        tier:detection.tier,signal:detection.signal,
        kind:"post",mentions:tweetMentions(tweet)});
      return;
    }
    if(c.fallbackTier){
      found.push({username:handle,date:c.date,title:titleOf(c.text),
        url:`https://x.com/${handle}/status/${c.id}`,views:0,likes:0,
        replies:0,reposts:0,bookmarks:0,
        tier:c.fallbackTier,signal:c.fallbackSignal,
        kind:"post",mentions:c.mentions});
      return;
    }
    unproven++;
  });
  if(found.length===0 && unproven>0)
    throw new Error("RSS found posts but metrics provider failed");
  return finish(Math.min(items.length,200),dates,found,"Nitter RSS + FxTwitter");
}

async function enrichIds(handle:string, ids:string[], provider:string, scanned:number): Promise<LiveResult> {
  const found:ScannedPost[]=[], dates:string[]=[];
  const enrichStarted=Date.now();
  for(let i=0;i<ids.length;i+=16){
    if(found.length>0 && Date.now()-enrichStarted>20000) break;
    const batch=ids.slice(i,i+16);
    const enriched=await Promise.all(batch.map(id=>enrich(handle,id)));
    batch.forEach((id,j)=>{
      const tweet=enriched[j]; if(!tweet) return;
      const author=(tweet.author??{}) as Record<string,unknown>;
      const authorName=str(author.screen_name);
      if(authorName && authorName.toLowerCase()!==handle.toLowerCase()) return;
      const detection=detectTweet(tweet); if(!detection) return;
      const ts=typeof tweet.created_timestamp==="number"?tweet.created_timestamp*1000:Date.parse(str(tweet.created_at));
      const date=Number.isFinite(ts)?new Date(ts).toISOString().slice(0,10):"";
      if(!date) return; dates.push(date);
      const article=(tweet.article??null) as Record<string,unknown>|null;
      found.push({username:handle,date,title:titleOf(article&&str(article.title)?str(article.title):str(tweet.text)),
        url:`https://x.com/${handle}/status/${id}`,views:num(tweet.views),likes:num(tweet.likes),
        replies:num(tweet.replies),reposts:num(tweet.retweets??tweet.reposts),bookmarks:num(tweet.bookmarks),
        tier:detection.tier,signal:detection.signal,
        kind:(tweet.replying_to||tweet.replying_to_status)?"reply":"post",mentions:tweetMentions(tweet)});
    });
  }
  if(found.length===0) throw new Error(`${provider} found no usable TapeOut posts`);
  void dates;
  return finish(scanned,[],found,provider);
}
async function syndication(handle:string): Promise<LiveResult> {
  let lastErr="";
  for(let attempt=0;attempt<2;attempt++){
    try{
      const res=await fetch(`https://syndication.twitter.com/srv/timeline-profile/screen-name/${encodeURIComponent(handle)}`,
        {headers:{...UA,Accept:"text/html"},signal:AbortSignal.timeout(6000)});
      const body=await readCapped(res,2_000_000);
      const ids=[...new Set([...body.matchAll(/status\/(\d{10,})/g)].map(m=>m[1]??""))].filter(Boolean).slice(0,500);
      if(ids.length===0) throw new Error("Syndication returned no post IDs");
      return await enrichIds(handle,ids,"X syndication + FxTwitter",ids.length);
    }catch(e){ lastErr=e instanceof Error?e.message:String(e); }
  }
  throw new Error(lastErr||"Syndication failed");
}
async function searchDiscovery(ctx:Ctx, handle:string): Promise<LiveResult> {
  const queries=[`site:x.com/${handle}/status TapeOut`,`site:x.com/${handle}/status BEM Behemoth TapeCode`];
  const ids=new Set<string>();
  for(const q of queries){
    const r=await ctx.tool.web_search(q);
    const content=r.content as {results?:{url:string|null;snippet:string|null}[]}|null;
    for(const result of content?.results ?? []){
      for(const m of `${result.url??""} ${result.snippet??""}`.matchAll(new RegExp(`x\\.com/${handle}/status/(\\d+)`,"gi"))) ids.add(m[1]??"");
    }
  }
  const list=[...ids].filter(Boolean).slice(0,200);
  if(list.length===0) throw new Error("Search discovery found no post IDs");
  return enrichIds(handle,list,"Search discovered + FxTwitter",list.length);
}
async function duckDuckGo(handle:string): Promise<LiveResult> {
  const ids=new Set<string>();
  for(const host of ["html.duckduckgo.com/html/","lite.duckduckgo.com/lite/"]){
    try{
      const q=encodeURIComponent(`site:x.com/${handle}/status TapeOut`);
      const res=await fetch(`https://${host}?q=${q}`,{headers:{...UA,Accept:"text/html"},signal:AbortSignal.timeout(6000)});
      const raw=await readCapped(res,1_000_000);
      let body: string;
      try{ body=decodeURIComponent(raw.replace(/\+/g," ")); }
      catch{ body=raw.replace(/%2f/gi,"/").replace(/%3a/gi,":").replace(/\+/g," "); }
      for(const m of body.matchAll(new RegExp(`x\\.com/${handle}/status/(\\d+)`,"gi"))) ids.add(m[1]??"");
    }catch{ /* next host */ }
    if(ids.size>0) break;
  }
  const list=[...ids].filter(Boolean).slice(0,200);
  if(list.length===0) throw new Error("DuckDuckGo discovery found no post IDs");
  return enrichIds(handle,list,"DuckDuckGo discovered + FxTwitter",list.length);
}
function mergeRepliesFirstLook(main:LiveResult, replies:LiveResult): LiveResult {
  const ids=new Set(main.posts.map(x=>statusId(x.url)));
  main.posts=[...main.posts,...replies.posts.filter(x=>!ids.has(statusId(x.url)))]
    .sort((a,b)=>b.date.localeCompare(a.date));
  main.postsFrom=main.scannedFrom; main.postsTo=main.scannedTo;
  main.repliesScanned=replies.scanned;
  main.repliesFrom=replies.scannedFrom; main.repliesTo=replies.scannedTo;
  main.repliesCursor=replies.nextCursor??null;
  main.repliesComplete=!!replies.complete;
  main.scanned+=replies.scanned;
  main.scannedFrom=[main.scannedFrom,replies.scannedFrom].filter(Boolean).sort()[0]??null;
  main.scannedTo=[main.scannedTo,replies.scannedTo].filter(Boolean).sort().at(-1)??null;
  const leadMap=new Map<string,{name:string;count:number}>();
  for(const lead of [...(main.leadMentions??[]),...(replies.leadMentions??[])]){
    const entry=leadMap.get(lead.name.toLowerCase())??{name:lead.name,count:0};
    entry.count+=lead.count; leadMap.set(lead.name.toLowerCase(),entry);
  }
  main.leadMentions=[...leadMap.values()];
  if(replies.scanned>0 || replies.posts.length>0) main.emptyHistory=false;
  main.provider=`${main.provider} + replies first look`;
  if(main.totalPosts==null) main.totalPosts=replies.totalPosts??null;
  return main;
}
async function fetchLive(ctx:Ctx, handle:string, fast=false, repliesTo:string|null=null, repliesNeverStarted=false, background=false): Promise<LiveResult> {
  const errors:string[]=[];
  const liveStarted=Date.now();
  let primary: LiveResult|null = null;
  try{ primary = fast
    ? await (async()=>{
        const listing=nitterTimeline(handle,null,20,"posts",4000,{listingFirst:true,background});
        const startReplies=()=>nitterTimeline(handle,null,20,"replies",4000,{listingFirst:true,background})
          .catch(()=>null);
        const repliesPage=background?null:startReplies();
        const notFound=listing.then(
          ()=>new Promise<LiveResult>(()=>{}),
          (e:unknown)=>{
            if(e instanceof Error && /HTTP 404/.test(e.message))
              throw new Error(`Account not found on the listing source (${e.message})`);
            if(e instanceof Error && e.message.startsWith("Account not found"))
              throw e;
            return new Promise<LiveResult>(()=>{});
          });
        const rssPage=background?null
          :new Promise<LiveResult>((resolve,reject)=>setTimeout(
            ()=>nitterRss(handle,true).then(resolve,reject),
            1200));
        const rssFact=rssPage?rssPage.then(
          ()=>new Promise<LiveResult>(()=>{}),
          async (e:unknown)=>{
            if(e instanceof Error && /Nitter RSS HTTP 404/.test(e.message)){
              await new Promise(r=>setTimeout(r,500));
              throw new Error(`Account not found on the listing source (${e.message})`);
            }
            return new Promise<LiveResult>(()=>{});
          }):new Promise<LiveResult>(()=>{});
        void rssFact.catch(()=>{});
        const anyFirst=Promise.any([
          listing,
          ...(rssPage?[rssPage]:[]),
        ]);
        void anyFirst.catch(()=>{});
        const main=await Promise.race([anyFirst, notFound, rssFact,
          ...(background?[]:[new Promise<LiveResult>((_resolve,reject)=>
            setTimeout(()=>reject(new Error("The operation timed out.")),
              Math.max(500,10000-(Date.now()-liveStarted))))])]);
        const replies=main.emptyHistory ? null
          : await Promise.race([repliesPage??startReplies(),
            new Promise<null>(resolve=>setTimeout(()=>resolve(null),
              background?14000
                : Date.now()-liveStarted>6000?500:1500))]);
        if(replies && main.listingFirst) mergeRepliesFirstLook(main,replies);
        if(main.emptyHistory && main.posts.length===0) return main;
        if(main.posts.length===0){
          const exactBoth=async():Promise<LiveResult>=>{
            const [a,b]=await Promise.allSettled([
              nitterTimeline(handle,null,20,"posts",5000),
              nitterTimeline(handle,null,20,"replies",5000)]);
            const ok=[a,b].flatMap(r=>r.status==="fulfilled"?[r.value]:[]);
            if(!ok.length) throw new Error("exact judgement pages failed");
            const first=ok[0] as LiveResult;
            for(const extra of ok.slice(1)){
              const ids=new Set(first.posts.map(x=>statusId(x.url)));
              first.posts=[...first.posts,
                ...extra.posts.filter(x=>!ids.has(statusId(x.url)))]
                .sort((x,y)=>y.date.localeCompare(x.date));
            }
            return first;
          };
          const deep:(()=>Promise<LiveResult>)[]=background?[
            ()=>nitterTimeline(handle,null,20,"posts",10000),
            ()=>nitterTimeline(handle,null,20,"replies",10000),
          ]:[
            exactBoth,
            ()=>nitterRss(handle,true),
            ()=>duckDuckGo(handle),
          ];
          for(const source of deep){
            const gateMs=background?30000:8500;
            if(Date.now()-liveStarted>gateMs) break;
            try{
              const extra=background?await source()
                :await Promise.race([source(),
                  new Promise<LiveResult>((_resolve,reject)=>setTimeout(
                    ()=>reject(new Error("zero chain wait capped")),
                    Math.max(500,gateMs-(Date.now()-liveStarted))))]);
              if(extra.posts.length>0){
                const ids=new Set(main.posts.map(x=>statusId(x.url)));
                main.posts=[...main.posts,...extra.posts.filter(x=>!ids.has(statusId(x.url)))]
                  .sort((a,b)=>b.date.localeCompare(a.date));
                main.provider=`${main.provider} + ${extra.provider}`;
                if(!main.scannedTo)
                  main.scannedTo=main.posts.map(x=>x.date).sort().at(-1)??null;
                break;
              }
            }catch{ /* next source; zero stays honest if all fail */ }
          }
        }
        return main;
      })()
    : await (async()=>{
        const sequentialReplies=background&&listingDegraded();
        const startRepliesPage=()=>nitterTimeline(handle,null,20,"replies",4000,{listingFirst:true,background}).catch(()=>null);
        const repliesPage=repliesNeverStarted&&!sequentialReplies
          ? startRepliesPage()
          : Promise.resolve(null);
        const main=await nitterTimeline(handle,null,40,"posts",20000);
        if(main.emptyHistory) return main;
        const replies=await Promise.race([
          repliesNeverStarted&&sequentialReplies?startRepliesPage():repliesPage,
          new Promise<null>(resolve=>setTimeout(()=>resolve(null),sequentialReplies?14000:12000))]);
        if(replies) mergeRepliesFirstLook(main,replies);
        return main;
      })(); }
  catch(e){
    if(e instanceof AggregateError)
      for(const inner of e.errors) errors.push(inner instanceof Error?inner.message:String(inner));
    else errors.push(e instanceof Error?e.message:String(e));
  }
  if(fast && primary) return primary;
  if(fast && !primary){
    const notFoundError=errors.find(e=>e.startsWith("Account not found"));
    if(notFoundError) throw new Error(notFoundError);
    if(errors.some(e=>/Nitter RSS HTTP 404/.test(e)))
      throw new Error(`Account not found on the listing source (${errors.join("; ")})`);
    if(errors.some(e=>/HTTP 404/.test(e)))
      throw new Error(`Account not found on the listing source (${errors.join("; ")})`);
    try{ return background?await fxStatuses(handle,background)
      :await Promise.race([fxStatuses(handle,background),
        new Promise<LiveResult>((_resolve,reject)=>setTimeout(
          ()=>reject(new Error("FxTwitter newest page wait capped")),
          Math.max(1000,Math.min(4000,
            10500-(Date.now()-liveStarted)))))]); }
    catch(e){ errors.push(e instanceof Error?e.message:String(e)); }
    throw new Error(`Live scan temporarily unavailable (${errors.join("; ")})`);
  }
  if(primary?.emptyHistory && primary.posts.length===0) return primary;
  const primaryLandedAt = Date.now();
  const staleTop = !primary || !primary.scannedTo
    || Date.now() - Date.parse(`${primary.scannedTo}T00:00:00Z`) > 48*60*60*1000;
  if (staleTop) {
    const listing404 = !primary && errors.some(e=>/HTTP 404/.test(e)
      || e.startsWith("Account not found"));
    const discovery:(()=>Promise<LiveResult>)[]=listing404
      ? [()=>nitterRss(handle,!background)]
      : (background && !primary)
      ? [()=>fxStatuses(handle,true), ()=>nitterRss(handle,!background)]
      : [
      ()=>fxStatuses(handle,background), ()=>nitterRss(handle,!background),
      ()=>duckDuckGo(handle), ()=>syndication(handle),
      ()=>searchDiscovery(ctx,handle),
    ];
    for(const [providerIndex,provider] of discovery.entries()){
      if(primary && providerIndex>0 && Date.now()-liveStarted>8000) break;
      try{
        const discoveryCapMs = providerIndex===0
          ? Math.max(1000,primaryLandedAt+9000-Date.now())
          : Math.max(1000,14000-(Date.now()-liveStarted));
        const extra = primary
          ? await Promise.race([provider(),
              new Promise<LiveResult>((_resolve,reject)=>setTimeout(
                ()=>reject(new Error("discovery wait capped")),discoveryCapMs))])
          : await provider();
        if(!primary) return extra;
        const listingTop = primary.scannedTo;
        const ids = new Set(primary.posts.map(x=>statusId(x.url)));
        const fresh = extra.posts.filter(x=>!ids.has(statusId(x.url)));
        if(fresh.length>0){
          const freshNewest=fresh.map(x=>x.date).sort().at(-1)??"";
          const covered=!!extra.scannedFrom && !!primary.scannedTo
            && extra.scannedFrom < primary.scannedTo;
          if(primary.scannedTo && freshNewest>=primary.scannedTo && !covered){
            primary.gapProved=primary.scannedTo; primary.gapProvedTop=freshNewest;
          }
          const freshReplyNewest=fresh.filter(x=>x.kind==="reply").map(x=>x.date).sort().at(-1)??"";
          const repliesCovered=!!extra.scannedFrom && !!repliesTo && extra.scannedFrom < repliesTo;
          if(repliesTo && freshReplyNewest>=repliesTo && !repliesCovered){
            primary.gapProvedReplies=repliesTo; primary.gapProvedRepliesTop=freshReplyNewest;
          }
          primary.posts = [...primary.posts, ...fresh].sort((a,b)=>b.date.localeCompare(a.date));
          primary.provider = `${primary.provider} + ${extra.provider}`;
        }
        const overlaps = !extra.scannedFrom || !primary.scannedTo
          || extra.scannedFrom <= primary.scannedTo;
        if(overlaps){
          const newest = [primary.scannedTo, extra.scannedTo].filter(Boolean).sort();
          primary.scannedTo = newest[newest.length-1] ?? primary.scannedTo;
          const oldest = [primary.scannedFrom, extra.scannedFrom].filter(Boolean).sort();
          primary.scannedFrom = oldest[0] ?? primary.scannedFrom;
        }
        if(primary.scannedTo && Date.now()-Date.parse(`${primary.scannedTo}T00:00:00Z`)<=48*60*60*1000) break;
        if(fresh.length===0
          && extra.provider==="FxTwitter newest page"
          && listingTop && extra.scannedTo
          && extra.scannedTo<=listingTop
          && (!repliesTo || repliesTo>=extra.scannedTo
            || (!!extra.scannedFrom && extra.scannedFrom<repliesTo)))
          break;
      }catch(e){ errors.push(e instanceof Error?e.message:String(e));
        if(primary && e instanceof Error && e.message==="discovery wait capped") break; }
    }
  }
  if(primary) return primary;
  if(errors.some(e=>/HTTP 404/.test(e)))
    throw new Error(`Account not found on the listing source (${errors.join("; ")})`);
  const notFound=errors.find(e=>e.startsWith("Account not found"));
  if(notFound) throw new Error(notFound);
  throw new Error(`Live scan temporarily unavailable (${errors.join("; ")})`);
}

async function readCache(ctx: Ctx, key: string) {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.profileCache).where(eq(schema.profileCache.usernameKey, key)).limit(1);
  return rows[0] ?? null;
}
async function persistLeads(_ctx: Ctx, _sourceHandle: string,
  _leads: {name:string;count:number}[]|undefined): Promise<void> {
  // Mentioned accounts are derived from counted posts at discovery time;
  // no separate lead list is stored.
}
function effectiveState(mainState:string, repliesState:string): ProfileResult["scanState"] {
  if(mainState==="complete" && repliesState==="complete") return "complete";
  if(mainState==="stopped" || repliesState==="stopped") return "stopped";
  return "partial";
}
function cacheToResult(row: NonNullable<Awaited<ReturnType<typeof readCache>>>, status: ProfileResult["status"], message?: string | null): ProfileResult {
  let posts: ScannedPost[] = [];
  try { posts = parseStoredPosts(row.postsJson); } catch { posts = []; }
  return { status, username: row.username, scanned: row.scanned, scannedFrom: row.scannedFrom, scannedTo: row.scannedTo,
    found: posts.length, posts: posts.map(x=>({...x,mentions:[]})), fetchedAt: row.fetchedAt.toISOString(),
    message: message===undefined?row.lastError:message, provider: "cache",
    scanState: effectiveState(row.scanState,row.repliesState),
    postsScanned: Math.max(0,row.scanned-row.repliesScanned), repliesScanned: row.repliesScanned,
    postsFrom: row.postsFrom, repliesFrom: row.repliesFrom,
    postsTo: row.postsTo, repliesTo: row.repliesTo,
    repliesState: (["pending","partial","complete","stopped"].includes(row.repliesState)?row.repliesState:"pending") as ProfileResult["repliesState"],
    mainState: (["partial","complete","stopped"].includes(row.scanState)?row.scanState:"partial") as ProfileResult["mainState"],
    totalPosts:row.totalPosts,needsEnrich:false };
}

const scanLocks=new Map<string,Promise<unknown>>();
let scanActive=0;
type ScanPriority=0|1|2;
const scanWaiters:{priority:ScanPriority;seq:number;resolve:()=>void;reject:(e:Error)=>void;timer:ReturnType<typeof setTimeout>}[]=[];
let scanWaiterSeq=0;
class QueueBusyError extends Error {}
function isQueueBusy(e:unknown): boolean { return e instanceof QueueBusyError; }
async function withScanSlot<T>(fn:()=>Promise<T>, priority:ScanPriority=1): Promise<T> {
  if(scanActive>=(priority===2?9:7)){
    const cap=priority===2?90:priority===1?60:30;
    if(scanWaiters.length>=cap) throw new QueueBusyError("Scan queue is full; retry shortly");
    await new Promise<void>((resolve,reject)=>{
      const waiter={priority,seq:scanWaiterSeq++,resolve,reject,
        timer:setTimeout(()=>{
          const i=scanWaiters.indexOf(waiter);
          if(i>=0){ scanWaiters.splice(i,1); reject(new QueueBusyError("Scan queue wait timed out; retry shortly")); }
        },75000)};
      scanWaiters.push(waiter);
    });
  }
  else scanActive++;
  try{ return await fn(); }
  finally{
    scanWaiters.sort((a,b)=>b.priority-a.priority||a.seq-b.seq);
    const next=scanWaiters[0];
    if(next && scanActive<=(next.priority===2?9:7)){
      scanWaiters.shift(); clearTimeout(next.timer); next.resolve();
    } else scanActive--;
  }
}
function withScanLock<T>(key:string, fn:()=>Promise<T>, priority:ScanPriority=1): Promise<T> {
  const prev=scanLocks.get(key)??Promise.resolve();
  const run=prev.then(()=>withScanSlot(fn,priority),()=>withScanSlot(fn,priority));
  const stored=run.then(()=>undefined,()=>undefined);
  scanLocks.set(key,stored);
  void stored.then(()=>{ if(scanLocks.get(key)===stored) scanLocks.delete(key); });
  return run;
}
const inFlight=new Map<string,Promise<unknown>>();
function coalesce<T>(key:string, fn:()=>Promise<T>): Promise<T> {
  const existing=inFlight.get(key) as Promise<T>|undefined;
  if(existing) return existing;
  const run=fn();
  inFlight.set(key,run);
  const done=()=>{ if(inFlight.get(key)===run) inFlight.delete(key); };
  void run.then(done,done);
  return run;
}
function queuedErrorResult(handle:string, cached:NonNullable<Awaited<ReturnType<typeof readCache>>>): ProfileResult {
  return { status:"error", username:handle, scanned:0, scannedFrom:null, scannedTo:null, found:0, posts:[],
    fetchedAt:cached.fetchedAt.toISOString(), message:cached.lastError, provider:null,
    scanState:"stopped", postsScanned:0, repliesScanned:0, postsFrom:null, repliesFrom:null, postsTo:null, repliesTo:null, repliesState:"pending", mainState:"stopped", totalPosts:null,needsEnrich:false };
}
const WAITING_ERROR="Listing source has not served the newest posts yet; gap paging waits for it to catch up.";
const REPLIES_ERROR="Newest replies check failed; will retry.";
function markerError(prev:string|null|undefined, waiting:boolean, replies:boolean, extra?:string): string|null {
  const parts:string[]=[];
  if(waiting && prev?.includes("has not served the newest posts")) parts.push(WAITING_ERROR);
  if(replies && prev?.includes("replies check failed")) parts.push(REPLIES_ERROR);
  if(extra) parts.push(extra);
  return parts.length?parts.join(" "):null;
}
function isMarkerOnlyError(error:string|null|undefined): boolean {
  if(!error) return true;
  return error.replace(WAITING_ERROR,"").replace(REPLIES_ERROR,"").trim()==="";
}
function topRefreshAge(cached:NonNullable<Awaited<ReturnType<typeof readCache>>>|null): number {
  return cached?.lastTopRefreshAt ? Date.now()-cached.lastTopRefreshAt.getTime() : Infinity;
}
async function searchOne(ctx: Ctx, handle: string, force: boolean, bypassCooldown = false, fastFirst = false, priority:ScanPriority=2, background = false): Promise<ProfileResult> {
  return coalesce(`search:${handle.toLowerCase()}:${force?1:0}:${bypassCooldown?1:0}:${fastFirst?1:0}`,
    ()=>searchOneQueued(ctx,handle,force,bypassCooldown,fastFirst,priority,background));
}
async function searchOneQueued(ctx: Ctx, handle: string, force: boolean, bypassCooldown = false, fastFirst = false, priority:ScanPriority=2, background = false): Promise<ProfileResult> {
  if(!force){
    const cached=await readCache(ctx,handle.toLowerCase());
    const age=cached ? Date.now()-cached.fetchedAt.getTime() : Infinity;
    if(cached && (cached.scanned>0
      || (cached.scanState==="complete" && cached.repliesState==="complete"))
      && isMarkerOnlyError(cached.lastError) && topRefreshAge(cached)<CACHE_MS) return cacheToResult(cached,"cached");
    if(cached && cached.scanned===0 && cached.lastError && age<2*60*1000)
      return queuedErrorResult(handle,cached);
  }
  try{
    return await withScanLock(handle.toLowerCase(),()=>searchOneInner(ctx,handle,force,bypassCooldown,fastFirst,background),priority);
  }catch(e){
    if(!isQueueBusy(e)) throw e;
    const cached=await readCache(ctx,handle.toLowerCase()).catch(()=>null);
    if(cached && cached.scanned>0) return cacheToResult(cached,"cached","Scan queue is busy just now, showing the last saved result.");
    if(!cached){
      try{ await ctx.db<typeof schema>().insert(schema.profileCache).values({
        usernameKey:handle.toLowerCase(), username:handle, scanned:0, scannedFrom:null, scannedTo:null,
        found:0, postsJson:"[]", fetchedAt:new Date(), cursor:null, scanState:"stopped",
        repliesCursor:null, repliesScanned:0, repliesState:"pending", postsFrom:null,
        repliesFrom:null, postsTo:null, repliesTo:null,
        lastError:"Scan queue was busy; queued for the background scan.", lastTopRefreshAt:null,
      }); }catch{ /* a concurrent search queued it first */ }
    }
    return { status:"error", username:handle, scanned:0, scannedFrom:null, scannedTo:null, found:0, posts:[],
      fetchedAt:cached?.fetchedAt.toISOString()??null,
      message:"Scan queue is busy just now. This username is queued and the background scan will pick it up; try again in a few minutes.",
      provider:null, scanState:"stopped", postsScanned:0, repliesScanned:0, postsFrom:null, repliesFrom:null,
      postsTo:null, repliesTo:null, repliesState:"pending", mainState:"stopped", totalPosts:null,needsEnrich:false };
  }
}
async function searchOneInner(ctx: Ctx, handle: string, force: boolean, bypassCooldown = false, fastFirst = false, background = false): Promise<ProfileResult> {
const key = handle.toLowerCase();
const cached = await readCache(ctx, key);
const age = cached ? Date.now() - cached.fetchedAt.getTime() : Infinity;
if (cached && cached.scanned===0 && cached.lastError && age < 2*60*1000 && !force) {
  return queuedErrorResult(handle,cached);
}
if (cached && (cached.scanned>0
  || (cached.scanState==="complete" && cached.repliesState==="complete"))
  && !force && isMarkerOnlyError(cached.lastError) && topRefreshAge(cached) < CACHE_MS) return cacheToResult(cached, "cached");
if (cached && (cached.scanned>0
  || (cached.scanState==="complete" && cached.repliesState==="complete"))
  && force && !bypassCooldown && isMarkerOnlyError(cached.lastError) && topRefreshAge(cached) < COOLDOWN_MS) {
  return cacheToResult(cached, "cooldown", "Refreshed recently. Please wait a few minutes before refreshing again.");
}
try {
  const sequentialTop=background&&listingDegraded();
  const startRepliesTop=()=>nitterTimeline(handle,null,20,"replies",20000).catch(()=>null);
  const repliesTopPromise = cached?.repliesState==="complete"&&!sequentialTop
    ? startRepliesTop()
    : Promise.resolve(null);
  // A user search (fastFirst) always takes the listing-first fast path,
  // even for an already scanned account: the exact pass follows in the
  // background via enrichTop. The slow exact top read (20s main budget
  // plus a long replies wait) stays for background top refreshes only.
  const live = await fetchLive(ctx, handle, fastFirst, cached?.repliesTo ?? cached?.scannedTo ?? null,
    !cached || (cached.repliesScanned===0 && !cached.repliesCursor && cached.repliesState!=="complete"), background);
  let repliesTopSkipped=false;
  const repliesTop = cached?.repliesState==="complete"&&sequentialTop
    ? await startRepliesTop()
    : fastFirst && cached?.repliesState==="complete"
      ? await Promise.race([repliesTopPromise,
          new Promise<null>(resolve=>setTimeout(
            ()=>{ repliesTopSkipped=true; resolve(null); },1500))])
      : await repliesTopPromise;
  const db = ctx.db<typeof schema>();
  let mergedPosts = live.posts; let mergedScanned = live.scanned;
  let mergedFrom = live.scannedFrom;
  const emptyContradiction = !!live.emptyHistory && !!cached && cached.found>0;
  let cursor = emptyContradiction ? cached.cursor : live.nextCursor ?? null;
  let scanState = emptyContradiction ? cached.scanState
    : live.complete ? "complete" : "partial";
  let repliesState = cached?.repliesState ?? "pending";
  let repliesCursor = cached?.repliesCursor ?? null;
  const adoptReplies = !emptyContradiction && live.repliesScanned!==undefined
    && (!cached || (cached.repliesScanned===0 && !cached.repliesCursor
      && cached.repliesState!=="complete"));
  if(adoptReplies){
    repliesState = live.repliesComplete ? "complete" : "partial";
    repliesCursor = live.repliesCursor ?? null;
  }
  if (cached) {
    let old: ScannedPost[]=[]; try{ old=parseStoredPosts(cached.postsJson); }catch{ old=[]; }
    mergedPosts=dedupePosts([...live.posts, ...(repliesTop?.posts ?? []), ...old]);
    const repliesScanned=cached.repliesScanned ?? 0;
    const adoptedReplies=adoptReplies?(live.repliesScanned??0):0;
    mergedScanned=Math.max(cached.scanned+adoptedReplies, live.scanned+repliesScanned);
    if (cached.cursor || cached.scanState==="complete") {
      cursor=cached.cursor; scanState=cached.scanState;
    }
    mergedFrom=[cached.scannedFrom,live.scannedFrom].filter(Boolean).sort()[0] ?? null;
    const prevPostsTo = cached.postsTo ?? cached.scannedTo;
    const prevRepliesTo = cached.repliesTo ?? cached.scannedTo;
    if (cached.scanState==="complete" && live.nextCursor && live.scannedFrom
      && prevPostsTo && live.scannedFrom >= prevPostsTo) {
      scanState = "partial"; cursor = gapCursor(live.nextCursor, prevPostsTo);
    }
    if (repliesTop && !repliesTop.complete && repliesTop.nextCursor
      && repliesTop.scannedFrom && prevRepliesTo
      && repliesTop.scannedFrom >= prevRepliesTo) {
      repliesState = "partial"; repliesCursor = gapCursor(repliesTop.nextCursor, prevRepliesTo);
    }
    if (live.gapProved && scanState==="complete" && prevPostsTo) {
      scanState = "partial"; cursor = gapCursor("", prevPostsTo, live.gapProvedTop ?? undefined);
    }
    if (live.gapProvedReplies && repliesState==="complete" && prevRepliesTo) {
      repliesState = "partial"; repliesCursor = gapCursor("", prevRepliesTo, live.gapProvedRepliesTop ?? undefined);
    }
    const oldIds=new Set(old.map(x=>statusId(x.url)));
    const newlyFound=live.posts.filter(x=>!oldIds.has(statusId(x.url)));
    const liveCovered=(prev:string|null)=>!!live.complete
      || (!!live.scannedFrom && !!prev && live.scannedFrom<prev);
    if (scanState==="complete" && prevPostsTo && !liveCovered(prevPostsTo)) {
      const top=newlyFound.filter(x=>x.kind!=="reply" && x.date>=prevPostsTo)
        .map(x=>x.date).sort().at(-1);
      if(top){ scanState="partial"; cursor=gapCursor("",prevPostsTo,top); }
    }
    if (repliesState==="complete" && prevRepliesTo) {
      const top=newlyFound.filter(x=>x.kind==="reply" && x.date>=prevRepliesTo)
        .map(x=>x.date).sort().at(-1);
      if(top){ repliesState="partial"; repliesCursor=gapCursor("",prevRepliesTo,top); }
    }
    mergedScanned = Math.max(mergedScanned, mergedPosts.length);
  }
  const prevPostsToTop = cached?.postsTo ?? cached?.scannedTo ?? null;
  const adoptLiveTo = !(cached?.scanState==="complete" && !live.nextCursor && !live.complete
    && live.scannedFrom && prevPostsToTop && live.scannedFrom >= prevPostsToTop);
  if(!adoptLiveTo && prevPostsToTop){
    scanState = "partial"; cursor = gapCursor(live.nextCursor ?? "", prevPostsToTop, live.scannedTo ?? undefined);
  }
  const mergedTo = [cached?.scannedTo, adoptLiveTo?live.scannedTo:null,
    repliesTop?.scannedTo].filter(Boolean).sort().at(-1) ?? null;
  const mergedPostsTo = [cached?.postsTo, adoptLiveTo?(live.postsTo??live.scannedTo):null]
    .filter(Boolean).sort().at(-1) ?? null;
  const mergedRepliesTo = [cached?.repliesTo, repliesTop?.scannedTo,
    adoptReplies?live.repliesTo:null]
    .filter(Boolean).sort().at(-1) ?? null;
  const values = { usernameKey: key, username: handle, scanned: mergedScanned, scannedFrom: mergedFrom,
    scannedTo: mergedTo, found: mergedPosts.length, postsJson: JSON.stringify(mergedPosts), fetchedAt: new Date(),
    cursor, scanState, repliesCursor,
    repliesScanned: adoptReplies ? (live.repliesScanned??0) : (cached?.repliesScanned ?? 0), repliesState,
    postsFrom: [cached?.postsFrom,live.postsFrom??live.scannedFrom].filter(Boolean).sort()[0] ?? null,
    repliesFrom: cached?.repliesFrom ?? (adoptReplies?live.repliesFrom??null:null),
    postsTo: mergedPostsTo, repliesTo: mergedRepliesTo,
    lastError: markerError(
      cached?.repliesState==="complete" && !repliesTop && !repliesTopSkipped
        ? `${cached?.lastError??""} ${REPLIES_ERROR}` : cached?.lastError,
      (cached?.scanState==="stopped" && scanState==="stopped")
        || (cached?.repliesState==="stopped" && repliesState==="stopped"),
      repliesState==="complete" && !repliesTop && !repliesTopSkipped),
    totalPosts: live.totalPosts ?? repliesTop?.totalPosts ?? cached?.totalPosts ?? null,
    lastTopRefreshAt: new Date() };
  if (cached) await db.update(schema.profileCache).set(values).where(eq(schema.profileCache.usernameKey, key));
  else await db.insert(schema.profileCache).values(values);
  if(mergedPosts.length>0)
    await persistLeads(ctx,handle,[...(live.leadMentions??[]),...(repliesTop?.leadMentions??[])]);
  ctx.invalidateQueries();
  return { status: "ok", username: handle, scanned: mergedScanned, scannedFrom: mergedFrom, scannedTo: mergedTo,
    found: mergedPosts.length, posts: mergedPosts, fetchedAt: values.fetchedAt.toISOString(), message: values.lastError, provider: live.provider,
    scanState: effectiveState(scanState, repliesState),
    postsScanned: Math.max(0,mergedScanned-values.repliesScanned), repliesScanned: values.repliesScanned,
    postsFrom: values.postsFrom, repliesFrom: values.repliesFrom,
    postsTo: values.postsTo, repliesTo: values.repliesTo,
    repliesState: repliesState as ProfileResult["repliesState"],
    mainState: scanState as ProfileResult["mainState"],
    totalPosts: values.totalPosts,
    needsEnrich: !!live.listingFirst && !live.emptyHistory };
} catch (e) {
  if (cached && (cached.scanned>0
    || (cached.scanState==="complete" && cached.repliesState==="complete"))) {
    const rateLimited=/HTTP 429/.test(e instanceof Error?e.message:String(e));
    try{ await ctx.db<typeof schema>().update(schema.profileCache)
      .set({...(rateLimited?{}:{fetchedAt:new Date()}),
        lastError:markerError(cached.lastError,
          cached.scanState==="stopped" || cached.repliesState==="stopped",
          cached.repliesState==="complete",
          e instanceof Error?e.message:String(e))})
      .where(eq(schema.profileCache.usernameKey,key)); }catch{ /* cached result still honest */ }
    return cacheToResult(cached, "cached",
      `Live scan failed just now (${e instanceof Error?e.message:String(e)}), showing the last cached result.`);
  }
  try {
    const db = ctx.db<typeof schema>();
    const queueValues = { usernameKey:key, username:handle, scanned:0, scannedFrom:null, scannedTo:null,
      found:0, postsJson:"[]",
      fetchedAt:cached&&/HTTP 429/.test(e instanceof Error?e.message:String(e))
        &&!/FxTwitter statuses/.test(e instanceof Error?e.message:String(e))
        ?cached.fetchedAt:new Date(),
      cursor:null, scanState:"stopped",
      repliesCursor:null, repliesScanned:0, repliesState:"pending", postsFrom:null, repliesFrom:null,
      postsTo:null, repliesTo:null, totalPosts:cached?.totalPosts??null,
      lastError:e instanceof Error?e.message:String(e), lastTopRefreshAt:null };
    if (cached) await db.update(schema.profileCache).set(queueValues).where(eq(schema.profileCache.usernameKey,key));
    else await db.insert(schema.profileCache).values(queueValues);
    ctx.invalidateQueries();
  } catch { /* the error result below is still honest */ }
  return { status: "error", username: handle, scanned: 0, scannedFrom: null, scannedTo: null, found: 0, posts: [],
    fetchedAt: null, message: e instanceof Error ? e.message : "Live scan temporarily unavailable", provider: null, scanState: "stopped", postsScanned:0, repliesScanned:0, postsFrom:null, repliesFrom:null, postsTo:null, repliesTo:null, repliesState:"pending", mainState:"stopped", totalPosts:null,needsEnrich:false };
}
}

async function continueOne(ctx: Ctx, handle: string, limit=200, budgetMs=35000, priority:ScanPriority=1, finishBatch=false): Promise<ProfileResult> {
  return coalesce(`continue:${handle.toLowerCase()}:${limit}`, async ()=>{
    try{ return await withScanLock(handle.toLowerCase(),()=>continueOneInner(ctx,handle,limit,budgetMs,undefined,false,false,finishBatch),priority); }
    catch(e){
      if(!isQueueBusy(e)) throw e;
      const cached=await readCache(ctx,handle.toLowerCase()).catch(()=>null);
      if(cached) return cacheToResult(cached,"cached","Scan queue is busy just now; the stored position is kept and the background scan resumes it.");
      throw e;
    }
  });
}
async function continueOneInner(ctx: Ctx, handle: string, limit=200, budgetMs=35000,
  forceMode?: "posts"|"replies", restarted=false, chained=false, finishBatch=false): Promise<ProfileResult> {
const innerStarted=Date.now();
const key=handle.toLowerCase();
const cached=await readCache(ctx,key);
if(!cached) return {status:"error",username:handle,scanned:0,scannedFrom:null,scannedTo:null,found:0,posts:[],
  fetchedAt:null,message:"No scan to continue yet. Search first.",provider:null,scanState:"stopped",postsScanned:0,repliesScanned:0,postsFrom:null,repliesFrom:null,postsTo:null,repliesTo:null,repliesState:"pending",mainState:"stopped",totalPosts:null,needsEnrich:false};
const mainDone = cached.scanState==="complete";
const repliesDone = cached.repliesState==="complete";
if(mainDone && repliesDone) return cacheToResult(cached,"cached");
const postsScannedSoFar = Math.max(0, cached.scanned - cached.repliesScanned);
let mode: "posts"|"replies" = mainDone ? "replies"
  : repliesDone ? "posts"
  : cached.repliesScanned < postsScannedSoFar ? "replies" : "posts";
const waitingFeed = cached.lastError?.includes("has not served the newest posts")
  ? (cached.scanState==="stopped" ? "posts"
    : cached.repliesState==="stopped" ? "replies" : null) : null;
const modeState = mode==="posts" ? cached.scanState : cached.repliesState;
const repliesNever = cached.repliesScanned===0 && cached.repliesState!=="complete" && cached.scanned>0;
const repliesBarely = cached.repliesScanned<=40 && cached.repliesState!=="complete"
  && cached.scanned>0
  && (cached.repliesScanned<=postsScannedSoFar || postsScannedSoFar>40);
const repliesMidTier = cached.repliesScanned>40 && cached.repliesScanned<=80
  && cached.repliesState!=="complete" && cached.scanned>0;
const mainBehind = postsScannedSoFar+20<=cached.repliesScanned;
const repliesBehind = cached.repliesScanned+20<=postsScannedSoFar;
const recentTimeout = /timed out|timeout/i.test(cached.lastError??"")
  && Date.now()-cached.fetchedAt.getTime()<4*60*1000;
if(repliesNever && !mainDone) mode="replies";
else if(repliesBarely && !mainDone && !recentTimeout && waitingFeed!=="replies") mode="replies";
else if(repliesMidTier && !mainDone && mainBehind && waitingFeed!=="posts"
  && !(recentTimeout && mode==="posts")) mode="posts";
else if(modeState==="stopped"){
  const other = mode==="posts" ? "replies" : "posts";
  const otherState = other==="posts" ? cached.scanState : cached.repliesState;
  const stoppedBehind = mode==="posts" ? mainBehind : repliesBehind;
  if(otherState!=="complete" && otherState!=="stopped"
    && !(stoppedBehind && !recentTimeout)) mode=other;
}
if(waitingFeed===mode){
  const other = mode==="posts" ? "replies" : "posts";
  const otherState = other==="posts" ? cached.scanState : cached.repliesState;
  if(otherState!=="complete") mode=other;
}
if(forceMode && (forceMode==="posts" ? !mainDone : !repliesDone)) mode=forceMode;
try{
  const {path:cursorPath, gapDate, topDate}=parseGapCursor(mode==="replies" ? cached.repliesCursor : cached.cursor);
  const live=await nitterTimeline(handle, cursorPath, limit, mode, budgetMs, {historyBatch:true,finishBatch});
  let old:ScannedPost[]=[]; try{ old=parseStoredPosts(cached.postsJson); }catch{ old=[]; }
  const merged=dedupePosts([...live.posts, ...old]);
  const topGap = !!gapDate && !cursorPath;
  const restartMain = mode==="posts" && !cached.cursor;
  const restartReplies = mode==="replies" && !cached.repliesCursor && cached.repliesScanned>0;
  const postsScannedBefore=Math.max(0,cached.scanned-cached.repliesScanned);
  const topReached = !topGap || (!!live.scannedTo
    && (topDate ? live.scannedTo>=topDate : live.scannedTo>gapDate!));
  const addedScanned = !topReached ? 0
    : gapDate ? (live.scannedDates??[]).filter(d=>d>gapDate).length
    : live.scanned;
  const scanned = Math.max(merged.length, restartMain ? live.scanned+cached.repliesScanned
    : restartReplies ? postsScannedBefore+live.scanned
    : cached.scanned+addedScanned);
  const from=[cached.scannedFrom,live.scannedFrom].filter(Boolean).sort()[0]??null;
  const gapClosed = !!gapDate && topReached && !!live.scannedFrom && live.scannedFrom<gapDate;
  const feedComplete = (!!live.complete || gapClosed) && topReached;
  const waitingTop = topGap && !topReached;
  const nextCursor = feedComplete ? null
    : waitingTop ? gapCursor("",gapDate!,topDate??undefined)
    : gapDate && live.nextCursor ? gapCursor(live.nextCursor,gapDate)
    : (live.nextCursor??null);
  const feedState = feedComplete ? "complete" : waitingTop ? "stopped" : "partial";
  const scanState = mode==="posts" ? feedState : cached.scanState;
  const repliesState = mode==="replies" ? feedState : cached.repliesState;
  const db=ctx.db<typeof schema>();
  const to=[cached.scannedTo,live.scannedTo].filter(Boolean).sort().at(-1)??null;
  const values={usernameKey:key,username:handle,scanned,scannedFrom:from,scannedTo:to,
    found:merged.length,postsJson:JSON.stringify(merged),fetchedAt:new Date(),
    cursor: mode==="posts" ? nextCursor : cached.cursor, scanState,
    repliesCursor: mode==="replies" ? nextCursor : cached.repliesCursor,
    repliesScanned: restartReplies ? live.scanned
      : cached.repliesScanned + (mode==="replies" ? addedScanned : 0),
    repliesState,
    postsFrom: mode==="posts" ? (restartMain ? live.scannedFrom : [cached.postsFrom,live.scannedFrom].filter(Boolean).sort()[0]??null) : cached.postsFrom,
    repliesFrom: mode==="replies" ? (restartReplies ? live.scannedFrom : [cached.repliesFrom,live.scannedFrom].filter(Boolean).sort()[0]??null) : cached.repliesFrom,
    postsTo: mode==="posts" && (!cached.cursor || topGap)
      ? [cached.postsTo,live.scannedTo].filter(Boolean).sort().at(-1)??null : cached.postsTo,
    repliesTo: mode==="replies" && (!cached.repliesCursor || topGap)
      ? [cached.repliesTo,live.scannedTo].filter(Boolean).sort().at(-1)??null : cached.repliesTo,
    lastError: markerError(
      waitingTop?`${cached.lastError??""} ${WAITING_ERROR}`:cached.lastError,
      waitingTop || (!!waitingFeed && waitingFeed!==mode
        && (waitingFeed==="posts"?scanState:repliesState)==="stopped"),
      repliesState==="complete"),
    totalPosts: live.totalPosts ?? cached.totalPosts};
  await db.update(schema.profileCache).set(values).where(eq(schema.profileCache.usernameKey,key));
  if(merged.length>0) await persistLeads(ctx,handle,live.leadMentions);
  ctx.invalidateQueries();
  const otherState=mode==="posts" ? repliesState : scanState;
  const chainRemainingMs=budgetMs-(Date.now()-innerStarted);
  if(feedComplete && otherState!=="complete" && !chained
    && chainRemainingMs>=15000)
    return continueOneInner(ctx,handle,limit,chainRemainingMs,
      mode==="posts"?"replies":"posts",restarted,true,finishBatch);
  return {status:"ok",username:handle,scanned,scannedFrom:from,scannedTo:to,
    found:merged.length,posts:merged,fetchedAt:values.fetchedAt.toISOString(),
    message:values.lastError,
    provider:live.provider,scanState:effectiveState(scanState,repliesState),
    postsScanned:Math.max(0,scanned-values.repliesScanned),repliesScanned:values.repliesScanned,
    postsFrom:values.postsFrom,repliesFrom:values.repliesFrom,
    postsTo:values.postsTo,repliesTo:values.repliesTo,
    repliesState:repliesState as ProfileResult["repliesState"],
    mainState:scanState as ProfileResult["mainState"],totalPosts:values.totalPosts,needsEnrich:false};
}catch(e){
  const db=ctx.db<typeof schema>();
  const rawMessage=e instanceof Error?e.message:String(e);
  const hadCursor=mode==="replies" ? cached.repliesCursor : cached.cursor;
  const cursorDead=!!hadCursor && (/returned no posts/.test(rawMessage)
    || (/HTTP 4\d\d/.test(rawMessage) && !/HTTP (403|429)/.test(rawMessage)));
  const message=cursorDead
    ? "Resume position expired on the listing source; that feed restarts from the newest post."
    : !hadCursor && /HTTP 404/.test(rawMessage)
      ? `Account not found on the listing source (${rawMessage})`
      : rawMessage;
  const keptError=markerError(cached.lastError,
    !!waitingFeed && waitingFeed!==mode,
    mode!=="replies" && cached.repliesState==="complete", message);
  const rateLimited=/HTTP 429/.test(rawMessage);
  await db.update(schema.profileCache)
    .set(mode==="replies"
      ? {repliesState:cursorDead?"partial":rateLimited?cached.repliesState:"stopped",
         repliesCursor:cursorDead?null:cached.repliesCursor,
         ...(rateLimited?{}:{fetchedAt:new Date()}),lastError:keptError}
      : {scanState:cursorDead?"partial":rateLimited?cached.scanState:"stopped",
         cursor:cursorDead?null:cached.cursor,
         ...(rateLimited?{}:{fetchedAt:new Date()}),lastError:keptError})
    .where(eq(schema.profileCache.usernameKey,key));
  const remainingMs=budgetMs-(Date.now()-innerStarted);
  if(cursorDead && !restarted && remainingMs>=15000)
    return continueOneInner(ctx,handle,limit,remainingMs,mode,true,false,finishBatch);
  const otherFeedState=mode==="posts"
    ? cached.repliesState : cached.scanState;
  if(inSprint() && finishBatch && !chained && !rateLimited
    && /timed out|timeout|HTTP 502/i.test(rawMessage)
    && otherFeedState!=="complete"
    && waitingFeed!==(mode==="posts"?"replies":"posts")
    && remainingMs>=15000)
    return continueOneInner(ctx,handle,limit,remainingMs,
      mode==="posts"?"replies":"posts",restarted,true,finishBatch);
  const row=await readCache(ctx,key);
  return row?cacheToResult(row,"cached",
    `Scan stopped (${message}). Retry to resume from the stored position.`)
    :{status:"error",username:handle,scanned:0,scannedFrom:null,scannedTo:null,found:0,posts:[],
      fetchedAt:null,message:"Scan stopped",provider:null,scanState:"stopped",postsScanned:0,repliesScanned:0,postsFrom:null,repliesFrom:null,postsTo:null,repliesTo:null,repliesState:"pending",mainState:"stopped",totalPosts:null,needsEnrich:false};
}
}

async function enrichTopOne(ctx: Ctx, handle: string): Promise<ProfileResult> {
  return coalesce(`enrich:${handle.toLowerCase()}`, ()=>enrichTopQueued(ctx,handle));
}
async function enrichTopQueued(ctx: Ctx, handle: string): Promise<ProfileResult> {
  try{ return await withScanLock(handle.toLowerCase(), async ()=>{
    const key=handle.toLowerCase();
    const cached=await readCache(ctx,key);
    if(!cached || cached.scanned===0) return {status:"error",username:handle,scanned:0,scannedFrom:null,scannedTo:null,found:0,posts:[],
      fetchedAt:null,message:"No first look to enrich yet.",provider:null,scanState:"stopped",postsScanned:0,repliesScanned:0,postsFrom:null,repliesFrom:null,postsTo:null,repliesTo:null,repliesState:"pending",mainState:"stopped",totalPosts:null,needsEnrich:false};
    try{
      const live=await nitterTimeline(handle,null,20,"posts",30000)
        .catch(()=>null);
      const repliesLive=await nitterTimeline(handle,null,20,"replies",20000)
        .catch(()=>null);
      if(!live && !repliesLive) return cacheToResult(cached,"cached");
      let old:ScannedPost[]=[]; try{ old=parseStoredPosts(cached.postsJson); }catch{ old=[]; }
      const merged=dedupePosts([...(live?.posts??[]),
        ...(repliesLive?.posts??[]), ...old]);
      const db=ctx.db<typeof schema>();
      const prevTop=cached.postsTo??cached.scannedTo;
      const gapAbove=!!(live && cached.scanState==="complete" && !live.complete
        && live.scannedFrom && prevTop && live.scannedFrom>=prevTop);
      const prevRepliesTop=cached.repliesTo??cached.scannedTo;
      const repliesGapAbove=!!(repliesLive
        && cached.repliesState==="complete" && !repliesLive.complete
        && repliesLive.scannedFrom && prevRepliesTop
        && repliesLive.scannedFrom>=prevRepliesTop);
      const adoptReplies=!!repliesLive && cached.repliesScanned===0
        && !cached.repliesCursor && cached.repliesState!=="complete";
      const gapFlip=gapAbove;
      const values={found:merged.length,
        scanned:Math.max(cached.scanned
          +(adoptReplies?(repliesLive?.scanned??0):0),merged.length),
        postsJson:JSON.stringify(merged),fetchedAt:new Date(),
        ...(gapFlip&&prevTop&&live?{scanState:"partial",cursor:gapCursor(live.nextCursor??"",prevTop)}:{}),
        ...(adoptReplies&&repliesLive
          ?{repliesState:repliesLive.complete?"complete":"partial",
            repliesCursor:repliesLive.nextCursor??null,
            repliesScanned:repliesLive.scanned}
          :repliesGapAbove&&prevRepliesTop&&repliesLive
            ?{repliesState:"partial",
              repliesCursor:gapCursor(repliesLive.nextCursor??"",prevRepliesTop)}
            :{}),
        scannedFrom:[cached.scannedFrom,live?.scannedFrom,
          adoptReplies?repliesLive?.scannedFrom:null]
          .filter(Boolean).sort()[0]??null,
        scannedTo:[cached.scannedTo,live?.scannedTo,repliesLive?.scannedTo]
          .filter(Boolean).sort().at(-1)??null,
        postsFrom:[cached.postsFrom,live?.scannedFrom].filter(Boolean).sort()[0]??null,
        postsTo:[cached.postsTo,live?.scannedTo].filter(Boolean).sort().at(-1)??null,
        repliesFrom:adoptReplies
          ?[cached.repliesFrom,repliesLive?.scannedFrom].filter(Boolean).sort()[0]??null
          :cached.repliesFrom,
        repliesTo:[cached.repliesTo,repliesLive?.scannedTo]
          .filter(Boolean).sort().at(-1)??null,
        lastError:markerError(cached.lastError,
          (cached.scanState==="stopped" && !gapFlip)
            || (cached.repliesState==="stopped" && !adoptReplies
              && !repliesGapAbove),
          cached.repliesState==="complete" && !repliesLive),
        totalPosts:live?.totalPosts ?? repliesLive?.totalPosts
          ?? cached.totalPosts};
      await db.update(schema.profileCache).set(values).where(eq(schema.profileCache.usernameKey,key));
      if(merged.length>0)
        await persistLeads(ctx,handle,
          [...(live?.leadMentions??[]),
            ...(repliesLive?.leadMentions??[])]);
      ctx.invalidateQueries();
      const row=await readCache(ctx,key);
      return row?cacheToResult(row,"ok")
        :{status:"error",username:handle,scanned:0,scannedFrom:null,scannedTo:null,found:0,posts:[],
          fetchedAt:null,message:"Enrich failed",provider:null,scanState:"stopped",postsScanned:0,repliesScanned:0,postsFrom:null,repliesFrom:null,postsTo:null,repliesTo:null,repliesState:"pending",mainState:"stopped",totalPosts:null,needsEnrich:false};
    }catch{
      return cacheToResult(cached,"cached");
    }
  }); }catch(e){
    if(!isQueueBusy(e)) throw e;
    const cached=await readCache(ctx,handle.toLowerCase()).catch(()=>null);
    if(cached) return cacheToResult(cached,"cached");
    throw e;
  }
}

type SummaryEntry = { fetchedAtMs:number; found:number; scanned:number; includedKey:string; seedKey:string;
  count:number; views:number; likes:number; replies:number; reposts:number;
  from:string|null; to:string|null;
  countedPosts:{id:string;views:number;likes:number;replies:number;reposts:number;date:string}[];
  starterPosts:{id:string;views:number;likes:number;replies:number;reposts:number;counted:boolean}[] };
const summaryCache=new Map<string,SummaryEntry>();
const BOARD_LIMIT=2500;
let listProfilesFlight: {seedKey:string;flight:Promise<never>}|null=null;

const KNOWN_ACCOUNTS: string[] = [];

async function computeBoardProfiles(ctx: Ctx, args: { seedIds: string[] }) {

      const flightSeedKey=[...new Set(args.seedIds)].sort().join(",");
      if(listProfilesFlight?.seedKey===flightSeedKey)
        return listProfilesFlight.flight;
      const flight=(async()=>{
      for(let attempt=0;;attempt++){
      try{
      const db = ctx.db<typeof schema>();
      const rows = await db.select({
          usernameKey: schema.profileCache.usernameKey,
          username: schema.profileCache.username,
          scanned: schema.profileCache.scanned,
          scannedFrom: schema.profileCache.scannedFrom,
          scannedTo: schema.profileCache.scannedTo,
          found: schema.profileCache.found,
          fetchedAt: schema.profileCache.fetchedAt,
          lastTopRefreshAt: schema.profileCache.lastTopRefreshAt,
          scanState: schema.profileCache.scanState,
          repliesScanned: schema.profileCache.repliesScanned,
          postsFrom: schema.profileCache.postsFrom,
          repliesFrom: schema.profileCache.repliesFrom,
          postsTo: schema.profileCache.postsTo,
          repliesTo: schema.profileCache.repliesTo,
          repliesState: schema.profileCache.repliesState,
          lastError: schema.profileCache.lastError,
          totalPosts: schema.profileCache.totalPosts,
        }).from(schema.profileCache)
        .where(gt(schema.profileCache.found, 0))
        .orderBy(desc(schema.profileCache.found), desc(schema.profileCache.fetchedAt)).limit(BOARD_LIMIT);
      const decisionRows = await db.select({
          usernameKey: schema.postDecisions.usernameKey,
          url: schema.postDecisions.url,
          included: schema.postDecisions.included,
        }).from(schema.postDecisions)
        .orderBy(desc(schema.postDecisions.id)).limit(20000);
      const includedByKey=new Map<string,string[]>();
      const latestDecision=new Set<string>();
      for(const d of decisionRows){
        const decisionKey=`${d.usernameKey}:${statusId(d.url)}`;
        if(latestDecision.has(decisionKey)) continue;
        latestDecision.add(decisionKey);
        if(d.included!==1) continue;
        const arr=includedByKey.get(d.usernameKey)??[];
        arr.push(statusId(d.url)); includedByKey.set(d.usernameKey,arr);
      }
      const starters = new Set<string>();
      const seedIdSet = new Set(args.seedIds);
      const seedKey=[...seedIdSet].sort().join(",");
      const includedKeyOf=(key:string)=>(includedByKey.get(key)??[]).slice().sort().join(",");
      const stale=rows.filter(r=>{
        const hit=summaryCache.get(r.usernameKey);
        if(hit){ summaryCache.delete(r.usernameKey); summaryCache.set(r.usernameKey,hit); }
        return !hit || hit.fetchedAtMs!==r.fetchedAt.getTime() || hit.found!==r.found
          || hit.scanned!==r.scanned || hit.includedKey!==includedKeyOf(r.usernameKey)
          || (starters.has(r.usernameKey) && hit.seedKey!==seedKey);
      });
      if(stale.length>0){
        const jsonByKey=new Map<string,string>();
        for(let i=0;i<stale.length;i+=400){
          const postRows=await db.select({
              usernameKey: schema.profileCache.usernameKey,
              postsJson: schema.profileCache.postsJson,
            }).from(schema.profileCache)
            .where(inArray(schema.profileCache.usernameKey,
              stale.slice(i,i+400).map(r=>r.usernameKey)));
          for(const x of postRows) jsonByKey.set(x.usernameKey,x.postsJson);
        }
        let staleSeen=0;
        for(const r of stale){
          if(++staleSeen%40===0)
            await new Promise(res=>setTimeout(res,0));
          const storedJson=jsonByKey.get(r.usernameKey);
          if(storedJson===undefined) continue;
          const posts=parseStoredPosts(storedJson);
          const includedIds=new Set(includedByKey.get(r.usernameKey)??[]);
          const counted=posts.filter(x=>x.tier!=="likely" || includedIds.has(statusId(x.url)));
          const dates=counted.map(x=>x.date).sort();
          const sum=(k:"views"|"likes"|"replies"|"reposts")=>counted.reduce((a,x)=>a+x[k],0);
          while(summaryCache.size>=BOARD_LIMIT+500
            && !summaryCache.has(r.usernameKey)){
            const oldest=summaryCache.keys().next().value;
            if(!oldest) break;
            summaryCache.delete(oldest);
          }
          const countedIds=new Set(counted.map(x=>statusId(x.url)));
          summaryCache.set(r.usernameKey,{
            fetchedAtMs:r.fetchedAt.getTime(), found:r.found, scanned:r.scanned,
            includedKey:includedKeyOf(r.usernameKey), seedKey,
            count:counted.length, views:sum("views"), likes:sum("likes"),
            replies:sum("replies"), reposts:sum("reposts"),
            from:dates[0]??null, to:dates[dates.length-1]??null,
            countedPosts:counted.map(x=>({id:statusId(x.url),views:x.views,
              likes:x.likes,replies:x.replies,reposts:x.reposts,date:x.date})),
            starterPosts:starters.has(r.usernameKey)
              ? posts.filter(x=>seedIdSet.has(statusId(x.url))).map(x=>({
                  id:statusId(x.url), views:x.views, likes:x.likes,
                  replies:x.replies, reposts:x.reposts,
                  counted:countedIds.has(statusId(x.url)) }))
              : [],
          });
        }
      }
      const ownerOf=new Map<string,string>();
      const rankOf=(r:typeof rows[number])=>{
        const entry=summaryCache.get(r.usernameKey);
        return {key:r.usernameKey,
          dead:/Account not found|HTTP 404/.test(r.lastError??"")?1:0,
          count:entry?.count??0, fetchedAtMs:r.fetchedAt.getTime()};
      };
      const ranks=new Map(rows.map(r=>[r.usernameKey,rankOf(r)]));
      for(const r of rows){
        const entry=summaryCache.get(r.usernameKey);
        if(!entry) continue;
        for(const post of entry.countedPosts){
          const owner=ownerOf.get(post.id);
          if(!owner){ ownerOf.set(post.id,r.usernameKey); continue; }
          const a=ranks.get(owner), b=ranks.get(r.usernameKey);
          if(!a||!b) continue;
          if(b.dead<a.dead || (b.dead===a.dead
            && (b.count>a.count
              || (b.count===a.count && b.fetchedAtMs>a.fetchedAtMs))))
            ownerOf.set(post.id,r.usernameKey);
        }
      }
      return { profiles: rows.map((r) => {
        const entry=summaryCache.get(r.usernameKey);
        const mine=(entry?.countedPosts??[])
          .filter(post=>ownerOf.get(post.id)===r.usernameKey);
        const deduped=mine.length!==(entry?.count??0);
        const dates=mine.map(post=>post.date).sort();
        const total=(k:"views"|"likes"|"replies"|"reposts")=>
          deduped?mine.reduce((a,post)=>a+post[k],0):entry?.[k]??0;
        return {
          username: r.username, scanned: r.scanned,
          scannedFrom: r.scannedFrom, scannedTo: r.scannedTo,
          found: r.found, fetchedAt: r.fetchedAt.toISOString(), lastTopRefreshAt: r.lastTopRefreshAt?.toISOString() ?? null, provider: "cache",
          scanState: effectiveState(r.scanState, r.repliesState),
          postsScanned: Math.max(0, r.scanned - r.repliesScanned),
          repliesScanned: r.repliesScanned,
          postsFrom: r.postsFrom, repliesFrom: r.repliesFrom,
          postsTo: r.postsTo, repliesTo: r.repliesTo,
          repliesState: r.repliesState, mainState: r.scanState,
          message: r.lastError && (r.lastError.includes("has not served")
            || r.lastError.includes("replies check failed"))
            ? r.lastError.slice(0, 200) : null,
          totalPosts: r.totalPosts,
          count: deduped?mine.length:entry?.count??0,
          views: total("views"), likes: total("likes"),
          replies: total("replies"), reposts: total("reposts"),
          from: deduped?dates[0]??null:entry?.from??null,
          to: deduped?dates[dates.length-1]??null:entry?.to??null,
          postIds: (entry?.starterPosts??[]).map(x=>x.id),
          starterPosts: entry?.starterPosts??[],
        };
      }) };
      }catch(e){
        const msg=e instanceof Error?e.message:String(e);
        if(attempt>=2 || !/busy|locked|timeout/i.test(msg)) throw e;
        await new Promise(r=>setTimeout(r,attempt===0?300:900));
      }
      }
      })();
      listProfilesFlight={seedKey:flightSeedKey,
        flight:flight as Promise<never>};
      try{ return await flight; }
      finally{ if(listProfilesFlight?.flight===(flight as Promise<never>)) listProfilesFlight=null; }
}

let boardRefreshFlight: Promise<void> | null = null;
async function storeBoardSnapshot(ctx: Ctx, seedKey: string, profiles: unknown,
  startedAt = Date.now()) {
  try {
    const db = ctx.db<typeof schema>();
    const existing = await db.select({ computedAt: schema.boardSnapshot.computedAt })
      .from(schema.boardSnapshot)
      .where(eq(schema.boardSnapshot.id, 1)).limit(1);
    if (existing[0] && existing[0].computedAt > startedAt) return;
    const payload = JSON.stringify(profiles);
    await db.insert(schema.boardSnapshot)
      .values({ id: 1, seedKey, payload, computedAt: Date.now() })
      .onConflictDoUpdate({ target: schema.boardSnapshot.id,
        set: { seedKey, payload, computedAt: Date.now() } });
  } catch { /* snapshot is an accelerator, never a gate */ }
}
function refreshBoardSnapshot(ctx: Ctx, seedIds: string[]) {
  if (boardRefreshFlight) return;
  const flight = (async () => {
    try {
      await new Promise(r=>setTimeout(r,8000));
      const startedAt = Date.now();
      const fresh = await computeBoardProfiles(ctx, { seedIds });
      await storeBoardSnapshot(ctx, [...new Set(seedIds)].sort().join(","),
        fresh.profiles.filter(p=>p.count>0), startedAt);
    } catch { /* next read retries */ }
  })();
  boardRefreshFlight = flight;
  void Promise.race([flight,
    new Promise<void>(resolve=>setTimeout(resolve,90000))])
    .finally(()=>{ if (boardRefreshFlight===flight)
      boardRefreshFlight = null; });
}

async function refreshStoredBoardSnapshot(ctx: Ctx) {
  try {
    const db = ctx.db<typeof schema>();
    const snap = await db.select().from(schema.boardSnapshot)
      .where(eq(schema.boardSnapshot.id, 1)).limit(1);
    const row = snap[0];
    if (row && !inSprint() && Date.now()-row.computedAt>60000)
      refreshBoardSnapshot(ctx, row.seedKey ? row.seedKey.split(",") : []);
  } catch { /* accelerator only */ }
}


async function patchBoardSnapshot(ctx: Ctx, advancedKeys: string[]) {
  try {
    const db = ctx.db<typeof schema>();
    const snap = await db.select().from(schema.boardSnapshot)
      .where(eq(schema.boardSnapshot.id, 1)).limit(1);
    const row = snap[0];
    if (!row) return;
    const profiles = JSON.parse(row.payload) as
      Awaited<ReturnType<typeof computeBoardProfiles>>["profiles"];
    const byKey = new Map(profiles.map(x=>[x.username.toLowerCase(), x]));
    const since = new Date(row.computedAt);
    const recentStamps = await db.select({
        usernameKey: schema.profileCache.usernameKey,
        fetchedAt: schema.profileCache.fetchedAt })
      .from(schema.profileCache)
      .where(and(gt(schema.profileCache.found, 0),
        gt(schema.profileCache.fetchedAt, since)))
      .orderBy(asc(schema.profileCache.fetchedAt)).limit(6000);
    const advancedStamps = advancedKeys.length
      ? await db.select({
          usernameKey: schema.profileCache.usernameKey,
          fetchedAt: schema.profileCache.fetchedAt })
        .from(schema.profileCache)
        .where(inArray(schema.profileCache.usernameKey,
          [...new Set(advancedKeys)]))
      : [];
    const isChanged = (r:{usernameKey:string;fetchedAt:Date})=>{
      const existing = byKey.get(r.usernameKey);
      if (!existing) return true;
      const existingMs = Date.parse(existing.fetchedAt);
      return !Number.isFinite(existingMs)
        || r.fetchedAt.getTime() > existingMs;
    };
    const changedKeys = [...new Set([
      ...advancedStamps.filter(isChanged).map(r=>r.usernameKey),
      ...recentStamps.filter(isChanged).map(r=>r.usernameKey),
    ])].slice(0, 400);
    if (!changedKeys.length) return;
    const rows = await db.select().from(schema.profileCache)
      .where(inArray(schema.profileCache.usernameKey, changedKeys));
    const decisionRows = await db.select({
        usernameKey: schema.postDecisions.usernameKey,
        url: schema.postDecisions.url,
        included: schema.postDecisions.included,
      }).from(schema.postDecisions)
      .orderBy(desc(schema.postDecisions.id)).limit(20000);
    const includedByKey = new Map<string,Set<string>>();
    const latestDecision = new Set<string>();
    for (const d of decisionRows) {
      const decisionKey = `${d.usernameKey}:${statusId(d.url)}`;
      if (latestDecision.has(decisionKey)) continue;
      latestDecision.add(decisionKey);
      if (d.included !== 1) continue;
      const set = includedByKey.get(d.usernameKey) ?? new Set<string>();
      set.add(statusId(d.url)); includedByKey.set(d.usernameKey, set);
    }
    for (const r of rows) {
      let posts: ScannedPost[] = [];
      try { posts = parseStoredPosts(r.postsJson); } catch { posts = []; }
      const includedIds = includedByKey.get(r.usernameKey) ?? new Set<string>();
      const counted = posts.filter(x=>x.tier!=="likely"
        || includedIds.has(statusId(x.url)));
      const existing = byKey.get(r.usernameKey);
      if (!counted.length) { byKey.delete(r.usernameKey); continue; }
      const dates = counted.map(x=>x.date).sort();
      const sum = (k:"views"|"likes"|"replies"|"reposts") =>
        counted.reduce((a,x)=>a+x[k],0);
      byKey.set(r.usernameKey, {
        username: r.username, scanned: r.scanned,
        scannedFrom: r.scannedFrom, scannedTo: r.scannedTo,
        found: r.found, fetchedAt: r.fetchedAt.toISOString(),
        lastTopRefreshAt: r.lastTopRefreshAt?.toISOString() ?? null,
        provider: "cache",
        scanState: effectiveState(r.scanState, r.repliesState),
        postsScanned: Math.max(0, r.scanned - r.repliesScanned),
        repliesScanned: r.repliesScanned,
        postsFrom: r.postsFrom, repliesFrom: r.repliesFrom,
        postsTo: r.postsTo, repliesTo: r.repliesTo,
        repliesState: r.repliesState, mainState: r.scanState,
        message: r.lastError && (r.lastError.includes("has not served")
          || r.lastError.includes("replies check failed"))
          ? r.lastError.slice(0, 200) : null,
        totalPosts: r.totalPosts,
        count: counted.length, views: sum("views"), likes: sum("likes"),
        replies: sum("replies"), reposts: sum("reposts"),
        from: dates[0] ?? null, to: dates[dates.length-1] ?? null,
        postIds: existing?.postIds ?? [],
        starterPosts: existing?.starterPosts ?? [],
      });
    }
    await db.update(schema.boardSnapshot)
      .set({ payload: JSON.stringify([...byKey.values()]) })
      .where(eq(schema.boardSnapshot.id, 1));
  } catch { /* snapshot is an accelerator, never a gate */ }
}

function parsePostLink(input: string): { handle: string; id: string } | null {
  const m = input.trim().match(
    /(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status(?:es)?\/(\d+)/i);
  if (!m || !m[1] || !m[2]) return null;
  return { handle: m[1], id: m[2] };
}

async function fetchPostByLink(handle: string, id: string): Promise<ScannedPost | null> {
  let tweet = await enrich(handle, id, 20000, true);
  if (!tweet) {
    await new Promise(res=>setTimeout(res,1500));
    tweet = await enrich(handle, id, 20000, true);
  }
  if (!tweet) return null;
  const author = (tweet.author ?? {}) as Record<string, unknown>;
  const authorName = str(author.screen_name) || str(author.username) || handle;
  const mapped = mapStatus(tweet, authorName);
  if (!mapped) return null;
  return { ...mapped.post, username: authorName,
    url: `https://x.com/${authorName}/status/${id}` };
}

const addedPost = z.object({
  username: z.string(), url: z.string(), date: z.string(), title: z.string(),
  views: z.number(), likes: z.number(), replies: z.number(), reposts: z.number(),
});

export const Actions = {
  advanceScans: defineAction({
    description: "Advances the lifetime scan for queued accounts seven at a time in parallel, round after round until its time budget is used, new and incomplete accounts first and stalest first, alternating main posts and replies, starting first scans for stored accounts that have none yet, with newest-posts refreshes that never starve missing history; runs every two minutes on a schedule so scanning continues while the page is closed.",
    request: z.object({}),
    response: z.object({ advanced: z.array(z.object({
      username: z.string(), scanned: z.number(), found: z.number(),
      scanState: z.string(), repliesScanned: z.number(),
    })) }),
    async handler(ctx) {
      await hydrateListingState(ctx);
      return coalesce("advanceScans", async ()=>{
      const db = ctx.db<typeof schema>();
      const sprint = inSprint();
      const starters = [...KNOWN_ACCOUNTS];
      const noProgress = new Set<string>();
      let shallowBacklog = 0;
      let shallowSlope = 0;
      let depthBacklog = 0;
      let aliveZeroQueue = 0;
      let newJobs = 0;
      let routineJobs = 0;
      let floorJobs = 0;
      let topJobs = 0;
      let topCompleteJobs = 0;
      let foundZeroJobs = 0;
      let likelyJobs = 0;
      let countedKeys: Set<string> | null = null;
      let countedDisplay: Map<string,boolean> | null = null;
      let countedStaleDays: Map<string,number> | null = null;
      const topIntervalFor=(name:string,row:{scanState:string;repliesState:string})=>{
        let hash=0; const key=name.toLowerCase();
        for(const ch of key) hash=(hash*31+ch.charCodeAt(0))>>>0;
        if(effectiveState(row.scanState,row.repliesState)==="complete"){
          if(!sprint) return 2*60*60*1000;
          if(countedDisplay?.get(key)!==false)
            return (countedStaleDays?.get(key)??0)>=6
              ? 2*60*60*1000 : 24*60*60*1000;
          const days=countedStaleDays?.get(key);
          if(days==null) return 2*60*60*1000;
          return (days<=14?2:days<=30?4:days<=90?8:24)
            *60*60*1000;
        }
        return (sprint ? 12*60*60*1000 : 6*60*60*1000) + (hash%120)*60*1000;
      };
      const topOverdueMs=(name:string,row:{scanState:string;repliesState:string;lastTopRefreshAt:Date|null}|undefined)=>
        !row ? -Number.MAX_SAFE_INTEGER
          : row.lastTopRefreshAt
            ? Date.now()-row.lastTopRefreshAt.getTime()-topIntervalFor(name,row)
            : Number.MAX_SAFE_INTEGER;
      const fxTriedRecently=(row:{lastError:string|null;fetchedAt:Date}|undefined)=>
        row&&/FxTwitter statuses/.test(row.lastError??"")
          &&Date.now()-row.fetchedAt.getTime()<30*60*1000?1:0;
      type QueueRow={scanned:number;found:number;scanState:string;repliesState:string;repliesScanned:number;totalPosts?:number|null};
      const mainScannedOf=(r:QueueRow)=>Math.max(0,r.scanned-r.repliesScanned);
      const isDepthRow=(r:QueueRow|undefined)=>!!r&&r.scanned>0&&r.found>0
        &&((r.repliesScanned<=80&&r.repliesState!=="complete")
          ||(mainScannedOf(r)<=80&&r.scanState!=="complete"));
      const isRoutineRow=(r:QueueRow|undefined)=>!!r&&r.scanned>0&&r.found>0&&!isDepthRow(r);
      const selectPending = async (exclude: Set<string> = new Set()) => {
        if(countedKeys===null){
          countedKeys = new Set<string>();
          countedDisplay = new Map<string,boolean>();
          countedStaleDays = new Map<string,number>();
          try{
            const snap = await db.select().from(schema.boardSnapshot)
              .where(eq(schema.boardSnapshot.id, 1)).limit(1);
            const payload = snap[0]
              ? JSON.parse(snap[0].payload) as unknown : null;
            if(Array.isArray(payload))
              for(const p of payload){
                const row = p as {username?:unknown;count?:unknown;
                  scanState?:unknown;scanned?:unknown;
                  scannedTo?:unknown;postsTo?:unknown;
                  repliesTo?:unknown;fetchedAt?:unknown};
                if(typeof row.username==="string"
                  && typeof row.count==="number" && row.count>0){
                  const key=row.username.toLowerCase();
                  countedKeys.add(key);
                  const stale=(iso:unknown)=>{
                    if(typeof iso!=="string") return true;
                    const today=new Date().toISOString().slice(0,10);
                    return Math.round((Date.parse(`${today}T00:00:00Z`)
                      -Date.parse(`${iso.slice(0,10)}T00:00:00Z`))/86400000)>7;
                  };
                  const displayComplete=row.scanState==="complete"
                    && (row.scanned===0 && !row.scannedTo
                      ? typeof row.fetchedAt==="string"
                        && Date.now()-Date.parse(row.fetchedAt)<=7*24*60*60*1000
                      : !!row.scannedTo && !stale(row.scannedTo)
                        && !stale(row.postsTo ?? row.scannedTo)
                        && !stale(row.repliesTo ?? row.scannedTo));
                  countedDisplay?.set(key,displayComplete);
                  const endAgeDays=(iso:unknown)=>{
                    if(typeof iso!=="string") return 3650;
                    const today=new Date().toISOString().slice(0,10);
                    const days=Math.round((Date.parse(`${today}T00:00:00Z`)
                      -Date.parse(`${iso.slice(0,10)}T00:00:00Z`))/86400000);
                    return Number.isFinite(days)?days:3650;
                  };
                  countedStaleDays?.set(key,Math.max(
                    endAgeDays(row.postsTo ?? row.scannedTo),
                    endAgeDays(row.repliesTo ?? row.scannedTo)));
                }
              }
          }catch{ /* no snapshot, no preference */ }
        }
        const topCutoff = new Date(Date.now() - 2*60*60*1000);
        const queueCols={
          usernameKey:schema.profileCache.usernameKey, username:schema.profileCache.username,
          scanned:schema.profileCache.scanned, found:schema.profileCache.found, scanState:schema.profileCache.scanState,
          repliesState:schema.profileCache.repliesState, repliesScanned:schema.profileCache.repliesScanned,
          repliesCursor:schema.profileCache.repliesCursor,
          fetchedAt:schema.profileCache.fetchedAt,
          lastTopRefreshAt:schema.profileCache.lastTopRefreshAt, lastError:schema.profileCache.lastError,
          totalPosts:schema.profileCache.totalPosts,
        };
        const rows = await db.select(queueCols).from(schema.profileCache)
          .where(or(ne(schema.profileCache.scanState,"complete"),
            ne(schema.profileCache.repliesState,"complete"),
            isNull(schema.profileCache.lastTopRefreshAt),
            lt(schema.profileCache.lastTopRefreshAt, topCutoff),
            isNotNull(schema.profileCache.lastError)))
          .orderBy(asc(schema.profileCache.fetchedAt)).limit(6000);
        const newRows = await db.select(queueCols).from(schema.profileCache)
          .where(eq(schema.profileCache.scanned,0))
          .orderBy(asc(schema.profileCache.fetchedAt)).limit(2000);
        const requests = await db.select({ username: schema.trackingRequests.username })
          .from(schema.trackingRequests)
          .orderBy(asc(schema.trackingRequests.id)).limit(6000);
        const knownKeys=[...starters, ...requests.map(r=>r.username)].map(n=>n.toLowerCase());
        const presentKeys=new Set([...rows, ...newRows].map(r=>r.usernameKey));
        const missingKnownKeys=[...new Set(knownKeys)]
          .filter(k=>!presentKeys.has(k));
        const knownRows = missingKnownKeys.length
          ? await db.select(queueCols).from(schema.profileCache)
              .where(inArray(schema.profileCache.usernameKey, missingKnownKeys)).limit(6000)
          : [];
        const byKey = new Map([...knownRows, ...rows, ...newRows].map(r=>[r.usernameKey,r]));
        const alive=(r:{lastError:string|null})=>!/Account not found|HTTP 404/.test(r.lastError??"");
        shallowBacklog = [...byKey.values()].filter(r=>r.scanned>0&&r.found>0&&alive(r)
          && r.repliesScanned<=40 && r.repliesState!=="complete").length;
        shallowSlope = Math.min(shallowBacklog,330);
        depthBacklog = [...byKey.values()].filter(r=>alive(r)&&isDepthRow(r)).length;
        aliveZeroQueue = [...byKey.values()].filter(r=>r.scanned===0&&alive(r)
          &&effectiveState(r.scanState,r.repliesState)!=="complete"
          &&!isPlatformHandle(r.username)
          &&!isGenericProjectHandle(r.username)
          &&!(r.username.length<4&&!isEcosystemHandle(r.username))
          &&!(/^[A-Za-z0-9_]{3,}(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.test(r.username)
            &&/[a-z0-9_](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.test(r.username))).length;
        const nameByKey=new Map<string,string>();
        for(const n of [...starters, ...rows.map(r=>r.username), ...newRows.map(r=>r.username), ...requests.map(r=>r.username)])
          if(!nameByKey.has(n.toLowerCase())) nameByKey.set(n.toLowerCase(),n);
        const names=[...nameByKey.values()];
        const junkZeroKeys=new Set<string>();
        {
          const allKeys=[...byKey.keys(),...requests.map(r=>r.username.toLowerCase()),
            ...starters.map(n=>n.toLowerCase())];
          const allKeySet=new Set(allKeys);
          const cutPrefixes=new Set<string>();
          for(const k of [...allKeySet,...PLATFORM_BRANDS])
            for(let d=1;d<=3;d++)
              if(k.length-d>=4) cutPrefixes.add(k.slice(0,k.length-d));
          for(const name of names){
            const key=name.toLowerCase();
            const row=byKey.get(key);
            if(row&&row.found>0) continue;
            if(isPlatformHandle(name)) { junkZeroKeys.add(key); continue; }
            if(isGenericProjectHandle(name))
              { junkZeroKeys.add(key); continue; }
            if(key.length<4&&!isEcosystemHandle(name)) { junkZeroKeys.add(key); continue; }
            if(/^[A-Za-z0-9_]{3,}(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.test(name)
              &&/[a-z0-9_](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.test(name))
              { junkZeroKeys.add(key); continue; }
            if(key.length>=4&&!isEcosystemHandle(name)
              &&cutPrefixes.has(key)) junkZeroKeys.add(key);
            if(!isEcosystemHandle(name)
              &&key.length>=7&&/[a-z]$/.test(key)
              &&allKeySet.has(key.slice(0,-1))) junkZeroKeys.add(key);
          }
        }
        const sorted = names
          .filter(name=>!noProgress.has(name.toLowerCase()) && !exclude.has(name.toLowerCase()))
          .map(name=>({name,row:byKey.get(name.toLowerCase())}))
          .filter(x=>!x.row || effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
            || !x.row.lastTopRefreshAt
            || Date.now() - x.row.lastTopRefreshAt.getTime() > 2*60*60*1000
            || !!x.row.lastError)
          .filter(x=>{
            if(!x.row?.lastError) return true;
            if(x.row.scanned>0&&/HTTP 429/.test(x.row.lastError)
              &&!/Account not found|HTTP 404/.test(x.row.lastError)) return true;
            if(/has not served the newest posts/.test(x.row.lastError)
              && (x.row.scanState==="partial" || x.row.scanState==="pending"
                || x.row.repliesState==="partial" || x.row.repliesState==="pending")) return true;
            const movable=(st:string)=>st==="partial"||st==="pending";
            if(x.row.scanned>0&&((x.row.scanState==="stopped"&&movable(x.row.repliesState))
              ||(x.row.repliesState==="stopped"&&movable(x.row.scanState)))) return true;
            if(x.row.scanned>0&&x.row.repliesScanned===0&&x.row.repliesState!=="complete"
              &&/timed out|timeout/i.test(x.row.lastError)
              &&Date.now()-Math.max(x.row.fetchedAt.getTime(),x.row.lastTopRefreshAt?.getTime()??0)>=2*60*1000) return true;
            const sprintNearFresh=sprint&&x.row.scanned>0
              &&!!countedKeys?.has(x.name.toLowerCase())
              &&x.row.totalPosts!=null
              &&x.row.totalPosts-x.row.scanned<=6000
              &&(countedStaleDays?.get(x.name.toLowerCase())??3650)<=7
              &&/timed out|timeout|HTTP 502/i.test(x.row.lastError);
            const backoffMs=/Account not found|HTTP 404/.test(x.row.lastError)?6*60*60*1000
              :/Resume position expired/.test(x.row.lastError)||sprintNearFresh?2*60*1000
              :x.row.scanned===0&&/timed out|timeout|temporarily unavailable/i.test(x.row.lastError)
                ?(junkZeroKeys.has(x.name.toLowerCase())?30:15)*60*1000
              :/timed out|timeout/i.test(x.row.lastError)?5*60*1000:10*60*1000;
            return Date.now()-Math.max(x.row.fetchedAt.getTime(),x.row.lastTopRefreshAt?.getTime()??0)>=backoffMs;
          })
          .map(x=>{
            const a=x;
            const aNew=!a.row||(a.row.scanned===0
              &&effectiveState(a.row.scanState,a.row.repliesState)!=="complete")?0:1;
            const aIncomplete=!a.row||effectiveState(a.row.scanState,a.row.repliesState)!=="complete"?0:1;
            const backlog=(x:typeof a)=>x.row&&(x.row.repliesState==="pending"
              ||(x.row.scanned>0&&x.row.repliesScanned===0)
              ||x.row.scanState==="stopped"||x.row.repliesState==="stopped")?0:1;
            const repliesNever=(x:typeof a)=>x.row&&x.row.scanned>0&&x.row.found>0&&x.row.repliesScanned===0
              &&!x.row.repliesCursor
              &&!/Account not found|HTTP 404/.test(x.row.lastError??"")?0:1;
            const repliesLow=(x:typeof a)=>x.row&&x.row.scanned>0&&x.row.found>0&&x.row.repliesScanned<=20
              &&x.row.repliesState!=="complete"?0:1;
            const repliesLow40=(x:typeof a)=>x.row&&x.row.scanned>0&&x.row.found>0&&x.row.repliesScanned<=40
              &&x.row.repliesState!=="complete"?0:1;
            const repliesMid80=(x:typeof a)=>isDepthRow(x.row)?0:1;
            const countedDepth=(x:typeof a)=>isDepthRow(x.row)
              && countedKeys!==null && countedKeys.size>0
              && countedKeys.has(x.name.toLowerCase()) ? 0 : 1;
            const platformZero=(x:typeof a)=>junkZeroKeys.has(x.name.toLowerCase()) ? 1 : 0;
            const tapeZero=(x:typeof a)=>(!x.row||(x.row.scanned===0
              &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
              && (isEcosystemHandle(x.name)
                || /tape|bem|deweb|ember|suncrown|coinop|nand/i.test(x.name))
              && !/Account not found|HTTP 404|timed out|timeout|temporarily unavailable/i.test(x.row?.lastError??"") ? 0 : 1;
            const resumeExpired=(x:typeof a)=>/Resume position expired/.test(x.row?.lastError??"") ? 0 : 1;
            const nearFinish=(x:typeof a)=>x.row&&x.row.found>0
              &&x.row.totalPosts!=null
              &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
              &&x.row.totalPosts-x.row.scanned<=260
              &&!/Account not found|HTTP 404/.test(x.row.lastError??"") ? 0 : 1;
            const notFoundZero=(x:typeof a)=>(!x.row||x.row.scanned===0)
              && /Account not found|HTTP 404/.test(x.row?.lastError??"") ? 1 : 0;
            return {x,keys:[platformZero(x),
              depthBacklog>80?notFoundZero(x):0,aNew,
              tapeZero(x),notFoundZero(x),aIncomplete,
              repliesNever(x),
              depthBacklog>80?0:repliesLow(x),
              depthBacklog>80?0:repliesLow40(x),
              repliesMid80(x),
              repliesMid80(x)===0?countedDepth(x):0,
              nearFinish(x),
              resumeExpired(x),
              depthBacklog>80&&repliesMid80(x)===0?0:backlog(x),
              x.row?.fetchedAt.getTime()??0]};
          })
          .sort((a,b)=>{
            for(let i=0;i<a.keys.length;i++){
              const d=(a.keys[i]??0)-(b.keys[i]??0);
              if(d) return d;
            }
            return 0;
          })
          .map(d=>d.x);
        const isBacklog=(x:typeof sorted[number])=>!!x.row&&(x.row.repliesState==="pending"
          ||(x.row.scanned>0&&x.row.repliesScanned===0)
          ||x.row.scanState==="stopped"||x.row.repliesState==="stopped");
        const picked:typeof sorted=[];
        const take=(x:typeof sorted[number]|undefined)=>{ if(x&&!picked.includes(x)) picked.push(x); };
        take(sorted.find(x=>(!x.row||(x.row.scanned===0
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&(depthBacklog<=80||(!junkZeroKeys.has(x.name.toLowerCase())
            &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))))
          ??sorted[0]);
        take(sorted.find(x=>x.row&&x.row.scanned>0&&x.row.found>0&&x.row.repliesScanned===0
          &&x.row.repliesState!=="complete"&&!x.row.repliesCursor
          &&!/Account not found|HTTP 404/.test(x.row.lastError??""))
          ??(depthBacklog>80
            ? sorted.find(x=>isDepthRow(x.row))
            : sorted.find(x=>x.row&&x.row.scanned>0&&x.row.found>0&&x.row.repliesScanned<=20
              &&x.row.repliesState!=="complete")
              ??sorted.find(x=>x.row&&x.row.scanned>0&&x.row.found>0&&x.row.repliesScanned<=40
                &&x.row.repliesState!=="complete")));
        take(sorted.find(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&/Resume position expired/.test(x.row.lastError??"")));
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&!/Account not found|HTTP 404/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[0]);
        take(sorted.find(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!isBacklog(x)));
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!!x.row.lastTopRefreshAt
          &&topOverdueMs(x.name,x.row)<=0
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[0]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[0]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[1]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[2]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[3]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[4]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[5]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[6]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[7]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[8]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[9]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[10]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[11]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[12]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[13]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[14]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[15]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[16]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[17]);
        take([...sorted].filter(x=>x.row&&x.row.scanned>0&&x.row.found>0
          &&isRoutineRow(x.row)
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260
          &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
          &&!/replies check failed/.test(x.row.lastError??""))
          .sort((a,b)=>(a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0))[18]);
        const recheckDue=(x:typeof sorted[number])=>{
          if(!x.row||x.row.scanned===0||x.row.found===0) return false;
          if(/Account not found|HTTP 404/.test(x.row.lastError??"")) return false;
          const complete=effectiveState(x.row.scanState,x.row.repliesState)==="complete";
          if(/replies check failed/.test(x.row.lastError??"")) return true;
          if(!x.row.lastTopRefreshAt) return true;
          return topOverdueMs(x.name,x.row)>0
            ||(complete&&!!x.row.lastError);
        };
        const recheckCandidates=[...sorted].filter(recheckDue)
          .map(x=>({x,tried:fxTriedRecently(x.row),
            overdue:topOverdueMs(x.name,x.row)}))
          .sort((a,b)=>a.tried-b.tried || b.overdue-a.overdue)
          .map(d=>d.x);
        for(const x of recheckCandidates.slice(0,30)) take(x);
        for(const x of recheckCandidates.filter(x=>x.row
          &&effectiveState(x.row.scanState,x.row.repliesState)==="complete")
          .slice(0,2)) take(x);
        const genericProject=(name:string)=>
          isGenericFoundZeroHandle(name) ? 1 : 0;
        for(const x of [...sorted]
          .filter(x=>x.row&&x.row.scanned>0&&x.row.found===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
            &&!junkZeroKeys.has(x.name.toLowerCase())
            &&!/Account not found|HTTP 404/.test(x.row.lastError??""))
          .sort((a,b)=>{
            const near=(x:typeof a)=>x.row
              &&x.row.totalPosts!=null
              &&x.row.totalPosts-x.row.scanned<=260 ? 0 : 1;
            return near(a)-near(b)
            || Number(b.row?.repliesScanned===0
                &&b.row?.repliesState!=="complete"&&!b.row?.repliesCursor)
              -Number(a.row?.repliesScanned===0
                &&a.row?.repliesState!=="complete"&&!a.row?.repliesCursor)
            || genericProject(a.name)-genericProject(b.name)
            || (a.row?.fetchedAt.getTime()??0)-(b.row?.fetchedAt.getTime()??0);})
          .slice(0,31)) take(x);
        const benchCountedKeys=countedKeys;
        const likelyNear=(x:typeof sorted[number])=>x.row
          &&x.row.totalPosts!=null
          &&x.row.totalPosts-x.row.scanned<=260 ? 0 : 1;
        if(depthBacklog>80 && benchCountedKeys!==null
          && benchCountedKeys.size>0)
          for(const x of [...sorted].filter(x=>isDepthRow(x.row)
            && !benchCountedKeys.has(x.name.toLowerCase())
            && !/Account not found|HTTP 404/.test(x.row?.lastError??""))
            .sort((a,b)=>likelyNear(a)-likelyNear(b)
              || (a.row?.fetchedAt.getTime()??0)
              -(b.row?.fetchedAt.getTime()??0)).slice(0,31)) take(x);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[1]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[2]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[3]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[4]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[5]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[6]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[7]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[8]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[9]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[10]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[11]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[12]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[13]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[14]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[15]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[16]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[17]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[18]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[19]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[20]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[21]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[22]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[23]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[24]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[25]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[26]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[27]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[28]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[29]);
        take(sorted.filter(x=>(!x.row||(x.row.scanned===0
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
          &&!junkZeroKeys.has(x.name.toLowerCase())
          &&!/Account not found|HTTP 404/.test(x.row?.lastError??""))[30]);
        for(const x of [...sorted].filter(x=>x.row
            &&x.row.scanned>0&&x.row.found>0
            &&isRoutineRow(x.row)
            &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
            &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
            &&!/replies check failed/.test(x.row.lastError??"")
            &&((x.row.totalPosts!=null
                &&x.row.totalPosts-x.row.scanned<=260)
              ||(!!x.row.lastTopRefreshAt
                &&topOverdueMs(x.name,x.row)<=0)))
          .sort((a,b)=>{
            const near=(x:typeof a)=>x.row
              &&x.row.totalPosts!=null
              &&x.row.totalPosts-x.row.scanned<=260 ? 0 : 1;
            return near(a)-near(b)
              || (a.row?.fetchedAt.getTime()??0)
              -(b.row?.fetchedAt.getTime()??0);
          }).slice(0,29)) take(x);
        if(depthBacklog>80){
          for(const x of sorted){
            if(picked.length>=15) break;
            if(isDepthRow(x.row)) take(x);
          }
        }
        take(sorted.find(x=>isBacklog(x)));
        take(sorted.find(x=>!isBacklog(x)&&x.row&&x.row.scanned>0
          &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"));
        for(const x of sorted){ if(picked.length>=159) break; take(x); }
        const bench = picked.slice(0,159);
        if(!sprint) return bench;
        const counted = countedKeys;
        if(!counted || counted.size===0) return bench;
        const starterKeys = new Set(starters.map(n=>n.toLowerCase()));
        const eligible = sorted.filter(x=>x.row && x.row.found>0
          && (counted.has(x.name.toLowerCase())
            || starterKeys.has(x.name.toLowerCase()))
          && (countedDisplay?.get(x.name.toLowerCase())!==true
            || (countedStaleDays?.get(x.name.toLowerCase())??0)>=6));
        const staleTop = eligible.filter(x=>x.row
          && effectiveState(x.row.scanState,x.row.repliesState)==="complete"
          && !(/timed out|timeout|HTTP 502|temporarily unavailable/i
              .test(x.row.lastError??"")
            && Date.now()-x.row.fetchedAt.getTime()<30*60*1000)
          && (!x.row.lastTopRefreshAt
            || topOverdueMs(x.name,x.row)>0
            || (/replies check failed/.test(x.row.lastError??"")
              && Date.now()-x.row.lastTopRefreshAt.getTime()
                >= 30*60*1000)))
          .sort((a,b)=>
            (countedStaleDays?.get(a.name.toLowerCase())??3650)
            -(countedStaleDays?.get(b.name.toLowerCase())??3650)
            || (a.row?.lastTopRefreshAt?.getTime()??0)
            -(b.row?.lastTopRefreshAt?.getTime()??0));
        const remaining=(x:typeof eligible[number])=>{
          if(!x.row || x.row.totalPosts==null)
            return Number.MAX_SAFE_INTEGER;
          const left=Math.max(0, x.row.totalPosts - x.row.scanned);
          const staleDays=countedStaleDays?.get(x.name.toLowerCase())??0;
          const justTimedOut=left<=6000 && staleDays<=7
            && /timed out|timeout|HTTP 502/i.test(x.row.lastError??"")
            && Date.now()-x.row.fetchedAt.getTime()<75*60*1000;
          const boundaryUrgency=left<=6000
            ? (staleDays===7 ? 700 : staleDays===6 ? 350 : 0) : 0;
          const stalePenalty=staleDays>14 ? 6100
            : staleDays>7 ? 1600 : 0;
          return left + stalePenalty
            + (justTimedOut ? 2400 : 0) - boundaryUrgency;
        };
        const incomplete = eligible.filter(x=>x.row
          && effectiveState(x.row.scanState,x.row.repliesState)!=="complete")
          .map((x,i)=>({x,i}))
          .sort((a,b)=>remaining(a.x)-remaining(b.x) || a.i-b.i)
          .map(e=>e.x);
        const sprintBench:typeof eligible=[];
        let si=0, ii=0;
        while(sprintBench.length<159
          && (si<staleTop.length || ii<incomplete.length)){
          const stale=staleTop[si];
          if(stale){ sprintBench.push(stale); si++; }
          for(let k=0;k<11 && ii<incomplete.length
            && sprintBench.length<159;k++){
            const next=incomplete[ii];
            if(next) sprintBench.push(next);
            ii++;
          }
        }
        return sprintBench;
      };
      const claimedKeys=new Set<string>();
      let benchCache:Awaited<ReturnType<typeof selectPending>>|null=null;
      let benchBuiltAt=0;
      let benchFlight:Promise<Awaited<ReturnType<typeof selectPending>>>|null=null;
      const getPending=async(maxAgeMs=20000)=>{
        const unclaimed=(x:{name:string})=>
          !claimedKeys.has(x.name.toLowerCase());
        if(benchCache && Date.now()-benchBuiltAt<maxAgeMs
          && (benchCache.some(x=>unclaimed(x)
              && !noProgress.has(x.name.toLowerCase()))
            || benchCache.length===0))
          return benchCache.filter(unclaimed);
        if(!benchFlight){
          benchFlight=(async()=>{
            await hydrateListingState(ctx);
            return selectPending(claimedKeys);
          })().then(p=>{
            benchCache=p; benchBuiltAt=Date.now(); return p;
          }).finally(()=>{ benchFlight=null; });
        }
        const pending=await benchFlight;
        return pending.filter(unclaimed);
      };
      const deadline = Date.now() + 90000;
      const floorRotation = Math.floor(Date.now()/120000)%4;
      let rateLimitedStreak=0;
      const latest = new Map<string,{username:string;scanned:number;found:number;scanState:string;repliesScanned:number}>();
      const inFlight = new Set<string>();
      let jobsStarted = 0;
      const topDueFor=(name:string,row:{scanned:number;found:number;scanState:string;repliesState:string;repliesScanned:number;lastTopRefreshAt:Date|null;lastError:string|null}|undefined,allowDepth=false)=>{
        if(!row) return false;
        const repliesBacklog=!allowDepth&&(depthBacklog>80?isDepthRow(row)
          :row.scanned>0&&row.found>0&&row.repliesScanned<=40&&row.repliesState!=="complete")
          &&!/replies check failed/.test(row.lastError??"");
        const repliesRetryDue=/replies check failed/.test(row.lastError??"")
          && (!sprint || !row.lastTopRefreshAt
            || Date.now()-row.lastTopRefreshAt.getTime()>=30*60*1000);
        return row.found>0 && !repliesBacklog && (!row.lastTopRefreshAt
          || topOverdueMs(name,row)>0
          || (effectiveState(row.scanState,row.repliesState)==="complete"
            && !!row.lastError
            && (!/replies check failed/.test(row.lastError)
              || repliesRetryDue))
          || repliesRetryDue);
      };
      let pauseJobs=0;
      let pauseFxStreak=0;
      const worker = async (workerIndex:number) => {
        let firstPick=true;
        for(;;){
          if(rateLimitedStreak>=8 && !listingPaused()) return;
          while(((listingPaused()&&inFlight.size>=2)
            ||(listingRecoveryPending()&&inFlight.size>=2)
            ||(listingCautious()&&inFlight.size>=2))
            && deadline-Date.now()>=10000){
            await new Promise(r=>setTimeout(r,1000));
            if(rateLimitedStreak>=8 && !listingPaused()) return;
          }
          if(jobsStarted>0 && deadline - Date.now() < 10000) return;
          const pending = await getPending(
            listingPaused()?10000:sprint?120000:20000);
          let pick = pending.find(x=>!inFlight.has(x.name.toLowerCase()));
          let pausePick=false;
          let topPick=false;
          if(listingPaused()){
            if(pauseJobs>=12 || pauseFxStreak>=4 || deadline-Date.now()<15000) return;
            if(fxCoolingDown()){
              if(Math.min(listingPausedUntil,fxPausedUntil)>deadline-15000) return;
              await new Promise(r=>setTimeout(r,5000));
              continue;
            }
            const pauseRechecks=pending.filter(x=>!inFlight.has(x.name.toLowerCase())
              &&x.row&&x.row.scanned>0&&x.row.found>0
              &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
              &&topDueFor(x.name,x.row,true))
              .sort((a,b)=>{
                if(sprint){
                  const aStale=a.row&&effectiveState(a.row.scanState,a.row.repliesState)==="complete"?0:1;
                  const bStale=b.row&&effectiveState(b.row.scanState,b.row.repliesState)==="complete"?0:1;
                  if(aStale!==bStale) return aStale-bStale;
                  if(aStale===0){
                    const byAge=(countedStaleDays?.get(a.name.toLowerCase())??3650)
                      -(countedStaleDays?.get(b.name.toLowerCase())??3650);
                    if(byAge) return byAge;
                  }
                }
                return fxTriedRecently(a.row)-fxTriedRecently(b.row)
                  ||topOverdueMs(b.name,b.row)-topOverdueMs(a.name,a.row);
              });
            const recheckPick=(topJobs>=1&&topCompleteJobs<2
              ? pauseRechecks.find(x=>x.row
                &&effectiveState(x.row.scanState,x.row.repliesState)==="complete")
              : undefined) ?? pauseRechecks[0];
            const newPick=pending.filter(x=>!inFlight.has(x.name.toLowerCase())
              &&(!x.row||(x.row.scanned===0
                &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete")))
              .sort((a,b)=>fxTriedRecently(a.row)-fxTriedRecently(b.row))[0];
            const firstLookTurn=pauseJobs%4===3&&!!newPick;
            pick=firstLookTurn?newPick:recheckPick??newPick;
            if(!pick){
              if(deadline-Date.now()<20000) return;
              await new Promise(r=>setTimeout(r,5000));
              continue;
            }
            pausePick=true;
            topPick=!firstLookTurn&&!!recheckPick;
          }
          if(pick && !pausePick && jobsStarted>0 && deadline - Date.now() < 45000
            && !(sprint && pick.row && pick.row.scanned>0)
            && (!pick.row || pick.row.scanned===0 || topDueFor(pick.name,pick.row))){
            const fits=pending.find(x=>!inFlight.has(x.name.toLowerCase())
              && x.row && x.row.scanned>0 && !topDueFor(x.name,x.row)
              && effectiveState(x.row.scanState,x.row.repliesState)!=="complete");
            if(fits) pick=fits;
          }
          const pickResume=!!pick
            &&/Resume position expired/.test(pick.row?.lastError??"");
          const slotClass=workerIndex===3&&firstPick
            ? floorRotation : -1;
          const secondLookPending=()=>newJobs===1
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const thirdLookPending=()=>newJobs===2
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const fourthLookPending=()=>newJobs===3
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const fifthLookPending=()=>newJobs===4
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const sixthLookPending=()=>newJobs===5
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const seventhLookPending=()=>newJobs===6
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const eighthLookPending=()=>newJobs===7
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const ninthLookPending=()=>newJobs===8
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const tenthLookPending=()=>newJobs===9
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const eleventhLookPending=()=>newJobs===10
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const twelfthLookPending=()=>newJobs===11
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const thirteenthLookPending=()=>newJobs===12
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const fourteenthLookPending=()=>newJobs===13
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const fifteenthLookPending=()=>newJobs===14
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const sixteenthLookPending=()=>newJobs===15
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const seventeenthLookPending=()=>newJobs===16
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const eighteenthLookPending=()=>newJobs===17
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const nineteenthLookPending=()=>newJobs===18
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const twentiethLookPending=()=>newJobs===19
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const twentyFirstLookPending=()=>newJobs===20
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const twentySecondLookPending=()=>newJobs===21
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const twentyThirdLookPending=()=>newJobs===22
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const twentyFourthLookPending=()=>newJobs===23
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const twentyFifthLookPending=()=>newJobs===24
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const twentySixthLookPending=()=>newJobs===25
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const twentySeventhLookPending=()=>newJobs===26
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const twentyEighthLookPending=()=>newJobs===27
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const twentyNinthLookPending=()=>newJobs===28
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const thirtiethLookPending=()=>newJobs===29
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          const thirtyFirstLookPending=()=>newJobs===30
            && aliveZeroQueue>200
            && deadline-Date.now()>=45000;
          let floorPick=false;
          if(pick && !sprint && !pausePick && (!pickResume||slotClass>=0) && depthBacklog>80
            && (slotClass===0 ? floorJobs===0 : slotClass>0 ? false
              : ((jobsStarted>=2 && floorJobs===0)
              || (jobsStarted>=4 && floorJobs<2 && shallowSlope<=100)
              || (jobsStarted>=6 && floorJobs<2 && shallowSlope<=110)
              || (jobsStarted>=8 && floorJobs<2 && shallowSlope<=130)
              || (jobsStarted>=8 && floorJobs<2 && shallowSlope<=150)
              || (jobsStarted>=9 && floorJobs<2 && shallowSlope<=190)
              || (jobsStarted>=10 && floorJobs<2 && shallowSlope<=210)
              || (jobsStarted>=11 && floorJobs<2 && shallowSlope<=230)
              || (jobsStarted>=12 && floorJobs<2 && shallowSlope<=250)
              || (jobsStarted>=13 && floorJobs<2 && shallowSlope<=290)
              || (jobsStarted>=14 && floorJobs<2 && shallowSlope<=330)
              || (jobsStarted>=7 && floorJobs<2 && shallowBacklog>330)
              || (jobsStarted>=6 && floorJobs<3 && shallowSlope<=60)
              || (jobsStarted>=8 && floorJobs<3 && shallowSlope<=100)
              || (jobsStarted>=10 && floorJobs<3 && shallowSlope<=170)
              || (jobsStarted>=11 && floorJobs<3 && shallowSlope<=190)
              || (jobsStarted>=12 && floorJobs<3 && shallowSlope<=250)
              || (jobsStarted>=13 && floorJobs<3 && shallowSlope<=290)
              || (jobsStarted>=14 && floorJobs<3 && shallowSlope<=330
                && !thirdLookPending() && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=17 && floorJobs===3
                && shallowBacklog>330 && likelyJobs>=4
                && foundZeroJobs>=4
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=21 && floorJobs===4
                && shallowBacklog>330 && likelyJobs>=5
                && foundZeroJobs>=5 && topJobs>=6
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=25 && floorJobs===5
                && shallowBacklog>330 && likelyJobs>=6
                && foundZeroJobs>=6 && topJobs>=7
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=29 && floorJobs===6
                && shallowBacklog>330 && likelyJobs>=7
                && foundZeroJobs>=7 && topJobs>=8
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=33 && floorJobs===7
                && shallowBacklog>330 && likelyJobs>=8
                && foundZeroJobs>=8 && topJobs>=9
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=37 && floorJobs===8
                && shallowBacklog>330 && likelyJobs>=9
                && foundZeroJobs>=9 && topJobs>=10
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=41 && floorJobs===9
                && shallowBacklog>330 && likelyJobs>=10
                && foundZeroJobs>=10 && topJobs>=11
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=45 && floorJobs===10
                && shallowBacklog>330 && likelyJobs>=11
                && foundZeroJobs>=11 && topJobs>=12
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=49 && floorJobs===11
                && shallowBacklog>330 && likelyJobs>=12
                && foundZeroJobs>=12 && topJobs>=13
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=53 && floorJobs===12
                && shallowBacklog>330 && likelyJobs>=13
                && foundZeroJobs>=13 && topJobs>=14
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=57 && floorJobs===13
                && shallowBacklog>330 && likelyJobs>=14
                && foundZeroJobs>=14 && topJobs>=15
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=61 && floorJobs===14
                && shallowBacklog>330 && likelyJobs>=15
                && foundZeroJobs>=15 && topJobs>=16
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=65 && floorJobs===15
                && shallowBacklog>330 && likelyJobs>=16
                && foundZeroJobs>=16 && topJobs>=17
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=68 && floorJobs===16
                && shallowBacklog>330 && likelyJobs>=17
                && foundZeroJobs>=16 && topJobs>=18
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=72 && floorJobs===17
                && shallowBacklog>330 && likelyJobs>=18
                && foundZeroJobs>=17 && topJobs>=19
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=76 && floorJobs===18
                && shallowBacklog>330 && likelyJobs>=19
                && foundZeroJobs>=18 && topJobs>=20
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=80 && floorJobs===19
                && shallowBacklog>330 && likelyJobs>=20
                && foundZeroJobs>=19 && topJobs>=21
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=84 && floorJobs===20
                && shallowBacklog>330 && likelyJobs>=21
                && foundZeroJobs>=20 && topJobs>=22
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=88 && floorJobs===21
                && shallowBacklog>330 && likelyJobs>=22
                && foundZeroJobs>=21 && topJobs>=23
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=92 && floorJobs===22
                && shallowBacklog>330 && likelyJobs>=23
                && foundZeroJobs>=22 && topJobs>=24
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=97 && floorJobs===23
                && shallowBacklog>330 && likelyJobs>=24
                && foundZeroJobs>=23 && topJobs>=24
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=103 && floorJobs===24
                && shallowBacklog>330 && likelyJobs>=24
                && foundZeroJobs>=24 && topJobs>=25
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=111 && floorJobs===25
                && shallowBacklog>330 && likelyJobs>=25
                && foundZeroJobs>=25 && topJobs>=26
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=119 && floorJobs===26
                && shallowBacklog>330 && likelyJobs>=26
                && foundZeroJobs>=26 && topJobs>=27
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=127 && floorJobs===27
                && shallowBacklog>330 && likelyJobs>=27
                && foundZeroJobs>=27 && topJobs>=28
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=135 && floorJobs===28
                && shallowBacklog>330 && likelyJobs>=28
                && foundZeroJobs>=28 && topJobs>=29
                 && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=143 && floorJobs===29
                && shallowBacklog>330 && likelyJobs>=29
                && foundZeroJobs>=29 && topJobs>=30
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=151 && floorJobs===30
                && shallowBacklog>330 && likelyJobs>=30
                && foundZeroJobs>=30 && topJobs>=31
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())))){
            const routinePick=pending.filter(x=>!inFlight.has(x.name.toLowerCase())
              &&x.row&&x.row.scanned>0&&x.row.found>0
              &&isRoutineRow(x.row)
              &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
              &&(!topDueFor(x.name,x.row)
                ||(x.row.totalPosts!=null
                  &&x.row.totalPosts-x.row.scanned<=260
                  &&!/replies check failed/.test(x.row.lastError??""))))
              .sort((a,b)=>{
                const near=(x:typeof a)=>x.row
                  &&x.row.totalPosts!=null
                  &&x.row.totalPosts-x.row.scanned<=260 ? 0 : 1;
                return near(a)-near(b)
                  || (a.row?.fetchedAt.getTime()??0)
                  -(b.row?.fetchedAt.getTime()??0);
              })[0];
            if(routinePick){ pick=routinePick; floorPick=true; }
          }
          if(pick && !sprint && !pausePick && !floorPick && (!pickResume||slotClass>=0) && depthBacklog>80
            && (slotClass===1 ? topJobs===0 : slotClass>=0 ? false
              : ((jobsStarted>=2 && topJobs===0 && shallowSlope<=110)
              || (jobsStarted>=4 && topJobs===0 && shallowSlope<=130)
              || (jobsStarted>=3 && topJobs===0 && shallowSlope<=150)
              || (jobsStarted>=3 && topJobs===0 && shallowSlope<=170)
              || (jobsStarted>=4 && topJobs===0 && shallowSlope<=190)
              || (jobsStarted>=5 && topJobs===0 && shallowSlope<=210)
              || (jobsStarted>=6 && topJobs===0 && shallowSlope<=230)
              || (jobsStarted>=7 && topJobs===0 && shallowSlope<=250)
              || (jobsStarted>=8 && topJobs===0 && shallowSlope<=290)
              || (jobsStarted>=9 && topJobs===0 && shallowSlope<=330)
              || (jobsStarted>=2 && topJobs===0 && shallowBacklog>330)
              || (jobsStarted>=6 && topJobs<2 && shallowSlope<=100)
              || (jobsStarted>=6 && topJobs<2 && shallowSlope<=150)
              || (jobsStarted>=7 && topJobs<2 && shallowSlope<=170)
              || (jobsStarted>=8 && topJobs<2 && shallowSlope<=190)
              || (jobsStarted>=9 && topJobs<2 && shallowSlope<=210)
              || (jobsStarted>=10 && topJobs<2 && shallowSlope<=230)
              || (jobsStarted>=11 && topJobs<2 && shallowSlope<=250)
              || (jobsStarted>=12 && topJobs<2 && shallowSlope<=290)
              || (jobsStarted>=13 && topJobs<2 && shallowSlope<=330)
              || (jobsStarted>=4 && topJobs<2 && shallowBacklog>330)
              || (jobsStarted>=9 && topJobs<3 && shallowSlope<=190
                && foundZeroJobs>=2)
              || (jobsStarted>=10 && topJobs<3 && shallowSlope<=190)
              || (jobsStarted>=10 && topJobs<3 && shallowSlope<=210)
              || (jobsStarted>=12 && topJobs<3 && shallowSlope<=250)
              || (jobsStarted>=13 && topJobs<3 && shallowSlope<=290)
              || (jobsStarted>=14 && topJobs<3 && shallowSlope<=330)
              || (jobsStarted>=11 && topJobs<3 && shallowBacklog>330
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=12 && topJobs<4 && shallowBacklog>330
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=14 && topJobs<5 && shallowBacklog>330
                && foundZeroJobs>=3 && likelyJobs>=3
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=18 && topJobs===5 && shallowBacklog>330
                && foundZeroJobs>=4 && likelyJobs>=4
                && floorJobs>=4
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=22 && topJobs===6 && shallowBacklog>330
                && foundZeroJobs>=5 && likelyJobs>=5
                && floorJobs>=5
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=26 && topJobs===7 && shallowBacklog>330
                && foundZeroJobs>=6 && likelyJobs>=6
                && floorJobs>=6
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=30 && topJobs===8 && shallowBacklog>330
                && foundZeroJobs>=7 && likelyJobs>=7
                && floorJobs>=7
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=34 && topJobs===9 && shallowBacklog>330
                && foundZeroJobs>=8 && likelyJobs>=8
                && floorJobs>=8
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=38 && topJobs===10 && shallowBacklog>330
                && foundZeroJobs>=9 && likelyJobs>=9
                && floorJobs>=9
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=42 && topJobs===11 && shallowBacklog>330
                && foundZeroJobs>=10 && likelyJobs>=10
                && floorJobs>=10
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=46 && topJobs===12 && shallowBacklog>330
                && foundZeroJobs>=11 && likelyJobs>=11
                && floorJobs>=11
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=50 && topJobs===13 && shallowBacklog>330
                && foundZeroJobs>=12 && likelyJobs>=12
                && floorJobs>=12
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=54 && topJobs===14 && shallowBacklog>330
                && foundZeroJobs>=13 && likelyJobs>=13
                && floorJobs>=13
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=58 && topJobs===15 && shallowBacklog>330
                && foundZeroJobs>=14 && likelyJobs>=14
                && floorJobs>=14
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=62 && topJobs===16 && shallowBacklog>330
                && foundZeroJobs>=15 && likelyJobs>=15
                && floorJobs>=15
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=66 && topJobs===17 && shallowBacklog>330
                && foundZeroJobs>=16 && likelyJobs>=16
                && floorJobs>=16
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=69 && topJobs===18 && shallowBacklog>330
                && foundZeroJobs>=16 && likelyJobs>=17
                && floorJobs>=17
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=73 && topJobs===19 && shallowBacklog>330
                && foundZeroJobs>=17 && likelyJobs>=18
                && floorJobs>=18
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=77 && topJobs===20 && shallowBacklog>330
                && foundZeroJobs>=18 && likelyJobs>=19
                && floorJobs>=19
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=81 && topJobs===21 && shallowBacklog>330
                && foundZeroJobs>=19 && likelyJobs>=20
                && floorJobs>=20
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=85 && topJobs===22 && shallowBacklog>330
                && foundZeroJobs>=20 && likelyJobs>=21
                && floorJobs>=21
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=89 && topJobs===23 && shallowBacklog>330
                && foundZeroJobs>=21 && likelyJobs>=22
                && floorJobs>=22
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=101 && topJobs===24 && shallowBacklog>330
                && foundZeroJobs>=24 && likelyJobs>=24
                && floorJobs>=24
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=109 && topJobs===25 && shallowBacklog>330
                && foundZeroJobs>=25 && likelyJobs>=25
                && floorJobs>=25
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=117 && topJobs===26 && shallowBacklog>330
                && foundZeroJobs>=26 && likelyJobs>=26
                && floorJobs>=26
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=125 && topJobs===27 && shallowBacklog>330
                && foundZeroJobs>=27 && likelyJobs>=27
                && floorJobs>=27
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=133 && topJobs===28 && shallowBacklog>330
                && foundZeroJobs>=28 && likelyJobs>=28
                && floorJobs>=28
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=141 && topJobs===29 && shallowBacklog>330
                && foundZeroJobs>=29 && likelyJobs>=29
                && floorJobs>=29
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (jobsStarted>=149 && topJobs===30 && shallowBacklog>330
                && foundZeroJobs>=30 && likelyJobs>=30
                && floorJobs>=30
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())))
            && deadline - Date.now() >= (slotClass===1
              ||(topJobs>=1&&topCompleteJobs<2)
              ||(topJobs>=2&&shallowBacklog>330)
              ? 30000 : 45000)){
            const recheckCandidates=pending.filter(x=>!inFlight.has(x.name.toLowerCase())
              &&x.row&&x.row.scanned>0&&x.row.found>0
              &&!/Account not found|HTTP 404/.test(x.row.lastError??"")
              &&topDueFor(x.name,x.row,true))
              .sort((a,b)=>fxTriedRecently(a.row)-fxTriedRecently(b.row)
              ||topOverdueMs(b.name,b.row)-topOverdueMs(a.name,a.row));
            const recheckPick=(slotClass===1
              ||(topJobs>=1&&topCompleteJobs<2)
              ? recheckCandidates.find(x=>x.row
                &&effectiveState(x.row.scanState,x.row.repliesState)==="complete")
              : undefined) ?? recheckCandidates[0];
            if(recheckPick){ pick=recheckPick; topPick=true; }
          }
          let foundZeroPick=false;
          if(pick && !sprint && !pausePick && !floorPick && !topPick && (!pickResume||slotClass>=0) && depthBacklog>80
            && (slotClass===2 ? foundZeroJobs===0 : slotClass>=0 ? false
              : ((foundZeroJobs===0
              && ((jobsStarted>=5 && shallowSlope<=90)
                || (jobsStarted>=6 && shallowSlope<=170)
                || (jobsStarted>=6 && shallowSlope<=190)
                || (jobsStarted>=7 && shallowSlope<=210)
                || (jobsStarted>=8 && shallowSlope<=230)
                || (jobsStarted>=9 && shallowSlope<=250)
                || (jobsStarted>=10 && shallowSlope<=290)
                || (jobsStarted>=11 && shallowSlope<=330)
                || (jobsStarted>=4 && shallowBacklog>330)))
              || (foundZeroJobs<2
              && ((jobsStarted>=8 && shallowSlope<=90)
                || (jobsStarted>=8 && shallowSlope<=150)
                || (jobsStarted>=8 && shallowSlope<=170)
                || (jobsStarted>=9 && shallowSlope<=190)
                || (jobsStarted>=10 && shallowSlope<=210)
                || (jobsStarted>=12 && shallowSlope<=250)
                || (jobsStarted>=13 && shallowSlope<=290)
                || (jobsStarted>=14 && shallowSlope<=330)
                || (jobsStarted>=9 && shallowBacklog>330
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending()))
              || (foundZeroJobs===2 && jobsStarted>=12
                && shallowBacklog>330
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===3 && jobsStarted>=15
                && shallowBacklog>330 && likelyJobs>=3
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===4 && jobsStarted>=19
                && shallowBacklog>330 && likelyJobs>=4
                && floorJobs>=4 && topJobs>=6
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===5 && jobsStarted>=23
                && shallowBacklog>330 && likelyJobs>=5
                && floorJobs>=5 && topJobs>=7
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===6 && jobsStarted>=27
                && shallowBacklog>330 && likelyJobs>=6
                && floorJobs>=6 && topJobs>=8
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===7 && jobsStarted>=31
                && shallowBacklog>330 && likelyJobs>=7
                && floorJobs>=7 && topJobs>=9
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===8 && jobsStarted>=35
                && shallowBacklog>330 && likelyJobs>=8
                && floorJobs>=8 && topJobs>=10
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===9 && jobsStarted>=39
                && shallowBacklog>330 && likelyJobs>=9
                && floorJobs>=9 && topJobs>=11
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===10 && jobsStarted>=43
                && shallowBacklog>330 && likelyJobs>=10
                && floorJobs>=10 && topJobs>=12
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===11 && jobsStarted>=47
                && shallowBacklog>330 && likelyJobs>=11
                && floorJobs>=11 && topJobs>=13
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===12 && jobsStarted>=51
                && shallowBacklog>330 && likelyJobs>=12
                && floorJobs>=12 && topJobs>=14
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===13 && jobsStarted>=55
                && shallowBacklog>330 && likelyJobs>=13
                && floorJobs>=13 && topJobs>=15
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===14 && jobsStarted>=59
                && shallowBacklog>330 && likelyJobs>=14
                && floorJobs>=14 && topJobs>=16
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===15 && jobsStarted>=63
                && shallowBacklog>330 && likelyJobs>=15
                && floorJobs>=15 && topJobs>=17
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===16 && jobsStarted>=70
                && shallowBacklog>330 && likelyJobs>=17
                && floorJobs>=17 && topJobs>=19
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===17 && jobsStarted>=74
                && shallowBacklog>330 && likelyJobs>=18
                && floorJobs>=18 && topJobs>=20
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===18 && jobsStarted>=78
                && shallowBacklog>330 && likelyJobs>=19
                && floorJobs>=19 && topJobs>=21
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===19 && jobsStarted>=82
                && shallowBacklog>330 && likelyJobs>=20
                && floorJobs>=20 && topJobs>=22
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===20 && jobsStarted>=86
                && shallowBacklog>330 && likelyJobs>=21
                && floorJobs>=21 && topJobs>=23
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===21 && jobsStarted>=90
                && shallowBacklog>330 && likelyJobs>=22
                && floorJobs>=22 && topJobs>=24
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===22 && jobsStarted>=93
                && shallowBacklog>330 && likelyJobs>=23
                && floorJobs>=23 && topJobs>=24
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===23 && jobsStarted>=99
                && shallowBacklog>330 && likelyJobs>=24
                && floorJobs>=24 && topJobs>=24
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===24 && jobsStarted>=107
                && shallowBacklog>330 && likelyJobs>=25
                && floorJobs>=25 && topJobs>=25
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===25 && jobsStarted>=115
                && shallowBacklog>330 && likelyJobs>=26
                && floorJobs>=26 && topJobs>=26
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===26 && jobsStarted>=123
                && shallowBacklog>330 && likelyJobs>=27
                && floorJobs>=27 && topJobs>=27
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===27 && jobsStarted>=131
                && shallowBacklog>330 && likelyJobs>=28
                && floorJobs>=28 && topJobs>=28
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===28 && jobsStarted>=139
                && shallowBacklog>330 && likelyJobs>=29
                && floorJobs>=29 && topJobs>=29
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===29 && jobsStarted>=147
                && shallowBacklog>330 && likelyJobs>=30
                && floorJobs>=30 && topJobs>=30
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
              || (foundZeroJobs===30 && jobsStarted>=155
                && shallowBacklog>330 && likelyJobs>=31
                && floorJobs>=31 && topJobs>=31
                && !secondLookPending() && !thirdLookPending()
                && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending()))))
            && deadline - Date.now() >= (shallowBacklog>330
              ? 12000 : 20000)){
            const zeroPick=pending.find(x=>!inFlight.has(x.name.toLowerCase())
              &&x.row&&x.row.scanned>0&&x.row.found===0
              &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"
              &&!isPlatformHandle(x.name)
              &&!isGenericFoundZeroHandle(x.name)
              &&(x.name.length>=4||isEcosystemHandle(x.name))
              &&!/Account not found|HTTP 404/.test(x.row.lastError??""));
            if(zeroPick){ pick=zeroPick; foundZeroPick=true; }
          }
          let likelyPick=false;
          if(pick && !sprint && !pausePick && !floorPick && !topPick
            && !foundZeroPick && (!pickResume||slotClass>=0) && depthBacklog>80
            && countedKeys!==null && countedKeys.size>0
            && (slotClass===3 ? likelyJobs===0 : slotClass>=0 ? false
              : ((likelyJobs===0
                  && (jobsStarted>=7
                    || (jobsStarted>=5 && shallowBacklog>330)))
                || (likelyJobs===1 && jobsStarted>=10
                  && shallowBacklog>330
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===2 && jobsStarted>=13
                  && shallowBacklog>330
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===3 && jobsStarted>=16
                  && shallowBacklog>330 && foundZeroJobs>=4
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===4 && jobsStarted>=20
                  && shallowBacklog>330 && foundZeroJobs>=5
                  && floorJobs>=4 && topJobs>=6
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===5 && jobsStarted>=24
                  && shallowBacklog>330 && foundZeroJobs>=6
                  && floorJobs>=5 && topJobs>=7
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===6 && jobsStarted>=28
                  && shallowBacklog>330 && foundZeroJobs>=7
                  && floorJobs>=6 && topJobs>=8
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===7 && jobsStarted>=32
                  && shallowBacklog>330 && foundZeroJobs>=8
                  && floorJobs>=7 && topJobs>=9
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===8 && jobsStarted>=36
                  && shallowBacklog>330 && foundZeroJobs>=9
                  && floorJobs>=8 && topJobs>=10
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===9 && jobsStarted>=40
                  && shallowBacklog>330 && foundZeroJobs>=10
                  && floorJobs>=9 && topJobs>=11
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===10 && jobsStarted>=44
                  && shallowBacklog>330 && foundZeroJobs>=11
                  && floorJobs>=10 && topJobs>=12
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===11 && jobsStarted>=48
                  && shallowBacklog>330 && foundZeroJobs>=12
                  && floorJobs>=11 && topJobs>=13
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===12 && jobsStarted>=52
                  && shallowBacklog>330 && foundZeroJobs>=13
                  && floorJobs>=12 && topJobs>=14
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===13 && jobsStarted>=56
                  && shallowBacklog>330 && foundZeroJobs>=14
                  && floorJobs>=13 && topJobs>=15
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===14 && jobsStarted>=60
                  && shallowBacklog>330 && foundZeroJobs>=15
                  && floorJobs>=14 && topJobs>=16
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===15 && jobsStarted>=64
                  && shallowBacklog>330 && foundZeroJobs>=16
                  && floorJobs>=15 && topJobs>=17
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===16 && jobsStarted>=67
                  && shallowBacklog>330 && foundZeroJobs>=16
                  && floorJobs>=16 && topJobs>=18
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===17 && jobsStarted>=71
                  && shallowBacklog>330 && foundZeroJobs>=17
                  && floorJobs>=17 && topJobs>=19
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===18 && jobsStarted>=75
                  && shallowBacklog>330 && foundZeroJobs>=18
                  && floorJobs>=18 && topJobs>=20
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===19 && jobsStarted>=79
                  && shallowBacklog>330 && foundZeroJobs>=19
                  && floorJobs>=19 && topJobs>=21
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===20 && jobsStarted>=83
                  && shallowBacklog>330 && foundZeroJobs>=20
                  && floorJobs>=20 && topJobs>=22
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===21 && jobsStarted>=87
                  && shallowBacklog>330 && foundZeroJobs>=21
                  && floorJobs>=21 && topJobs>=23
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===22 && jobsStarted>=91
                  && shallowBacklog>330 && foundZeroJobs>=22
                  && floorJobs>=22 && topJobs>=24
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===23 && jobsStarted>=95
                  && shallowBacklog>330 && foundZeroJobs>=23
                  && floorJobs>=23 && topJobs>=24
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===24 && jobsStarted>=105
                  && shallowBacklog>330 && foundZeroJobs>=24
                  && floorJobs>=25 && topJobs>=25
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===25 && jobsStarted>=113
                  && shallowBacklog>330 && foundZeroJobs>=25
                  && floorJobs>=26 && topJobs>=26
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===26 && jobsStarted>=121
                  && shallowBacklog>330 && foundZeroJobs>=26
                  && floorJobs>=27 && topJobs>=27
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===27 && jobsStarted>=129
                  && shallowBacklog>330 && foundZeroJobs>=27
                  && floorJobs>=28 && topJobs>=28
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===28 && jobsStarted>=137
                  && shallowBacklog>330 && foundZeroJobs>=28
                  && floorJobs>=29 && topJobs>=29
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending())
                || (likelyJobs===29 && jobsStarted>=145
                  && shallowBacklog>330 && foundZeroJobs>=29
                  && floorJobs>=30 && topJobs>=30
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending()
                || (likelyJobs===30 && jobsStarted>=153
                  && shallowBacklog>330 && foundZeroJobs>=30
                  && floorJobs>=31 && topJobs>=31
                  && !secondLookPending() && !thirdLookPending()
                  && !fourthLookPending() && !fifthLookPending() && !sixthLookPending() && !seventhLookPending() && !eighthLookPending() && !ninthLookPending() && !tenthLookPending() && !eleventhLookPending() && !twelfthLookPending() && !thirteenthLookPending() && !fourteenthLookPending() && !fifteenthLookPending() && !sixteenthLookPending() && !seventeenthLookPending() && !eighteenthLookPending() && !nineteenthLookPending() && !twentiethLookPending() && !twentyFirstLookPending() && !twentySecondLookPending() && !twentyThirdLookPending() && !twentyFourthLookPending() && !twentyFifthLookPending() && !twentySixthLookPending() && !twentySeventhLookPending() && !twentyEighthLookPending() && !twentyNinthLookPending() && !thirtiethLookPending() && !thirtyFirstLookPending()))))
            && deadline - Date.now() >= (slotClass===3||likelyJobs>=2
              ? 12000 : 20000)){
            const floorCountedKeys=countedKeys;
            const likelyCandidate=pending
              .filter(x=>!inFlight.has(x.name.toLowerCase())
                && isDepthRow(x.row)
                && !(floorCountedKeys?.has(x.name.toLowerCase())??false)
                && !/Account not found|HTTP 404/.test(x.row?.lastError??""))
              .sort((a,b)=>{
                const near=(x:typeof a)=>x.row
                  &&x.row.totalPosts!=null
                  &&x.row.totalPosts-x.row.scanned<=260 ? 0 : 1;
                return near(a)-near(b)
                  || (a.row?.fetchedAt.getTime()??0)
                  -(b.row?.fetchedAt.getTime()??0);
              })[0];
            if(likelyCandidate){ pick=likelyCandidate; likelyPick=true; }
          }
          let secondLookPick=false;
          if(pick && !sprint && !pausePick && !floorPick && !topPick
            && !foundZeroPick && !likelyPick && !pickResume
            && depthBacklog>80 && aliveZeroQueue>200
            && ((jobsStarted>=8 && newJobs===1)
              || (jobsStarted>=10 && newJobs===2)
              || (jobsStarted>=12 && newJobs===3)
              || (jobsStarted>=14 && newJobs===4)
              || (jobsStarted>=16 && newJobs===5)
              || (jobsStarted>=18 && newJobs===6)
              || (jobsStarted>=20 && newJobs===7)
              || (jobsStarted>=22 && newJobs===8)
              || (jobsStarted>=24 && newJobs===9)
              || (jobsStarted>=26 && newJobs===10)
              || (jobsStarted>=28 && newJobs===11)
              || (jobsStarted>=30 && newJobs===12)
              || (jobsStarted>=32 && newJobs===13)
              || (jobsStarted>=34 && newJobs===14)
              || (jobsStarted>=36 && newJobs===15)
              || (jobsStarted>=38 && newJobs===16)
              || (jobsStarted>=40 && newJobs===17)
              || (jobsStarted>=42 && newJobs===18)
              || (jobsStarted>=44 && newJobs===19)
              || (jobsStarted>=46 && newJobs===20)
              || (jobsStarted>=48 && newJobs===21)
              || (jobsStarted>=50 && newJobs===22)
              || (jobsStarted>=52 && newJobs===23)
              || (jobsStarted>=54 && newJobs===24)
              || (jobsStarted>=56 && newJobs===25)
              || (jobsStarted>=58 && newJobs===26)
              || (jobsStarted>=60 && newJobs===27)
              || (jobsStarted>=62 && newJobs===28)
              || (jobsStarted>=64 && newJobs===29)
              || (jobsStarted>=66 && newJobs===30))
            && deadline - Date.now() >= 45000){
            const waitingPick=pending.find(x=>
              !inFlight.has(x.name.toLowerCase())
              &&(!x.row||(x.row.scanned===0
                &&effectiveState(x.row.scanState,x.row.repliesState)!=="complete"))
              &&!isPlatformHandle(x.name)
              &&!isGenericProjectHandle(x.name)
              &&(x.name.length>=4||isEcosystemHandle(x.name))
              &&!/Account not found|HTTP 404/.test(x.row?.lastError??""));
            if(waitingPick){ pick=waitingPick; secondLookPick=true; }
          }
          if(pick && !sprint && !pausePick && depthBacklog>80){
            const pickNew=!pick.row||(pick.row.scanned===0
              &&effectiveState(pick.row.scanState,pick.row.repliesState)!=="complete");
            const pickDepth=isDepthRow(pick.row);
            const newCap=shallowBacklog>80&&aliveZeroQueue>36?1:2;
            const routineCap=shallowSlope>330?1:shallowSlope>60?2:3;
            if(!floorPick&&!topPick&&!foundZeroPick&&!secondLookPick&&((pickNew&&newJobs>=newCap)||(!pickNew&&!pickDepth&&routineJobs>=routineCap))){
              const alt=pending.find(x=>!inFlight.has(x.name.toLowerCase())
                &&isDepthRow(x.row));
              if(alt) pick=alt;
            }
          }
          if(!pick){
            if(inFlight.size===0) return;
            await new Promise(r=>setTimeout(r,500));
            continue;
          }
          if((listingPaused()&&inFlight.size>=2)
            ||(listingRecoveryPending()&&inFlight.size>=2)
            ||(listingCautious()&&inFlight.size>=2)){
            if(deadline-Date.now()<10000) return;
            await new Promise(r=>setTimeout(r,1000));
            continue;
          }
          const {name,row} = pick;
          const key = name.toLowerCase();
          inFlight.add(key);
          claimedKeys.add(key);
          try{
            const nearRoutineHistory=(floorPick||sprint)&&!!row
              &&effectiveState(row.scanState,row.repliesState)!=="complete"
              &&(sprint||(isRoutineRow(row)
                &&row.totalPosts!=null
                &&row.totalPosts-row.scanned<=260))
              &&(sprint||!/replies check failed/.test(row.lastError??""));
            const topDue = !nearRoutineHistory
              && (topPick || topDueFor(name,row));
            const topDeadlineMs = topDue && row
              && ((effectiveState(row.scanState,row.repliesState)==="complete"
                && (sprint || slotClass===1
                  ||(topJobs>=1 && topCompleteJobs<2)))
                ||(topPick&&topJobs>=2&&shallowBacklog>330))
              ? 30000 : 45000;
            if((((!row || row.scanned===0) && deadline - Date.now() < (pausePick?15000:45000))
              || (topDue && deadline - Date.now() < (pausePick?15000:topDeadlineMs))) && jobsStarted>0){
              noProgress.add(key);
              return;
            }
            firstPick=false;
            jobsStarted++;
            if(pausePick) pauseJobs++;
            if(row&&!topDue&&isRoutineRow(row)
              &&effectiveState(row.scanState,row.repliesState)!=="complete") floorJobs++;
            if(row&&row.scanned>0&&row.found>0&&topDue) topJobs++;
            if(row&&row.scanned>0&&row.found>0&&topDue
              &&effectiveState(row.scanState,row.repliesState)==="complete")
              topCompleteJobs++;
            if(row&&row.scanned>0&&row.found===0) foundZeroJobs++;
            if(row&&!topDue&&isDepthRow(row)
              &&countedKeys!==null&&countedKeys.size>0
              &&!countedKeys.has(key)) likelyJobs++;
            if(!row||(row.scanned===0
              &&effectiveState(row.scanState,row.repliesState)!=="complete")) newJobs++;
            else if(!(isDepthRow(row)&&!topDue)) routineJobs++;
            const repliesShallow=!!row&&row.scanned>0&&row.found>0&&row.repliesScanned<=40
              &&row.repliesState!=="complete"&&!topDue;
            const repliesMid=!!row&&row.scanned>0&&row.found>0&&row.repliesScanned<=80
              &&row.repliesState!=="complete"&&!topDue;
            const mainScanned=row?Math.max(0,row.scanned-row.repliesScanned):0;
            const mainShallow=!!row&&row.scanned>0&&row.found>0&&!topDue
              &&row.scanState!=="complete"&&mainScanned<=80
              &&(mainScanned+20<=row.repliesScanned
                ||row.repliesState==="complete"
                ||row.repliesScanned>80);
            const sprintNearHistory=sprint&&!!row&&!topDue
              &&effectiveState(row.scanState,row.repliesState)!=="complete"
              &&row.totalPosts!=null
              &&row.totalPosts-row.scanned<=1500;
            const sprintFinishHistory=sprint&&!!row&&!topDue
              &&effectiveState(row.scanState,row.repliesState)!=="complete"
              &&row.totalPosts!=null
              &&(row.totalPosts-row.scanned<=600
                ||(row.totalPosts-row.scanned<=6000
                  &&(countedStaleDays?.get(key)??3650)<=7));
            const budget = Math.max(8000, Math.min(sprintFinishHistory?60000
              :repliesShallow?55000
              :repliesMid||mainShallow||sprintNearHistory?45000
              :inFlight.size===1?45000:inFlight.size===2?35000:30000, deadline - Date.now()));
            const job = !row || row.scanned===0
              ? searchOne(ctx,name,false,false,true,1,true)
              : topDue ? searchOne(ctx,name,true,true,false,
                  sprint && row
                    && effectiveState(row.scanState,row.repliesState)==="complete"
                    ? 1 : 0,true)
              : continueOne(ctx,name,sprintFinishHistory?400:repliesShallow||sprintNearHistory?260:repliesMid||mainShallow?180:80,budget,0,sprintFinishHistory);
            const hardCapMs=deadline+2000-Date.now();
            const r = await Promise.race([job,
              new Promise<never>((_resolve,reject)=>setTimeout(
                ()=>reject(new Error("advance job past run cap")),
                Math.max(1000,hardCapMs)))]);
            void job.catch(()=>{});
            latest.set(r.username.toLowerCase(),{username:r.username,scanned:r.scanned,
              found:r.found,scanState:r.scanState,repliesScanned:r.repliesScanned});
            if(r.scanned<=(row?.scanned??0)&&r.found<=(row?.found??0)){
              noProgress.add(key);
              if(/HTTP 429/.test(r.message??"")) rateLimitedStreak++;
              else rateLimitedStreak=0;
              if(pausePick&&/FxTwitter statuses/.test(r.message??""))
                pauseFxStreak++;
              else if(pausePick) pauseFxStreak=0;
            } else { rateLimitedStreak=0; if(pausePick) pauseFxStreak=0; }
          }catch(e){
            noProgress.add(key);
            if(/HTTP 429/.test(e instanceof Error?e.message:""))
              rateLimitedStreak++;
            else rateLimitedStreak=0;
          }finally{
            inFlight.delete(key);
          }
        }
      };
      const sizeTotals=async()=>{
        if(fxProfileCoolingDown()) return;
        if(sprint) await getPending();
        const sizingRows=(foundPositive:boolean)=>db.select({
          usernameKey:schema.profileCache.usernameKey,
          username:schema.profileCache.username})
          .from(schema.profileCache)
          .where(sql`${schema.profileCache.scanned}>0
            and ${foundPositive
              ? sql`${schema.profileCache.found}>0`
              : sql`${schema.profileCache.found}=0`}
            and ${schema.profileCache.totalPosts} is null
            and not (${schema.profileCache.scanState}='complete'
              and ${schema.profileCache.repliesState}='complete')
            and coalesce(${schema.profileCache.lastError},'')
              not like '%Account not found%'
            and coalesce(${schema.profileCache.lastError},'')
              not like '%HTTP 404%'`)
          .orderBy(asc(schema.profileCache.scanned),
            asc(schema.profileCache.fetchedAt))
          .limit(sprint?50:8);
        const [positiveRows,zeroRows]=await Promise.all([
          sizingRows(true),sizingRows(false)]);
        const rows:typeof positiveRows=[];
        if(sprint){
          const counted=countedKeys;
          if(counted) for(const row of positiveRows){
            if(rows.length>=8) break;
            if(counted.has(row.usernameKey)) rows.push(row);
          }
        } else for(let i=0;rows.length<8
          &&(i<positiveRows.length||i<zeroRows.length);i++){
          const positive=positiveRows[i];
          if(positive&&rows.length<8) rows.push(positive);
          const zero=zeroRows[i];
          if(zero&&rows.length<8) rows.push(zero);
        }
        for(const row of rows){
          if(fxProfileCoolingDown()
            ||deadline-Date.now()<20000) return;
          const total=await fxProfileTotal(row.username);
          if(total===null) continue;
          await db.update(schema.profileCache)
            .set({totalPosts:total})
            .where(eq(schema.profileCache.usernameKey,
              row.usernameKey));
        }
      };
      const pool=Promise.all([worker(0),worker(1),worker(2),worker(3),
        worker(4),worker(5),worker(6),sizeTotals()]);
      await Promise.race([pool,new Promise<void>(resolve=>
        setTimeout(resolve,Math.max(1000,deadline+5000-Date.now())))]);
      void pool.catch(()=>{});
      await patchBoardSnapshot(ctx, [...latest.keys()]);
      void refreshStoredBoardSnapshot(ctx);
      return { advanced: [...latest.values()] };
      });
    },
  }),

  queueKnownAccounts: defineAction({
    description: "Checks accounts mentioned in already counted TapeOut posts against the free listing source, queues each verified account for the background lifetime scan, and runs its first-look scan so it can join the leaderboard with an honest Partial label.",
    request: z.object({}),
    response: z.object({
      accounts: z.array(z.object({
        username: z.string(), source: z.string(), status: z.string(),
        scanned: z.number(), found: z.number(), counted: z.number(),
        newestSeen: z.string().nullable(), mentions: z.number().default(0),
      })),
      candidatesChecked: z.number(), candidatesSkipped: z.number(),
    }),
    async handler(ctx) {
      await hydrateListingState(ctx);
      if(inSprint())
        return { accounts: [], candidatesChecked: 0, candidatesSkipped: 0 };
      return coalesce("queueKnownAccounts", async ()=>{
      const db = ctx.db<typeof schema>();
      type Report = {username:string;source:string;status:string;scanned:number;found:number;counted:number;newestSeen:string|null;mentions:number};
      const report: Report[] = [];
      const rows = await db.select({
          usernameKey: schema.profileCache.usernameKey,
          username: schema.profileCache.username,
          scanned: schema.profileCache.scanned,
          found: schema.profileCache.found,
          repliesScanned: schema.profileCache.repliesScanned,
          repliesState: schema.profileCache.repliesState,
          scanState: schema.profileCache.scanState,
          lastError: schema.profileCache.lastError,
          postsJson: schema.profileCache.postsJson,
        }).from(schema.profileCache)
        .orderBy(desc(schema.profileCache.found)).limit(2500);
      const allKeys = await db.select({usernameKey:schema.profileCache.usernameKey})
        .from(schema.profileCache).limit(10000);
      const existingKeys = new Set(allKeys.map(r=>r.usernameKey));
      const trackedRows = await db.select({ username: schema.trackingRequests.username })
        .from(schema.trackingRequests).limit(10000);
      const trackedKeys = new Set(trackedRows.map(r=>r.username.replace(/^@/,"").toLowerCase()));
      const mentionCounts = new Map<string,{name:string;count:number;sources:Set<string>;leadSources:number}>();
      const leadCounts = new Map<string,{handle:string;sourceKey:string;mentions:number}>();
      for(const row of rows){
        if(row.found===0) continue;
        for(const post of parseStoredPosts(row.postsJson)){
          const seenInPost = new Set<string>();
          const named=[...post.mentions,
            ...mentionsOf(`${post.title}\n${post.signal}`)];
          for(const name of named){
            const key=name.toLowerCase();
            if(!name || /^\d+$/.test(name) || seenInPost.has(key)
              || isGluedTimeHandle(name,post.username||row.username)) continue;
            seenInPost.add(key);
            const entry=mentionCounts.get(key)??{name,count:0,sources:new Set<string>(),leadSources:0};
            entry.count++; entry.sources.add(row.usernameKey); mentionCounts.set(key,entry);
            const leadKey=`${key}|${row.usernameKey}`;
            const lead=leadCounts.get(leadKey)??{handle:name,sourceKey:row.usernameKey,mentions:0};
            lead.mentions++; leadCounts.set(leadKey,lead);
          }
        }
      }
      // Mention leads persist across discovery runs: every handle named in
      // a counted post is kept with the account that named it, so a lead
      // keeps its evidence even when the naming account falls off the
      // board window this run reads.
      const leadNow = Date.now();
      const leadRows = [...leadCounts.entries()].map(([leadKey,v])=>({
        handleKey: leadKey.split("|")[0] ?? "",
        handle: v.handle, sourceKey: v.sourceKey,
        mentions: v.mentions, updatedAt: leadNow,
      })).filter(r=>r.handleKey);
      for(let i=0;i<leadRows.length;i+=200){
        const chunk = leadRows.slice(i,i+200).map(r=>
          db.insert(schema.mentionLeads).values(r)
            .onConflictDoUpdate({
              target: [schema.mentionLeads.handleKey, schema.mentionLeads.sourceKey],
              set: { handle: r.handle, mentions: r.mentions, updatedAt: r.updatedAt },
            }));
        const [firstLead, ...restLeads] = chunk;
        if(firstLead) await db.batch([firstLead, ...restLeads]);
      }
      const storedLeads = await db.select({
          handleKey: schema.mentionLeads.handleKey,
          handle: schema.mentionLeads.handle,
          sourceKey: schema.mentionLeads.sourceKey,
        }).from(schema.mentionLeads).limit(60000);
      const leadSourcesByKey = new Map<string,Set<string>>();
      for(const lead of storedLeads){
        const set = leadSourcesByKey.get(lead.handleKey) ?? new Set<string>();
        set.add(lead.sourceKey); leadSourcesByKey.set(lead.handleKey,set);
        if(!mentionCounts.has(lead.handleKey))
          mentionCounts.set(lead.handleKey,{name:lead.handle,count:0,sources:new Set<string>(),leadSources:0});
      }
      for(const [key,entry] of mentionCounts)
        entry.leadSources = leadSourcesByKey.get(key)?.size ?? 0;
      const knownKeys = new Set(KNOWN_ACCOUNTS.map(n=>n.toLowerCase()));
      const aliveRow=(r:{lastError:string|null})=>!/Account not found|HTTP 404/.test(r.lastError??"");
      const shallowReplies=rows.filter(r=>r.scanned>0&&r.found>0&&aliveRow(r)&&r.repliesScanned<=40
        &&r.repliesState!=="complete").length;
      const depthReplies=rows.filter(r=>r.scanned>0&&r.found>0&&aliveRow(r)
        &&((r.repliesScanned<=80&&r.repliesState!=="complete")
          ||(Math.max(0,r.scanned-r.repliesScanned)<=80&&r.scanState!=="complete"))).length;
      const depthFirst=depthReplies>80;
      const shallowSlope=Math.min(shallowReplies,330);
      const depthHard=shallowSlope>330;
      const genericWords=new Set(["we","you","the","and","for","all","our","your","this","that","with","from","have","will","just","like","more","over","into","than","then","them","they","what","when","where","who","why","how","can","get","new","now","one","two","day","way","world","wallet","crypto","token","coin","chain","layer","web3","nft","x","base","grok","binance","coinbase","ethereum","solana","bitcoin","okx","bybit","kucoin","mexc","metamask","phantom","opensea","uniswap","chainlink","polygon","arbitrum","optimism","avalanche","cardano","dogecoin","tether","kraken","huobi","gateio","xlayer","xlayerzh","xlayer_zh",
        "tapout",
        "tape","fomo","tapeup","tapeoracle"]);
      const gluedToKnown=(key:string)=>{
        const m=key.match(/^(.+?)(?:\d+[smhd]|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2}(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))$/);
        if(!m||!m[1]) return false;
        return existingKeys.has(m[1]) || trackedKeys.has(m[1]) || knownKeys.has(m[1]);
      };
      const truncatedKnown=(key:string)=>{
        if(key.startsWith("tapeout")&&key.length>7)
          for(const known of [...existingKeys,...trackedKeys,...knownKeys])
            if(known.length>key.length&&known.length-key.length<=3&&known.startsWith(key)) return true;
        if(key.length<4||isEcosystemHandle(key)) return false;
        for(const known of [...existingKeys,...trackedKeys,...knownKeys,...PLATFORM_BRANDS])
          if(known.length>key.length&&known.length-key.length<=3&&known.startsWith(key)) return true;
        for(const known of [...existingKeys,...trackedKeys,...knownKeys])
          if(known.length>=6&&key.length===known.length+1
            &&key.startsWith(known)&&/[a-z]$/.test(key)) return true;
        return false;
      };
      const gluedMonthName=(name:string)=>
        /^[A-Za-z0-9_]{3,}(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.test(name)
        && /[a-z0-9_](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.test(name);
      let leadOnlyTaken=0;
      let weakTaken=0;
      let strongTaken=0;
      let genericTaken=0;
      const weakQueueTotal=depthHard?3
        :depthFirst?(shallowSlope<=60?24
          :shallowSlope<=90?18
          :shallowSlope<=330?15:12)
        :40;
      const strongEvidenceOf=(key:string,v:{count:number;sources:Set<string>})=>
        v.sources.size>=2||v.count>=3
        ||hasEcosystemSignal(key)||isEcosystemHandle(key);
      const rankedCandidates = [...mentionCounts.entries()]
        .filter(([key,v])=>!existingKeys.has(key) && !trackedKeys.has(key) && !knownKeys.has(key)
          && !genericWords.has(key) && !gluedToKnown(key) && !truncatedKnown(key)
          && !isPlatformHandle(key) && !gluedMonthName(v.name)
          && (key.length>=4 || hasEcosystemSignal(key) || isEcosystemHandle(key))
          && (hasEcosystemSignal(key) || isEcosystemHandle(key)
            || (depthHard
            ? (v.sources.size>=2 || v.count>=4 || v.leadSources>=3)
            : depthFirst
            ? (v.sources.size>=2 || v.count>=3 || v.leadSources>=3
              || (v.count>=2 && v.leadSources>=1)
              || (v.sources.size>=1 && v.leadSources>=2)
              || (v.count>=1 && v.leadSources>=1))
            : (v.count>=2 || v.leadSources>=2
            || (key.length>=6 && /[_0-9]/.test(key))))))
        .sort((a,b)=>Number(strongEvidenceOf(b[0],b[1]))
            -Number(strongEvidenceOf(a[0],a[1]))
          || Number(b[1].sources.size>0||b[1].count>0)
            -Number(a[1].sources.size>0||a[1].count>0)
          || b[1].sources.size-a[1].sources.size
          || b[1].count-a[1].count
          || b[1].leadSources-a[1].leadSources
          || Number(/tape|bem|deweb|ember|suncrown|coinop|nand|fabx/.test(b[0]))
             -Number(/tape|bem|deweb|ember|suncrown|coinop|nand|fabx/.test(a[0]))
          || Number(/[_0-9]/.test(b[0])||b[0].length>=8)
             -Number(/[_0-9]/.test(a[0])||a[0].length>=8)
          || a[0].localeCompare(b[0]))
        .filter(([key,v])=>{
          const strongEvidence=strongEvidenceOf(key,v);
          if(strongEvidence){
            if(isGenericProjectHandle(v.name)&&++genericTaken>1)
              return false;
            strongTaken++; return true;
          }
          if(!depthFirst) return true;
          if(isGenericProjectHandle(v.name)) return false;
          if(v.count===0&&v.sources.size===0&&++leadOnlyTaken>3) return false;
          return ++weakTaken<=Math.max(3,weakQueueTotal-strongTaken);
        })
        .map(([,v])=>v);
      const intakeCount=depthHard?(listingDegraded()?3:4)
        :depthFirst?(shallowSlope<=60?(listingDegraded()?8:14)
          :shallowSlope<=90?(listingDegraded()?6:10)
          :shallowSlope<=330?(listingDegraded()?5:8)
          :(listingDegraded()?4:6))
        :(listingDegraded()?24:40);
      const candidates=rankedCandidates.slice(0,intakeCount);
      const queueTotal=depthHard?intakeCount*2
        :depthFirst?(shallowSlope<=60?24
          :shallowSlope<=90?18
          :shallowSlope<=330?15:12)
        :40;
      const queueExtra=rankedCandidates.slice(intakeCount,queueTotal);
      const discoveryDeadline = Date.now() + 92000;
      const queueOne = async (name:string, source:string, mentions:number): Promise<Report> => {
        const key=name.toLowerCase();
        const existing = await readCache(ctx,key);
        if(existing && existing.scanned===0
          && existing.scanState==="complete" && existing.repliesState==="complete"){
          return {username:existing.username,source,status:"already scanned: account has no posts yet",
            scanned:0,found:0,counted:0,newestSeen:null,mentions};
        }
        if(existing && existing.scanned>0){
          const posts=parseStoredPosts(existing.postsJson);
          return {username:existing.username,source,status:"already scanned",
            scanned:existing.scanned,found:existing.found,
            counted:posts.filter(x=>x.tier!=="likely").length,
            newestSeen:existing.scannedTo,mentions};
        }
        let r = await searchOne(ctx,name,false,false,true,1,true);
        if(r.status==="error" && !/Account not found/.test(r.message??"")
          && discoveryDeadline-Date.now()>35000)
          r = await searchOne(ctx,name,false,false,false,1,true);
        else if(r.status==="ok" && r.needsEnrich && r.found>0 && !fxDegraded()
          && discoveryDeadline-Date.now()>30000)
          r = await enrichTopOne(ctx,name).catch(()=>r);
        if(r.status==="error" && /Account not found/.test(r.message??"")){
          return {username:name,source,status:"skipped: not found on the free source",
            scanned:0,found:0,counted:0,newestSeen:null,mentions};
        }
        if(r.status==="error")
          return {username:name,source,status:"queued: first look could not reach a source, background scan will retry",
            scanned:r.scanned,found:r.found,counted:0,newestSeen:r.scannedTo,mentions};
        if(r.scanned===0 && r.found===0 && r.scanState==="complete"){
          return {username:r.username,source,status:"already scanned: account has no posts yet",
            scanned:0,found:0,counted:0,newestSeen:null,mentions};
        }
        const counted=r.posts.filter(x=>x.tier!=="likely").length;
        return {username:r.username,source,
          status:counted>0?"first look done, on the leaderboard"
            :r.found>0?"first look done: likely only, not on the leaderboard yet"
            :"queued: first look found none yet, lifetime scan pending",
          scanned:r.scanned,found:r.found,counted,
          newestSeen:r.scannedTo,mentions};
      };
      const unscannedRows = await db.select({
          usernameKey: schema.profileCache.usernameKey,
          username: schema.profileCache.username,
          fetchedAt: schema.profileCache.fetchedAt,
          lastError: schema.profileCache.lastError,
          scanState: schema.profileCache.scanState,
          repliesState: schema.profileCache.repliesState,
        }).from(schema.profileCache)
        .where(eq(schema.profileCache.scanned,0))
        .orderBy(asc(schema.profileCache.fetchedAt)).limit(2000);
      let notFoundRetries=0;
      const retryJobs = unscannedRows
        .filter(r=>!knownKeys.has(r.usernameKey)
          && !(r.scanState==="complete" && r.repliesState==="complete")
          && !(/timed out|timeout|temporarily unavailable/i.test(r.lastError??"")
            && Date.now()-r.fetchedAt.getTime()<(isPlatformHandle(r.username)
              || (r.username.length<4&&!isEcosystemHandle(r.username))
              || (/^[A-Za-z0-9_]{3,}(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.test(r.username)
                &&/[a-z0-9_](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.test(r.username))
              || truncatedKnown(r.usernameKey) ? 30 : 15)*60*1000)
          && !(/Account not found|HTTP 404/i.test(r.lastError??"")
            && Date.now()-r.fetchedAt.getTime()<6*60*60*1000)
          && !(isPlatformHandle(r.username)
            || (r.username.length<4&&!isEcosystemHandle(r.username))
            || (/^[A-Za-z0-9_]{3,}(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.test(r.username)
              &&/[a-z0-9_](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.test(r.username))
            || isGenericProjectHandle(r.username)
            || truncatedKnown(r.usernameKey)))
        .sort((a,b)=>Number(/Account not found|HTTP 404/i.test(a.lastError??""))
            -Number(/Account not found|HTTP 404/i.test(b.lastError??""))
          || Number(isEcosystemHandle(b.username)
              || /tape|bem|deweb|ember|suncrown|coinop|nand/i.test(b.username))
            -Number(isEcosystemHandle(a.username)
              || /tape|bem|deweb|ember|suncrown|coinop|nand/i.test(a.username))
          || Number(isPlatformHandle(a.username)
              || (a.username.length<4&&!isEcosystemHandle(a.username))
              || (/^[A-Za-z0-9_]{3,}(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.test(a.username)
                &&/[a-z0-9_](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.test(a.username))
              || truncatedKnown(a.usernameKey))
            -Number(isPlatformHandle(b.username)
              || (b.username.length<4&&!isEcosystemHandle(b.username))
              || (/^[A-Za-z0-9_]{3,}(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.test(b.username)
                &&/[a-z0-9_](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/.test(b.username))
              || truncatedKnown(b.usernameKey))
          || a.fetchedAt.getTime()-b.fetchedAt.getTime())
        .filter(r=>!/Account not found|HTTP 404/i.test(r.lastError??"")
          || ++notFoundRetries<=1)
        .slice(0,depthHard?4:depthFirst?(shallowSlope<=60?6:shallowSlope<=330?5:4):12)
        .map(r=>({name:r.username,source:"already queued, retrying first look",
          mentions:mentionCounts.get(r.usernameKey)?.count??0}));
      const candidateJobs = candidates.map(c=>({name:c.name,source:"mentioned by counted creators",mentions:c.count}));
      const mixed: typeof candidateJobs = [];
      let ci=0, ri=0;
      while(ci<candidateJobs.length || ri<retryJobs.length){
        for(let k=0;k<(depthFirst?3:2) && ci<candidateJobs.length;k++) mixed.push(candidateJobs[ci++]!);
        if(ri<retryJobs.length) mixed.push(retryJobs[ri++]!);
      }
      const knownRows = await db.select({usernameKey:schema.profileCache.usernameKey,scanned:schema.profileCache.scanned})
        .from(schema.profileCache)
        .where(inArray(schema.profileCache.usernameKey, KNOWN_ACCOUNTS.map(n=>n.toLowerCase())));
      const knownScanned = new Set(knownRows.filter(r=>r.scanned>0).map(r=>r.usernameKey));
      const jobs = [
        ...KNOWN_ACCOUNTS.filter(name=>!knownScanned.has(name.toLowerCase()))
          .map(name=>({name,source:"mentioned by counted creators",mentions:mentionCounts.get(name.toLowerCase())?.count??0})),
        ...mixed,
      ];
      const queuedExtra: Report[] = [];
      for(const extra of queueExtra){
        const key=extra.name.toLowerCase();
        try{ await db.insert(schema.profileCache).values({
          usernameKey:key, username:extra.name, scanned:0, scannedFrom:null, scannedTo:null,
          found:0, postsJson:"[]", fetchedAt:new Date(), cursor:null, scanState:"stopped",
          repliesCursor:null, repliesScanned:0, repliesState:"pending", postsFrom:null,
          repliesFrom:null, postsTo:null, repliesTo:null,
          lastError:null, lastTopRefreshAt:null,
        }); }catch{ /* a concurrent search queued it first */ }
        queuedExtra.push({username:extra.name,source:"mentioned by counted creators",
          status:"queued: durably queued, background scan runs its first look",
          scanned:0,found:0,counted:0,newestSeen:null,mentions:extra.count});
      }
      const results: Report[] = new Array(jobs.length);
      let nextJob = 0;
      await Promise.all(Array.from({length:Math.min(listingCautious()||listingRecoveryPending()?1:listingDegraded()?2:3,jobs.length)}, async ()=>{
        while(nextJob < jobs.length && !listingPaused()
          && Date.now() < discoveryDeadline-30000){
          const i = nextJob++;
          const job = jobs[i]!;
          try{ results[i] = await queueOne(job.name,job.source,job.mentions); }
          catch(e){ results[i] = {username:job.name,source:job.source,
            status:`queued: ${e instanceof Error?e.message:String(e)}`,
            scanned:0,found:0,counted:0,newestSeen:null,mentions:job.mentions}; }
        }
      }));
      for(let i=0;i<jobs.length;i++){
        if(results[i]) continue;
        const job=jobs[i]!;
        if(job.source!=="already queued, retrying first look"){
          const key=job.name.toLowerCase();
          try{ await db.insert(schema.profileCache).values({
            usernameKey:key, username:job.name, scanned:0, scannedFrom:null, scannedTo:null,
            found:0, postsJson:"[]", fetchedAt:new Date(), cursor:null, scanState:"stopped",
            repliesCursor:null, repliesScanned:0, repliesState:"pending", postsFrom:null,
            repliesFrom:null, postsTo:null, repliesTo:null,
            lastError:null, lastTopRefreshAt:null,
          }); }catch{ /* a concurrent search queued it first */ }
        }
        results[i]={username:job.name,source:job.source,
          status:listingPaused()
            ? "queued: listing source rate-limited, durably queued for background scan"
            : "queued: discovery deadline reached, durably queued for background scan",
          scanned:0,found:0,counted:0,newestSeen:null,mentions:job.mentions};
      }
      report.push(...results, ...queuedExtra);
      ctx.invalidateQueries();
      return { accounts: report,
        candidatesChecked: candidates.length,
        candidatesSkipped: results.filter(r=>r.status.startsWith("skipped")).length };
      });
    },
  }),

  listCachedProfiles: defineAction({
    description: "Lists stored leaderboard rows with counted totals and coverage, without loading every post.",
    request: z.object({}),
    response: z.object({ profiles: z.array(z.object({
      username: z.string(), scanned: z.number(),
      scannedFrom: z.string().nullable(), scannedTo: z.string().nullable(),
      found: z.number(), fetchedAt: z.string().nullable(), lastTopRefreshAt: z.string().nullable().default(null), provider: z.string().nullable(),
      scanState: z.enum(["partial","complete","stopped"]),
      postsScanned: z.number(), repliesScanned: z.number(),
      postsFrom: z.string().nullable(), repliesFrom: z.string().nullable(),
      postsTo: z.string().nullable(), repliesTo: z.string().nullable(),
      repliesState: z.string(), mainState: z.string(), message: z.string().nullable().default(null),
      totalPosts: z.number().nullable().default(null),
      count: z.number(), views: z.number(), likes: z.number(),
      replies: z.number(), reposts: z.number(),
      from: z.string().nullable(), to: z.string().nullable(),
      postIds: z.array(z.string()),
      starterPosts: z.array(z.object({ id:z.string(), views:z.number(), likes:z.number(),
        replies:z.number(), reposts:z.number(), counted:z.boolean() })).default([]),
    })) }),
    async handler(ctx) {
      const args = { seedIds: [] as string[] };
      const boardOnly=<T extends {count:number}>(profiles:T[]) =>
        profiles.filter(p=>p.count>0);
      const seedKey=[...new Set(args.seedIds)].sort().join(",");
      try {
        const db = ctx.db<typeof schema>();
        const snap = await db.select().from(schema.boardSnapshot)
          .where(eq(schema.boardSnapshot.id, 1)).limit(1);
        const row = snap[0];
        if (row) {
          const profiles = boardOnly(JSON.parse(row.payload) as
            Awaited<ReturnType<typeof computeBoardProfiles>>["profiles"]);
          if (row.seedKey===seedKey) {
            if (Date.now()-row.computedAt > (inSprint()?5*60*1000:90000))
              refreshBoardSnapshot(ctx, args.seedIds);
            return { profiles };
          }
          if (args.seedIds.length===0) {
            if (Date.now()-row.computedAt > (inSprint()?5*60*1000:90000) && row.seedKey)
              refreshBoardSnapshot(ctx, row.seedKey.split(","));
            return { profiles };
          }
          if (Date.now()-row.computedAt > (inSprint()?5*60*1000:0))
            refreshBoardSnapshot(ctx, args.seedIds);
          return { profiles };
        }
      } catch { /* fall through to compute */ }
      const fresh = await computeBoardProfiles(ctx, args);
      const profiles = boardOnly(fresh.profiles);
      await storeBoardSnapshot(ctx, seedKey, profiles);
      return { profiles };
    },
  }),

  getCachedProfile: defineAction({
    description: "Returns one stored leaderboard profile with its full counted post list, for opening that account from the leaderboard.",
    request: z.object({ username: usernameSchema }),
    response: profileResult,
    async handler(ctx, args): Promise<ProfileResult> {
      const handle = args.username.replace(/^@/, "");
      const row = await readCache(ctx, handle.toLowerCase());
      if (!row) return { status: "error", username: handle, scanned: 0,
        scannedFrom: null, scannedTo: null, found: 0, posts: [],
        fetchedAt: null, message: null, provider: null,
        scanState: "partial", postsScanned: 0, repliesScanned: 0,
        postsFrom: null, repliesFrom: null, postsTo: null, repliesTo: null, repliesState: "pending", mainState: "partial", totalPosts: null, needsEnrich: false };
      return cacheToResult(row, "cached");
    },
  }),

  enrichTop: defineAction({
    description: "Background exact pass after a fast first look: re-reads the newest main and replies pages with post-page metrics and adds quote or article posts, merging into the stored scan without moving the lifetime position.",
    request: z.object({ username: usernameSchema }),
    response: profileResult,
    async handler(ctx,args): Promise<ProfileResult> {
      const handle = args.username.replace(/^@/,"");
      if (!await readCache(ctx, handle.toLowerCase()))
        return cacheToResult({ username: handle, scanned: 0, scannedFrom: null,
          scannedTo: null, found: 0, postsJson: "[]", fetchedAt: new Date(),
          lastError: null, scanState: "partial", repliesState: "pending",
          repliesScanned: 0, postsFrom: null, repliesFrom: null, postsTo: null,
          repliesTo: null, totalPosts: null } as NonNullable<Awaited<ReturnType<typeof readCache>>>, "error");
      await hydrateListingState(ctx);
      return enrichTopOne(ctx, handle);
    },
  }),

  continueScan: defineAction({
    description: "Continues a progressive lifetime scan from the stored cursor, one batch at a time.",
    request: z.object({ username: usernameSchema, manual: z.boolean().default(false) }),
    response: profileResult,
    async handler(ctx,args): Promise<ProfileResult> {
      const handle = args.username.replace(/^@/,"");
      if (!await readCache(ctx, handle.toLowerCase()))
        return cacheToResult({ username: handle, scanned: 0, scannedFrom: null,
          scannedTo: null, found: 0, postsJson: "[]", fetchedAt: new Date(),
          lastError: null, scanState: "partial", repliesState: "pending",
          repliesScanned: 0, postsFrom: null, repliesFrom: null, postsTo: null,
          repliesTo: null, totalPosts: null } as NonNullable<Awaited<ReturnType<typeof readCache>>>, "error");
      await hydrateListingState(ctx);
      return continueOne(ctx, handle,200,35000,args.manual?2:1);
    },
  }),

  searchProfile: defineAction({
    description: "Searches any public X username: first look at the newest main posts, replies and quotes, keeps the TapeOut posts, totals views, likes and comments, and queues the account for the background lifetime scan.",
    request: z.object({ username: usernameSchema, force: z.boolean().default(false) }),
    response: profileResult,
    async handler(ctx,args): Promise<ProfileResult> {
      const handle = args.username.replace(/^@/,"");
      await hydrateListingState(ctx);
      return searchOne(ctx, handle, args.force, false, true);
    },
  }),

  addPostLinks: defineAction({
    description: "Adds pasted public X post links, one per line: reads each post's views, likes, comments, date and title from the public post page and joins it to that account's profile and the leaderboard, counting it even when its only signal is a likely one.",
    request: z.object({ links: z.string().trim().min(1).max(20000) }),
    response: z.object({
      added: z.array(addedPost),
      failed: z.array(z.string()),
      accounts: z.array(z.string()),
    }),
    async handler(ctx,args) {
      await hydrateListingState(ctx);
      const lines = [...new Set(args.links.split(/\s+/).map(x=>x.trim()).filter(Boolean))].slice(0,50);
      const added: z.infer<typeof addedPost>[] = [];
      const failed: string[] = [];
      const byAuthor = new Map<string, ScannedPost[]>();
      for (const line of lines) {
        const parsed = parsePostLink(line);
        if (!parsed) { failed.push(line); continue; }
        const post = await fetchPostByLink(parsed.handle, parsed.id).catch(()=>null);
        if (!post) { failed.push(line); continue; }
        const counted: ScannedPost = { ...post, tier: "confirmed",
          signal: post.signal || "added by link" };
        const key = post.username.toLowerCase();
        byAuthor.set(key, [...(byAuthor.get(key) ?? []), counted]);
        added.push({ username: post.username, url: post.url, date: post.date,
          title: post.title, views: post.views, likes: post.likes,
          replies: post.replies, reposts: post.reposts });
      }
      const db = ctx.db<typeof schema>();
      for (const [key, posts] of byAuthor) {
        const author = posts[0]?.username ?? key;
        const existing = await readCache(ctx, key);
        const old = existing ? parseStoredPosts(existing.postsJson) : [];
        const merged = dedupePosts([...posts, ...old]);
        const newest = posts.map(p=>p.date).sort().at(-1) ?? null;
        const newestMain = posts.filter(p=>p.kind!=="reply").map(p=>p.date).sort().at(-1) ?? null;
        const newestReply = posts.filter(p=>p.kind==="reply").map(p=>p.date).sort().at(-1) ?? null;
        const later = (a: string|null|undefined, b: string|null) =>
          [a, b].filter(Boolean).sort().at(-1) ?? null;
        if (existing) {
          await db.update(schema.profileCache).set({
            username: existing.username || author,
            scanned: Math.max(existing.scanned, merged.length),
            scannedTo: later(existing.scannedTo, newest),
            postsTo: later(existing.postsTo, newestMain),
            repliesTo: later(existing.repliesTo, newestReply),
            found: merged.length, postsJson: JSON.stringify(merged),
            fetchedAt: new Date(),
          }).where(eq(schema.profileCache.usernameKey, key));
        } else {
          await db.insert(schema.profileCache).values({
            usernameKey: key, username: author,
            scanned: merged.length, scannedFrom: null, scannedTo: newest,
            found: merged.length, postsJson: JSON.stringify(merged),
            fetchedAt: new Date(), cursor: null, scanState: "partial",
            repliesCursor: null, repliesScanned: 0, repliesState: "pending",
            postsFrom: null, repliesFrom: null,
            postsTo: newestMain, repliesTo: newestReply,
            lastError: null, lastTopRefreshAt: null, totalPosts: null,
          });
        }
      }
      if (added.length) ctx.invalidateQueries();
      return { added, failed, accounts: [...byAuthor.values()].map(p=>p[0]?.username ?? "").filter(Boolean) };
    },
  }),

  requestTracking: defineAction({
    description: "Saves a tracking request for a public X handle and queues that account for the background lifetime scan; requested handles are not listed on the page.",
    request: z.object({ username: usernameSchema }),
    response: z.object({ username: z.string(), trackingCount: z.number(), already: z.boolean() }),
    async handler(ctx,args) {
      const handle = args.username.replace(/^@/,"");
      const key = handle.toLowerCase();
      const db = ctx.db<typeof schema>();
      const existing = await db.select({ id: schema.trackingRequests.id })
        .from(schema.trackingRequests)
        .where(sql`lower(${schema.trackingRequests.username}) = ${key}`).limit(1);
      const already = existing.length > 0;
      if (!already)
        await db.insert(schema.trackingRequests)
          .values({ username: handle, createdAt: Date.now() });
      if (!await readCache(ctx, key)) {
        try {
          await db.insert(schema.profileCache).values({
            usernameKey: key, username: handle, scanned: 0,
            scannedFrom: null, scannedTo: null, found: 0, postsJson: "[]",
            fetchedAt: new Date(Date.now() - 3*60*1000), cursor: null,
            scanState: "stopped", repliesCursor: null, repliesScanned: 0,
            repliesState: "pending", postsFrom: null, repliesFrom: null,
            postsTo: null, repliesTo: null,
            lastError: "Queued from a tracking request; the background scan will pick it up.",
            lastTopRefreshAt: null, totalPosts: null,
          });
        } catch { /* a concurrent search queued it first */ }
      }
      const countRows = await db.select({ n: sql<number>`count(*)` })
        .from(schema.trackingRequests);
      ctx.invalidateQueries();
      return { username: handle, trackingCount: Number(countRows[0]?.n ?? 0), already };
    },
  }),

  addCommunityPost: defineAction({
    description: "Adds a post by hand from its public X link only: the author, date, title and metrics are verified from the post before saving, and hand-added posts are listed separately without changing the counted totals.",
    request: z.object({ url: z.string().trim().min(1).max(500) }),
    response: z.object({ ok: z.boolean(), post: addedPost.nullable(), message: z.string().nullable() }),
    async handler(ctx,args) {
      const parsed = parsePostLink(args.url);
      if (!parsed) return { ok: false, post: null,
        message: "That does not look like an X post link." };
      await hydrateListingState(ctx);
      const post = await fetchPostByLink(parsed.handle, parsed.id).catch(()=>null);
      if (!post) return { ok: false, post: null,
        message: "That post could not be read from its public page just now. Nothing was saved; try again in a few minutes." };
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.communityPosts);
      const existing = rows.find(r=>statusId(r.url)===parsed.id);
      const values = { username: post.username, url: post.url, date: post.date,
        title: post.title, views: post.views, likes: post.likes,
        replies: post.replies, reposts: post.reposts };
      if (existing)
        await db.update(schema.communityPosts).set(values)
          .where(eq(schema.communityPosts.id, existing.id));
      else
        await db.insert(schema.communityPosts)
          .values({ ...values, createdAt: Date.now() });
      ctx.invalidateQueries();
      return { ok: true, post: values, message: null };
    },
  }),

  getAddPostState: defineAction({
    description: "Returns the hand-added posts listed separately and how many tracking requests have been saved.",
    request: z.object({}),
    response: z.object({
      communityPosts: z.array(addedPost),
      trackingCount: z.number(),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.communityPosts)
        .orderBy(desc(schema.communityPosts.date), desc(schema.communityPosts.id))
        .limit(200);
      const countRows = await db.select({ n: sql<number>`count(*)` })
        .from(schema.trackingRequests);
      return {
        communityPosts: rows.map(r=>({ username: r.username, url: r.url,
          date: r.date, title: r.title, views: r.views, likes: r.likes,
          replies: r.replies, reposts: r.reposts })),
        trackingCount: Number(countRows[0]?.n ?? 0),
      };
    },
  }),

  getPostDecisions: defineAction({
    description: "Returns the saved Include or Leave out choices for one account's likely TapeOut posts, so they survive reloads and move the leaderboard totals.",
    request: z.object({ username: usernameSchema }),
    response: z.object({
      decisions: z.array(z.object({ url: z.string(), included: z.boolean() })),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const key = args.username.replace(/^@/, "").toLowerCase();
      const rows = await db.select({
          url: schema.postDecisions.url,
          included: schema.postDecisions.included,
        }).from(schema.postDecisions)
        .where(eq(schema.postDecisions.usernameKey, key))
        .orderBy(desc(schema.postDecisions.id)).limit(5000);
      const seen = new Set<string>();
      const decisions: { url: string; included: boolean }[] = [];
      for (const r of rows) {
        const id = statusId(r.url);
        if (seen.has(id)) continue;
        seen.add(id);
        decisions.push({ url: r.url, included: r.included === 1 });
      }
      return { decisions };
    },
  }),

  setPostDecision: defineAction({
    description: "Saves an Include or Leave out choice for one likely TapeOut post; included posts join that account's profile totals, the chart, the share card and the leaderboard.",
    request: z.object({
      username: usernameSchema,
      url: z.string().trim().min(1).max(500),
      included: z.boolean(),
    }),
    response: z.object({ ok: z.boolean(), message: z.string().nullable() }),
    async handler(ctx, args) {
      const parsed = parsePostLink(args.url);
      const key = args.username.replace(/^@/, "").toLowerCase();
      if (!parsed || parsed.handle.toLowerCase() !== key)
        return { ok: false, message: "That post link does not belong to this account." };
      const db = ctx.db<typeof schema>();
      const url = `https://x.com/${parsed.handle}/status/${parsed.id}`;
      await db.insert(schema.postDecisions).values({
        usernameKey: key, url,
        included: args.included ? 1 : 0, createdAt: Date.now(),
      }).onConflictDoUpdate({
        target: [schema.postDecisions.usernameKey, schema.postDecisions.url],
        set: { included: args.included ? 1 : 0, createdAt: Date.now() },
      });
      ctx.invalidateQueries();
      return { ok: true, message: null };
    },
  }),

} satisfies ActionsModule;
