// LIVE security check against the REAL Supabase project, using ONLY what a browser has:
// the project URL and the publishable (anon) key from js/player/config.js.
// It plays the attacker: reads and writes the tables directly, calls internal helpers, sends
// impossible scores, skips locked cases, replays events, floods completions.
//
// It creates TWO throw-away anonymous players ("zzlive_…"), and deletes their game data at
// the end (delete_my_data). Their anonymous sign-in accounts stay in Authentication → Users
// (only the dashboard can remove those); they hold no name, email or game data.
//
// Run ONLY when asked and with the owner's approval:   npm run test:live -- --yes
// Nothing here needs, reads or accepts a secret / service_role key.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const cfgSrc = readFileSync(join(root, "js", "player", "config.js"), "utf8");
const url = process.env.DD_URL || (cfgSrc.match(/url\s*:\s*"([^"]*)"/) || [])[1];
const key = process.env.DD_KEY || (cfgSrc.match(/key\s*:\s*"([^"]*)"/) || [])[1];

if (!url || !key) { console.log("Not configured: js/player/config.js has no url/key yet. Nothing was run."); process.exit(2); }
if (/service_role|sb_secret_/.test(key) || (() => { try { return JSON.parse(Buffer.from(key.split(".")[1], "base64url")).role === "service_role"; } catch { return false; } })()) {
  console.log("STOP: the key in config.js is a SECRET / service_role key. Remove it from the file now and rotate it in the dashboard. Nothing was run."); process.exit(3);
}
if (!process.argv.includes("--yes")) { console.log(`This writes two throw-away players to ${url} and removes their data afterwards.\nRun again with --yes to proceed.`); process.exit(2); }

const opts = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
const anon = createClient(url, key, opts);
let pass = 0, fail = 0;
const ok = (cond, what, extra = "") => { cond ? pass++ : fail++; console.log(`${cond ? "ok  " : "FAIL"} ${what}${!cond && extra ? "  → " + extra : ""}`); };
const denied = async (what, p) => { const { data, error } = await p; const blocked = !!error || (Array.isArray(data) && data.length === 0); ok(blocked, what, JSON.stringify(error || data).slice(0, 200)); };
const code = e => ((e && e.message) || "").match(/dd:([a-z_]+)/)?.[1];

async function guest(nick) {
  const c = createClient(url, key, opts);
  const { error } = await c.auth.signInAnonymously();
  if (error) throw new Error("anonymous sign-in failed (is it enabled in Authentication → Sign In / Providers?): " + error.message);
  const r = await c.rpc("register_player", { p_nickname: nick });
  if (r.error) throw new Error("register_player failed: " + r.error.message);
  return c;
}

