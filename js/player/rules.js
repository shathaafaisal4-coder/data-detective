/* ==========================================================================
   DATA DETECTIVE — player rules (pure logic, no DOM, no network)
   Shared by the browser (window.DDRules) and the Node tests (require()).
   The database enforces the same rules again in
   supabase/migrations/20261208000000_player_experience.sql — the browser
   checks are only for instant feedback; the database checks are the ones
   that count. tests/db/db.test.mjs runs the same vectors through both.
   ========================================================================== */
(function (root) {
  "use strict";

  /* ---------- game structure (from index.html: CASES, LB, RK, isL) ---------- */
  const CASES = 10;                       // case files 0..9
  const LEVELS = 8;                       // Level 01 = cases 0,1,2 · Level k (2..8) = case k+1
  const levelOfCase = c => (c <= 2 ? 1 : c - 1);
  const casesOfLevel = l => (l === 1 ? [0, 1, 2] : [l + 1]);
  // prerequisites, identical to the game's isL() unlock chain
  const prereq = c => (c === 0 ? [] : c === 1 ? [0] : c === 2 ? [1] : c === 3 ? [0, 1, 2] : [c - 1]);
  const unlocked = (done, c) => prereq(c).every(p => !!done[p]);

  /* ---------- scoring (approved 2026-12-08) ---------- */
  const COMPLETE_POINTS = 100;            // once per case file, first solve only
  const MAX_QUALITY = 100;                // + best Investigation Score (0..100)
  const MAX_POINTS = CASES * (COMPLETE_POINTS + MAX_QUALITY); // 2000

  /** Investigation Score of a closed case, 0..100, or null when the case has no skill measures.
   *  Same formula as js/record.js: mean over skills of min(1, gained / max), rounded.
   *  Clamped to 0..100 because the database only accepts that range. */
  function quality(dim) {
    if (!dim || typeof dim !== "object") return null;
    const dv = Object.values(dim).filter(v => Array.isArray(v) && v.length === 2 && Number.isFinite(v[0]) && Number.isFinite(v[1]) && v[1] > 0);
    if (!dv.length) return null;
    const s = Math.round(dv.reduce((a, [g, m]) => a + Math.min(1, g / m), 0) / dv.length * 100);
    return Math.max(0, Math.min(100, s));
  }

  /** points for a set of cases: { [case]: bestQuality|null } for every counted (completed) case */
  function points(best) {
    let p = 0;
    for (const k of Object.keys(best)) p += COMPLETE_POINTS + Math.max(0, Math.min(MAX_QUALITY, best[k] || 0));
    return p;
  }

  /** derived level figures from a done[10] array (0/1 or booleans) */
  function levels(done) {
    const d = i => !!done[i];
    const casesDone = [...Array(CASES).keys()].filter(d).length;
    let levelsDone = 0;
    for (let l = 1; l <= LEVELS; l++) if (casesOfLevel(l).every(d)) levelsDone++;
    let highest = null;                     // highest level with at least one solved case
    for (let l = LEVELS; l >= 1; l--) if (casesOfLevel(l).some(d)) { highest = l; break; }
    let currentCase = null;                 // first unsolved case that is unlocked
    for (let c = 0; c < CASES; c++) if (!d(c) && unlocked(done, c)) { currentCase = c; break; }
    const current = currentCase == null ? (casesDone === CASES ? LEVELS : 1) : levelOfCase(currentCase);
    return { casesDone, levelsDone, highest, current, currentCase, allDone: casesDone === CASES, pct: Math.round(casesDone / CASES * 100) };
  }

  /* ---------- badges (ids from the game's BD table) ---------- */
  const BADGES = ["sharp", "hunter", "pattern", "investigator", "agent", "specialist", "master", "eye", "pat", "det", "fast", "conn"];

  /* ---------- nicknames ---------- */
  const NICK_MIN = 3, NICK_MAX = 20;
  // Allowed: Latin letters, digits, Arabic letters (incl. extended), Arabic-Indic digits,
  // Arabic diacritics and tatweel (decorative, ignored for uniqueness), and the separators space _ . -
  const LETTER = "A-Za-z\\u0621-\\u063A\\u0641-\\u064A\\u0671-\\u06D3";
  const ALLOWED = new RegExp("^[" + LETTER + "0-9\\u0660-\\u0669\\u06F0-\\u06F9\\u064B-\\u065F\\u0670\\u0640 _.\\-]+$");
  const HAS_LETTER = new RegExp("[" + LETTER + "]");
  const SEP = /[ _.\-]/;

  /** Unicode NFKC, collapse whitespace, trim. This is the form that is stored and shown.
   *  NFKC already turns no-break and wide spaces into a plain space; after that only the
   *  ASCII whitespace class is collapsed and only plain spaces are trimmed, exactly like
   *  the database (regexp \s + btrim), so browser and server always agree. */
  function clean(raw) {
    return String(raw == null ? "" : raw).normalize("NFKC").replace(/[ \t\n\r\f\v]+/g, " ").replace(/^ +| +$/g, "");
  }

  /** Uniqueness key. Two nicknames with the same key cannot both exist.
   *  Folds ONLY differences that look or read the same:
   *   - upper/lower case (Najm = najm)
   *   - Arabic diacritics and tatweel are ignored (مُحمّد = محمد, مـحـمد = محمد)
   *   - hamza forms of alef (أ إ آ ٱ → ا), alef maqsura (ى → ي), taa marbuta (ة → ه)
   *   - Persian yeh / keheh (ی → ي, ک → ك)
   *   - Arabic-Indic digits → 0-9 (٧ = 7)
   *   - the separators space _ . - count as the same separator (Najm 7 = Najm_7 = Najm.7)
   *  Everything else stays distinct (ؤ, ئ, different letters, Najm7 vs Najm_7). */
  function key(cleaned) {
    return String(cleaned).toLowerCase()
      .replace(/[ً-ٰٟـ]/g, "")
      .replace(/[آأإٱ]/g, "ا")
      .replace(/ى/g, "ي").replace(/ی/g, "ي")
      .replace(/ة/g, "ه").replace(/ک/g, "ك")
      .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x0660))
      .replace(/[۰-۹]/g, d => String(d.charCodeAt(0) - 0x06F0))
      .replace(/[ _.\-]/g, "_");
  }

  // Reserved (compared after key(), with separators and digits removed): staff words and the creator's name.
  const RESERVED = ["admin", "administrator", "moderator", "support", "system", "official", "staff",
    "datadetective", "shatha", "shathafaisal", "shathaalhujaili", "alhujaili", "shathafaisalalhujaili",
    "شذي", "شذا", "الحجيلي", "شذيالحجيلي", "شذيفيصل", "ادمن", "مشرف", "الاداره", "الدعم", "الدعمالفني", "محققالبيانات", "مسؤول"];
  const reservedStem = k => k.replace(/[_0-9]/g, "");

  /** → { ok, value (cleaned), key, reason } ; reason ∈ empty|short|long|chars|letter|sep|reserved */
  function validateNick(raw) {
    const v = clean(raw);
    const r = reason => ({ ok: false, value: v, key: null, reason });
    if (!v) return r("empty");
    const n = [...v].length;
    if (n > NICK_MAX) return r("long");
    if (!ALLOWED.test(v)) return r("chars");
    if (!HAS_LETTER.test(v)) return r("letter");
    if (SEP.test(v[0]) || SEP.test(v[v.length - 1]) || /[ _.\-]{2}/.test(v)) return r("sep");
    const k = key(v);
    if (n < NICK_MIN || [...k].length < NICK_MIN) return r("short");
    if (RESERVED.includes(reservedStem(k))) return r("reserved");
    return { ok: true, value: v, key: k, reason: null };
  }

  const api = { CASES, LEVELS, levelOfCase, casesOfLevel, prereq, unlocked, COMPLETE_POINTS, MAX_QUALITY, MAX_POINTS,
    quality, points, levels, BADGES, NICK_MIN, NICK_MAX, clean, key, validateNick, RESERVED };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.DDRules = api;
})(typeof window !== "undefined" ? window : globalThis);
