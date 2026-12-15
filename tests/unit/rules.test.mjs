// Unit tests for js/player/rules.js (pure logic) — and cross-checks against the GAME ITSELF:
// the unlock chain, the level names and the badge list are read from index.html and
// js/record.js, so the player layer can never drift away from the real game.
// Run: npm run test:unit
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const R = createRequire(import.meta.url)(join(root, "js", "player", "rules.js"));
const html = readFileSync(join(root, "index.html"), "utf8");
const recordJs = readFileSync(join(root, "js", "record.js"), "utf8");

// the game's own isL / LB / BD, evaluated from its source with a stand-in S
const m = html.match(/const LB=(.*?),UNLOCK_ALL=false,isL=(.*?);/);
const LB = new Function("return " + m[1])();
const gameLocked = (done, i) => {
  const S = { done, unl: done[1] && done[0] ? 3 : done[0] ? 2 : 1 };   // S.unl as the game's LOAD() computes it
  return new Function("S", "UNLOCK_ALL", "return (" + m[2] + ")")(S, false)(i);
};
const BD = new Function("return " + html.match(/const BD=(\{.*?\]\});/)[1])();
const allDone = n => [...Array(2 ** n).keys()].map(b => [...Array(n)].map((_, i) => (b >> i) & 1));
// the game's LOAD() keeps only chain-consistent progress (a case counts only if the one before it does)
const normalise = d => { const n = d.slice(); n[1] = n[1] && n[0] ? 1 : 0; n[2] = n[2] && n[1] ? 1 : 0; n[3] = n[3] && n[2] ? 1 : 0; for (let i = 4; i < 10; i++) n[i] = n[i] && n[i - 1] ? 1 : 0; return n; };
const reachable = allDone(10).filter(d => d.join("") === normalise(d).join(""));

test("unlock chain is identical to the game's isL() in every progress state the game can be in", () => {
  assert.equal(reachable.length, 11, "0..10 cases solved in order");
  for (const done of reachable) for (let c = 0; c < 10; c++)
    assert.equal(R.unlocked(done, c), !gameLocked(done, c), `case ${c} done=${done.join("")}`);
});

test("level grouping matches the game's level labels (LB)", () => {
  for (let c = 0; c < 10; c++) {
    const lvl = R.levelOfCase(c);
    assert.match(LB(c), new RegExp("LEVEL 0" + lvl + "\\b"), `case ${c}`);
    assert.ok(R.casesOfLevel(lvl).includes(c));
  }
  assert.deepEqual(R.casesOfLevel(1), [0, 1, 2]);
  assert.deepEqual([2, 3, 4, 5, 6, 7, 8].map(R.casesOfLevel), [[3], [4], [5], [6], [7], [8], [9]]);
  assert.equal(R.LEVELS, 8); assert.equal(R.CASES, 10);
});

// the game's own rank(), evaluated from its source line with a stand-in S
const rankLine = html.split("\n").find(l => l.startsWith("const RK="));
const gameRank = done => new Function("S", rankLine.replace(/^const /, "let ") + "; return rank();")({ done });
const viewsJs = readFileSync(join(root, "js", "player", "views.js"), "utf8");
const RANK_T = new Function("return " + viewsJs.match(/const RANK_T = (\[[\s\S]*?\]\]);/)[1])();

test("rank is earned on level completion: none before Level 01, MASTER only after Level 08", () => {
  const RK = new Function("return " + rankLine.match(/^const RK=(\[.*?\])/)[1])();
  assert.equal(RK.length, 8);
  // every reachable progress state (cases solved in order)
  for (const done of reachable) {
    const levelsDone = [...Array(8).keys()].filter(l => R.casesOfLevel(l + 1).every(c => done[c])).length;
    assert.equal(gameRank(done), levelsDone ? RK[levelsDone - 1] : "NO RANK YET", `done=${done.join("")}`);
    assert.equal(R.levels(done).levelsDone, levelsDone);
  }
  const upTo = k => [...Array(10)].map((_, i) => (i < k ? 1 : 0));
  assert.equal(gameRank(upTo(2)), "NO RANK YET", "Cases 01–02 only: Level 01 not complete");
  assert.equal(gameRank(upTo(3)), "DATA ROOKIE", "Level 01 complete");
  assert.equal(gameRank(upTo(9)), "CASE SPECIALIST", "Level 07 complete: not Master yet");
  assert.equal(gameRank(upTo(10)), "MASTER DATA DETECTIVE", "Level 08 complete");
  // the Journey's rank per level (views.js rankTitle) names the same rank in the same order
  assert.deepEqual(RANK_T.map(r => r[0]), RK);
});

test("badge ids are exactly the game's BD table", () => {
  assert.deepEqual([...R.BADGES].sort(), Object.keys(BD).sort());
});

test("Investigation Score uses the same formula as js/record.js", () => {
  assert.match(recordJs, /Math\.round\(dv\.reduce\(\(a, \[g, m\]\) => a \+ Math\.min\(1, g \/ m\), 0\) \/ dv\.length \* 100\)/,
    "record.js formula changed: update rules.quality() and the documentation");
  assert.equal(R.quality({ a: [2, 2], b: [1, 2] }), 75);           // (1 + 0.5) / 2
  assert.equal(R.quality({ a: [3, 2] }), 100);                      // capped at 1 per skill
  assert.equal(R.quality({ a: [0, 4], b: [1, 3], c: [2, 2] }), 44); // (0 + .333 + 1) / 3 = 44.4
  assert.equal(R.quality({ a: [1, 3] }), 33);
  assert.equal(R.quality({}), null);
  assert.equal(R.quality(null), null);
  assert.equal(R.quality({ a: [1, 0] }), null, "a skill with max 0 is ignored");
  assert.equal(R.quality({ a: [-5, 2] }), 0, "never below 0");
  assert.equal(R.quality({ a: "x", b: [1, 1] }), 100, "malformed entries are ignored");
});