const tag = Date.now().toString(36).slice(-6), nickA = "zzlive_a" + tag, nickB = "zzlive_b" + tag;
let A, B;
try {
  console.log(`\nLive check on ${url}\n`);
  // ---------- visitors without a session
  for (const t of ["players", "case_progress", "player_badges"]) {
    await denied(`visitor cannot read ${t}`, anon.from(t).select("*").limit(1));
    await denied(`visitor cannot insert into ${t}`, anon.from(t).insert({}).select());
  }
  await denied("visitor cannot register", anon.rpc("register_player", { p_nickname: "zzlive_x" + tag }));
  await denied("visitor cannot record a case", anon.rpc("record_case_complete", { p_case: 0, p_quality: 100, p_event: randomUUID() }));
  const lb0 = await anon.rpc("get_leaderboard", { p_limit: 5, p_offset: 0, p_search: null });
  ok(!lb0.error, "visitor can read the public leaderboard", lb0.error?.message);
  ok(!lb0.error && (lb0.data || []).every(r => !("id" in r) && !("player_id" in r)), "leaderboard rows carry no ids");

  // ---------- two signed-in players
  A = await guest(nickA); B = await guest(nickB);
  ok(true, "two anonymous players registered");
  for (const t of ["players", "case_progress", "player_badges"]) {
    await denied(`player cannot read ${t} directly`, A.from(t).select("*").limit(1));
    await denied(`player cannot update ${t} directly`, A.from(t).update({ points: 2000 }).neq("points", -1).select());
    await denied(`player cannot delete from ${t} directly`, A.from(t).delete().neq("points", -1).select());
  }
  for (const f of ["dd_nick_key", "dd_player", "dd_me", "dd_prereq"])
    await denied(`internal helper ${f} is not callable`, A.rpc(f, f === "dd_nick_key" ? { cleaned: "x" } : f === "dd_prereq" ? { c: 3 } : {}));

  const taken = await B.rpc("rename_player", { p_nickname: nickA.toUpperCase() });
  ok(code(taken.error) === "nickname_taken" || code(taken.error) === "rename_too_soon", "a taken nickname (other letter case) is refused", taken.error?.message);

  const bad = async (what, args, want) => { const r = await A.rpc("record_case_complete", args); ok(code(r.error) === want || r.data?.reason === want, what, JSON.stringify(r.error?.message || r.data)); };
  await bad("quality above 100 is refused", { p_case: 0, p_quality: 101, p_event: randomUUID() }, "bad_quality");
  await bad("negative quality is refused", { p_case: 0, p_quality: -1, p_event: randomUUID() }, "bad_quality");
  await bad("case 10 does not exist", { p_case: 10, p_quality: 50, p_event: randomUUID() }, "bad_case");
  await bad("a locked case cannot be completed (Level 08 first)", { p_case: 9, p_quality: 100, p_event: randomUUID() }, "locked");

  const ev = randomUUID();
  const c0 = await A.rpc("record_case_complete", { p_case: 0, p_quality: 80, p_event: ev });
  ok(c0.data?.ok === true && c0.data.points === 180, "case 01 solved: 100 + 80 = 180 points", JSON.stringify(c0.error?.message || c0.data));
  const dup = await A.rpc("record_case_complete", { p_case: 0, p_quality: 80, p_event: ev });
  ok(dup.data?.duplicate === true && dup.data.points === 180, "the same completion sent twice counts once", JSON.stringify(dup.data));
  const fast = await A.rpc("record_case_complete", { p_case: 1, p_quality: 100, p_event: randomUUID() });
  ok(fast.data?.reason === "rate_limited", "a second completion within 20 s is refused", JSON.stringify(fast.data));
  const bd = await A.rpc("record_badges", { p_badges: ["master", "specialist"] });
  ok(!bd.error && !(JSON.stringify(bd.data) || "").includes("master"), "badges whose cases are not solved are ignored", JSON.stringify(bd.error?.message || bd.data));

  const pb = await anon.rpc("get_public_profile", { p_nickname: nickA });
  ok(!pb.error && pb.data && pb.data.points === 180 && !("id" in pb.data), "public profile shows the real points and no id", JSON.stringify(pb.error?.message || pb.data).slice(0, 200));
  const sB = await B.rpc("get_my_profile");
  ok(!sB.error && sB.data?.points === 0, "player B is untouched by player A", JSON.stringify(sB.error?.message || sB.data).slice(0, 200));
  const sr = await anon.rpc("get_leaderboard", { p_limit: 5, p_offset: 0, p_search: nickA });
  ok(!sr.error && sr.data?.[0]?.nickname === nickA && sr.data[0].is_me === false, "search finds the player with is_me = false for a visitor", JSON.stringify(sr.error?.message || sr.data).slice(0, 200));
} catch (e) {
  fail++; console.log("FAIL " + e.message);
} finally {
  for (const [c, n] of [[A, nickA], [B, nickB]]) if (c) {
    const d = await c.rpc("delete_my_data");
    console.log(d.error ? `WARN could not delete ${n}: ${d.error.message}` : `cleanup: ${n} deleted`);
    await c.auth.signOut();
  }
}
console.log(`\nlive: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
