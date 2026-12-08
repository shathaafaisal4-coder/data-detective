// Database + security tests. Real migration on real Postgres (PGlite), acting as the
// browser roles exactly as Supabase does (anon / authenticated + JWT claims).
// Run: npm run test:db
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import { createDb, newUser, as, rpc, rewindRateLimit } from "./harness.mjs";

const R = createRequire(import.meta.url)("../../js/player/rules.js");
let db;
before(async () => { db = await createDb(); });

const denied = async (p, re = /permission denied/) => {
  await assert.rejects(p, e => (re.test(e.message) ? true : assert.fail("unexpected error: " + e.message)));
};
const ddErr = code => new RegExp("dd:" + code);
async function player(nick) {
  const uid = await newUser(db);
  await rpc(db, uid, "register_player", [nick]);
  return uid;
}
const complete = (uid, c, q, ev = randomUUID()) => rpc(db, uid, "record_case_complete", [c, q, ev]);
async function solve(uid, cases, q = 50) {   // solve a list of cases, skipping the rate limit
  let r;
  for (const c of cases) { await rewindRateLimit(db, uid); r = await complete(uid, c, q); assert.equal(r.ok, true, JSON.stringify(r)); }
  await rewindRateLimit(db, uid);
  return r;
}

/* ------------------------------------------------------------ nicknames -- */
const VECTORS = ["Najm", "  Najm  ", "najm", "Najm 7", "Najm_7", "Najm.7", "Najm7", "نجم", "أمل", "امل", "إيمان", "حمزة", "حمزه",
  "مصطفى", "مصطفي", "مُحمّد", "مـحـمد", "محمد", "محقق٧", "محقق7", "سارة_تحليل", "Ｎａｊｍ", "ﻻعب", "ab", "a_b", "12345", "_najm", "najm_",
  "na__jm", "na _jm", "najm😀", "na‍jm", "x".repeat(21), "x".repeat(20), "ـــا", "   ", "", "admin", "Admin_1", "ADMIN", "Shatha",
  "shatha 2", "Shatha Rose", "شذى", "شذا", "شذى الحجيلي", "مشرف", "الإدارة", "Data Detective", "Detective", "Lina.Data", "ریم", "کریم",
  "سؤال", "سئال", "Kai", "O'Neil", "<b>x</b>", "a\tb c", "Ali Baba"];

test("nickname rules: browser (rules.js) and database agree on every vector", async () => {
  for (const raw of VECTORS) {
    const js = R.validateNick(raw);
    const { rows: [s] } = await db.query("select public.dd_nick_clean($1) c, public.dd_nick_problem(public.dd_nick_clean($1)) p, public.dd_nick_key(public.dd_nick_clean($1)) k", [raw]);
    assert.equal(s.c, js.value, `clean(${JSON.stringify(raw)})`);
    assert.equal(s.p, js.reason, `reason(${JSON.stringify(raw)}) js=${js.reason} sql=${s.p}`);
    if (js.ok) assert.equal(s.k, js.key, `key(${JSON.stringify(raw)})`);
  }
});

test("nickname folding: look-alikes collide, genuinely different names do not", () => {
  const same = [["Najm", "najm"], ["Najm 7", "Najm_7"], ["Najm_7", "Najm.7"], ["أمل", "امل"], ["إيمان", "ايمان"], ["حمزة", "حمزه"],
    ["مصطفى", "مصطفي"], ["مُحمّد", "محمد"], ["مـحـمد", "محمد"], ["محقق٧", "محقق7"], ["Ｎａｊｍ", "Najm"], ["ریم", "ريم"], ["کریم", "كريم"]];
  for (const [a, b] of same) assert.equal(R.validateNick(a).key, R.validateNick(b).key, `${a} ≡ ${b}`);
  const diff = [["Najm7", "Najm_7"], ["سؤال", "سئال"], ["Lina.Data", "LinaData"], ["Kai", "Kaj"], ["ريم", "رنيم"]];
  for (const [a, b] of diff) assert.notEqual(R.validateNick(a).key, R.validateNick(b).key, `${a} ≠ ${b}`);
  // valid real names are not blocked by the reserved list or folding
  for (const ok of ["Shatha Rose", "Detective", "Data Fan", "شذى_ورد", "Najm", "سارة_تحليل", "O_Neil"]) assert.equal(R.validateNick(ok).ok, true, ok);
  for (const bad of ["admin", "Admin_1", "Shatha", "شذى", "شذى الحجيلي", "Data Detective", "مشرف"]) assert.equal(R.validateNick(bad).reason, "reserved", bad);
});