test("points: 100 per solved case + best Investigation Score, maximum 2000", () => {
  assert.equal(R.MAX_POINTS, 2000);
  assert.equal(R.points({}), 0);
  assert.equal(R.points({ 0: 80 }), 180);
  assert.equal(R.points({ 0: 80, 1: 100, 2: 100 }), 580);
  assert.equal(R.points({ 3: null }), 100, "a case without skill measures still gives the 100 completion points");
  assert.equal(R.points({ 0: 999 }), 200, "quality is capped at 100");
  assert.equal(R.points(Object.fromEntries([...Array(10)].map((_, i) => [i, 100]))), 2000);
});

test("level figures for typical progress states", () => {
  const L = d => R.levels(d);
  assert.deepEqual(L([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), { casesDone: 0, levelsDone: 0, highest: null, current: 1, currentCase: 0, allDone: false, pct: 0 });
  assert.deepEqual(L([1, 1, 0, 0, 0, 0, 0, 0, 0, 0]), { casesDone: 2, levelsDone: 0, highest: 1, current: 1, currentCase: 2, allDone: false, pct: 20 });
  assert.deepEqual(L([1, 1, 1, 0, 0, 0, 0, 0, 0, 0]), { casesDone: 3, levelsDone: 1, highest: 1, current: 2, currentCase: 3, allDone: false, pct: 30 });
  assert.deepEqual(L([1, 1, 1, 1, 1, 1, 1, 1, 1, 0]), { casesDone: 9, levelsDone: 7, highest: 7, current: 8, currentCase: 9, allDone: false, pct: 90 });
  assert.deepEqual(L([1, 1, 1, 1, 1, 1, 1, 1, 1, 1]), { casesDone: 10, levelsDone: 8, highest: 8, current: 8, currentCase: null, allDone: true, pct: 100 });
  // a case counted on the server without its prerequisites (pre-join progress): the next case is the first unlocked unsolved one
  assert.equal(L([0, 0, 0, 1, 0, 0, 0, 0, 0, 0]).currentCase, 0);
});

test("nicknames: valid Arabic and English names are accepted as typed", () => {
  for (const n of ["Najm", "نجم", "محقق_النجوم", "Data.Scout7", "Detective_Fan", "سارة-٢", "Najm 7", "أحمد", "مُحمّد", "Ana", "علي", "Zed", "ليلى"]) {
    const v = R.validateNick(n);
    assert.equal(v.ok, true, `${n} → ${v.reason}`);
    assert.equal(v.value, n.normalize("NFKC"));
  }
  assert.equal(R.validateNick("  Najm   Data  ").value, "Najm Data", "spaces are tidied, not rejected");
  assert.equal(R.validateNick("Ｎａｊｍ").value, "Najm", "full-width letters become normal letters");
});

test("nicknames: each rejection reason", () => {
  const why = n => R.validateNick(n).reason;
  assert.equal(why(""), "empty"); assert.equal(why("   "), "empty");
  assert.equal(why("ab"), "short"); assert.equal(why("ـنـ"), "short", "tatweel does not count towards the length");
  assert.equal(why("a".repeat(21)), "long"); assert.equal(R.validateNick("a".repeat(20)).ok, true);
  assert.equal(why("Najm!"), "chars"); assert.equal(why("<b>x</b>"), "chars"); assert.equal(why("😀😀😀"), "chars");
  assert.equal(why("12345"), "letter"); assert.equal(why("١٢٣"), "letter");
  assert.equal(why("_Najm"), "sep"); assert.equal(why("Najm."), "sep"); assert.equal(why("Na__jm"), "sep");
  assert.equal(why("Admin"), "reserved"); assert.equal(why("محقق_البيانات"), "reserved", "the game's own name"); assert.equal(why("admin_7"), "reserved"); assert.equal(why("ادمن"), "reserved"); assert.equal(why("شذى"), "reserved");
  assert.equal(R.validateNick("Administrative").ok, true, "reserved words match whole names only, not parts");
  assert.equal(R.validateNick("Supporter").ok, true);
});

test("nicknames: uniqueness folds only look-alikes, keeps real differences", () => {
  const same = (a, b) => assert.equal(R.validateNick(a).key, R.validateNick(b).key, `${a} = ${b}`);
  const diff = (a, b) => assert.notEqual(R.validateNick(a).key, R.validateNick(b).key, `${a} ≠ ${b}`);
  same("Najm", "NAJM"); same("أحمد", "احمد"); same("إسراء", "اسراء"); same("مُحمّد", "محمد"); same("مـحـمـد", "محمد");
  same("ليلى", "ليلي"); same("فاطمة", "فاطمه"); same("Najm 7", "Najm_7"); same("Najm.7", "Najm-7"); same("نجم٧", "نجم7");
  diff("Najm7", "Najm_7"); diff("سؤال", "سءال"); diff("Najm", "Najim"); diff("نجم", "نجوم"); diff("علي", "عالي");
});