/* --------------------------------------------------- direct table access -- */
test("browser roles cannot read or write any table directly", async () => {
  const a = await player("TableTester");
  for (const t of ["players", "case_progress", "player_badges"]) {
    await denied(as(db, null, `select * from public.${t}`));
    await denied(as(db, a, `select * from public.${t}`));
    await denied(as(db, a, `delete from public.${t}`));
  }
  await denied(as(db, a, "update public.players set points = 2000"));
  await denied(as(db, a, "insert into public.players (id, nickname, nickname_key) values ($1, 'Hacker', 'hacker')", [randomUUID()]));
  await denied(as(db, a, "insert into public.case_progress (player_id, case_index, completions, first_completed_at) values ($1, 9, 1, now())", [a]));
  await denied(as(db, a, "insert into public.player_badges values ($1, 'master', now())", [a]));
  await denied(as(db, a, "select * from auth.users"));
});

test("internal helper functions are not callable from the browser", async () => {
  const a = await player("HelperTester");
  for (const sql of ["select public.dd_player()", "select public.dd_me()", "select public.dd_nick_problem('x')", "select public.dd_prereq(1::smallint)"])
    await denied(as(db, a, sql));
});

test("anonymous visitors (not signed in) can only read the board, check names and view public profiles", async () => {
  await denied(as(db, null, "select public.register_player('Visitor')"));
  await denied(as(db, null, "select public.record_case_complete(0, 100, gen_random_uuid())"));
  await denied(as(db, null, "select public.get_my_profile()"));
  await denied(as(db, null, "select public.delete_my_data()"));
  assert.ok(Array.isArray(await as(db, null, "select * from public.get_leaderboard(5, 0, null)")));
  assert.equal((await rpc(db, null, "check_nickname", ["Visitor"])).ok, true);
});

/* ------------------------------------------------------------- identity -- */
test("registration: validation, uniqueness with folding, one file per user", async () => {
  const a = await newUser(db);
  await assert.rejects(rpc(db, a, "register_player", ["ab"]), ddErr("nickname_short"));
  await assert.rejects(rpc(db, a, "register_player", ["admin"]), ddErr("nickname_reserved"));
  await assert.rejects(rpc(db, a, "register_player", ["<b>x</b>"]), ddErr("nickname_chars"));
  const p = await rpc(db, a, "register_player", ["  حمزة  "]);
  assert.equal(p.nickname, "حمزة"); assert.equal(p.points, 0); assert.equal(p.cases_done, 0);
  assert.equal(p.id, undefined, "profile must not expose the internal id");
  await assert.rejects(rpc(db, a, "register_player", ["Another"]), ddErr("already_registered"));
  const b = await newUser(db);
  await assert.rejects(rpc(db, b, "register_player", ["حمزه"]), ddErr("nickname_taken"));
  const chk = await rpc(db, b, "check_nickname", ["حمزه"]);
  assert.equal(chk.ok, false); assert.equal(chk.reason, "taken"); assert.ok(chk.suggestions.length >= 1);
  for (const s of chk.suggestions) assert.equal((await rpc(db, b, "check_nickname", [s])).ok, true, "suggestion is free: " + s);
});

test("rename: rules apply, cannot take another player's name, at most once per 24 h", async () => {
  const a = await player("RenameA"); await player("RenameB");
  await assert.rejects(rpc(db, a, "rename_player", ["renameb"]), ddErr("nickname_taken"));
  assert.equal((await rpc(db, a, "rename_player", ["RenameA2"])).nickname, "RenameA2");
  await assert.rejects(rpc(db, a, "rename_player", ["RenameA3"]), ddErr("rename_too_soon"));
  const u = await newUser(db);
  await assert.rejects(rpc(db, u, "rename_player", ["Ghost"]), ddErr("not_registered"));
});

/* -------------------------------------------------------------- scoring -- */
test("progress: unlock order enforced, points = 100 + best quality, never twice", async () => {
  const a = await player("Scorer");
  assert.deepEqual(await complete(a, 3, 100), { ok: false, reason: "locked" }, "Level 02 needs Cases 01–03");
  assert.equal((await rpc(db, a, "record_case_start", [5])).reason, "locked");
  let r = await complete(a, 0, 80);
  assert.equal(r.ok, true); assert.equal(r.first, true); assert.equal(r.points, 180); assert.equal(r.gained, 180);
  r = await complete(a, 1, 90);
  assert.equal(r.reason, "rate_limited", "second completion within 20 s is refused");
  await rewindRateLimit(db, a);
  r = await complete(a, 1, null);
  assert.equal(r.points, 280, "no score recorded → completion points only");
  await rewindRateLimit(db, a);
  r = await complete(a, 0, 50);
  assert.equal(r.points, 280, "a worse replay changes nothing"); assert.equal(r.first, false); assert.equal(r.best_quality, 80);
  await rewindRateLimit(db, a);
  r = await complete(a, 0, 95);
  assert.equal(r.points, 295, "a better replay raises only the quality part (+15)"); assert.equal(r.gained, 15);
  const prof = await rpc(db, a, "get_my_profile");
  assert.equal(prof.cases.find(c => c.case === 0).completions, 3);
  assert.equal(prof.cases_done, 2);
});

test("the same completion event sent twice is counted once", async () => {
  const a = await player("Idempotent");
  const ev = randomUUID();
  const r1 = await complete(a, 0, 70, ev);
  const r2 = await complete(a, 0, 70, ev);      // retry after a lost response (no rate-limit wait needed)
  assert.equal(r1.points, 170); assert.equal(r2.duplicate, true); assert.equal(r2.points, 170);
  assert.equal((await rpc(db, a, "get_my_profile")).cases[0].completions, 1);
});

test("arbitrary values are rejected", async () => {
  const a = await player("Cheater");
  await assert.rejects(complete(a, 0, 150), ddErr("bad_quality"));
  await assert.rejects(complete(a, 0, -1), ddErr("bad_quality"));
  await assert.rejects(complete(a, 10, 50), ddErr("bad_case"));
  await assert.rejects(complete(a, -1, 50), ddErr("bad_case"));
  await assert.rejects(rpc(db, a, "record_case_complete", [0, 50, null]), ddErr("bad_event"));
  assert.equal((await rpc(db, a, "get_my_profile")).points, 0);
});

test("maximum is exactly 2000 with a perfect run", async () => {
  const a = await player("Perfect");
  const r = await solve(a, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], 100);
  assert.equal(r.points, 2000); assert.equal(r.cases_done, 10);
  await rewindRateLimit(db, a);
  assert.equal((await complete(a, 9, 100)).points, 2000, "replaying the final case adds nothing");
  const p = await rpc(db, a, "get_my_profile");
  assert.equal(p.levels_done, 8); assert.equal(p.highest_level, 8); assert.equal(p.current_level, 8);
});

test("level figures follow the game's structure (Level 01 = three cases)", async () => {
  const a = await player("Leveller");
  await solve(a, [0, 1]);
  let p = await rpc(db, a, "get_my_profile");
  assert.deepEqual([p.levels_done, p.highest_level, p.current_level], [0, 1, 1]);
  await solve(a, [2]);
  p = await rpc(db, a, "get_my_profile");
  assert.deepEqual([p.levels_done, p.highest_level, p.current_level], [1, 1, 2]);
  await solve(a, [3, 4]);
  p = await rpc(db, a, "get_my_profile");
  assert.deepEqual([p.levels_done, p.highest_level, p.current_level], [3, 3, 4]);
  // and the browser computes the same figures
  const L = R.levels([1, 1, 1, 1, 1, 0, 0, 0, 0, 0]);
  assert.deepEqual([L.levelsDone, L.highest, L.current], [3, 3, 4]);
});

/* --------------------------------------------------------------- badges -- */
test("badges need their related case on the server; unknown ids are ignored", async () => {
  const a = await player("BadgeTester");
  let r = await rpc(db, a, "record_badges", [["master", "eye", "bogus"]]);
  assert.deepEqual(r.badges, [], "nothing completed yet → nothing stored");
  await solve(a, [0]);
  r = await rpc(db, a, "record_badges", [["master", "eye", "conn", "fast", "det", "eye"]]);
  assert.deepEqual(r.badges.sort(), ["conn", "eye", "fast"]);
  await assert.rejects(rpc(db, a, "record_badges", [Array(13).fill("eye")]), ddErr("bad_badges"));
  assert.equal((await rpc(db, a, "get_my_profile")).points, 150, "badges give no points");
});

/* ---------------------------------------------------------- isolation ----- */
test("a player can never change another player's data", async () => {
  const a = await player("VictimA"); const b = await player("AttackerB");
  await solve(a, [0], 60);
  const before = await rpc(db, a, "get_my_profile");
  await solve(b, [0, 1, 2], 100);
  await rpc(db, b, "rename_player", ["AttackerB2"]);
  await rpc(db, b, "delete_my_data");
  const after = await rpc(db, a, "get_my_profile");
  assert.deepEqual(after, before, "A is untouched by everything B did");
  // B's session after deletion has no file any more
  await assert.rejects(rpc(db, b, "get_my_profile"), ddErr("not_registered"));
});

/* ---------------------------------------------------------- leaderboard --- */
test("leaderboard: ranks, tie-breakers, search keeps global rank, no ids, ineligible hidden", async () => {
  const fresh = await createDb(); const save = db; db = fresh;
  try {
    const p1 = await player("Alpha"); const p2 = await player("Bravo"); const p3 = await player("Charlie"); const p4 = await player("Delta");
    await player("NoCases");                          // registered but never solved anything
    await solve(p1, [0, 1], 50);                      // 300
    await solve(p2, [0, 1], 50);                      // 300, reached later than Alpha
    await solve(p3, [0, 1, 2], 0);                    // 300 with 3 cases → beats both on tie-break 2
    await solve(p4, [0], 100);                        // 200
    const rows = await as(db, null, "select * from public.get_leaderboard(25, 0, null)");
    assert.deepEqual(rows.map(r => [Number(r.rank), r.nickname, r.points]),
      [[1, "Charlie", 300], [2, "Alpha", 300], [3, "Bravo", 300], [4, "Delta", 200]]);
    assert.equal(Number(rows[0].total), 4, "players with no solved case are not listed");
    for (const r of rows) assert.deepEqual(Object.keys(r).sort(), ["badges", "cases_done", "highest_level", "is_me", "levels_done", "nickname", "points", "rank", "total"]);
    const me = await as(db, p2, "select * from public.get_leaderboard(25, 0, null)");
    assert.deepEqual(me.filter(r => r.is_me).map(r => r.nickname), ["Bravo"]);
    const s = await as(db, null, "select * from public.get_leaderboard(25, 0, 'brav')");
    assert.equal(s.length, 1); assert.equal(Number(s[0].rank), 3, "search shows the global rank"); assert.equal(Number(s[0].total), 1);
    assert.equal(Number((await rpc(db, p4, "get_my_standing")).rank), 4);
    const pub = await rpc(db, null, "get_public_profile", ["CHARLIE"]);
    assert.equal(pub.nickname, "Charlie"); assert.equal(Number(pub.rank), 1); assert.equal(pub.is_me, false);
    assert.equal(JSON.stringify(pub).includes(p3), false, "public profile does not contain the internal id");
    assert.equal(await rpc(db, null, "get_public_profile", ["Nobody"]), null);
  } finally { db = save; }
});

test("leaderboard pagination returns everyone exactly once, page size capped at 50", async () => {
  const fresh = await createDb(); const save = db; db = fresh;
  try {
    for (let i = 0; i < 62; i++) { const u = await player("Page" + String(i).padStart(2, "0")); await solve(u, [0], i); }
    const seen = []; let off = 0, total;
    for (;;) {
      const page = await as(db, null, "select * from public.get_leaderboard($1, $2, null)", [25, off]);
      if (!page.length) break;
      total = Number(page[0].total); seen.push(...page); off += page.length;
    }
    assert.equal(total, 62); assert.equal(seen.length, 62);
    assert.equal(new Set(seen.map(r => r.nickname)).size, 62);
    for (let i = 1; i < seen.length; i++) assert.ok(Number(seen[i].rank) >= Number(seen[i - 1].rank));
    assert.equal((await as(db, null, "select * from public.get_leaderboard(500, 0, null)")).length, 50);
  } finally { db = save; }
});

test("delete my data removes the player from the board", async () => {
  const a = await player("Leaver"); await solve(a, [0], 10);
  assert.equal((await as(db, null, "select * from public.get_leaderboard(50, 0, 'leaver')")).length, 1);
  await rpc(db, a, "delete_my_data");
  assert.equal((await as(db, null, "select * from public.get_leaderboard(50, 0, 'leaver')")).length, 0);
  assert.equal((await rpc(db, null, "check_nickname", ["Leaver"])).ok, true, "the nickname is free again");
});
