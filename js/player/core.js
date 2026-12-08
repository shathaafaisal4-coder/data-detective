/* ==========================================================================
   DATA DETECTIVE — player core: guest identity, server calls, offline outbox
   --------------------------------------------------------------------------
   • No DOM. Exposes window.DDP. Used by the game (with js/player/hooks.js)
     and by the standalone leaderboard.html.
   • Never touches the game's state. Gameplay never waits for the network:
     events are written to a local outbox first, then sent in order.
   • Local storage keys:
       dd_player_v1  — { mode: null|"joined"|"skipped", nick, preDone, preBd, srv, nc }
       dd_sync_v1    — the outbox (events waiting to reach the server)
       dd_auth_v1    — Supabase session (managed by supabase-js)
   ========================================================================== */
(function () {
  "use strict";
  // restore the game's Math.random right after supabase.js has loaded (see js/player/isolate.js)
  if (window.__ddMR) { Math.random = window.__ddMR; delete window.__ddMR; }
  const R = window.DDRules;
  const cfg = window.DD_SUPABASE || {};
  // safety net: a SECRET key must never be used from a browser. If one is pasted into config.js by
  // mistake, the leaderboard stays off (the game keeps working) and the console says why.
  const secretKey = k => { if (/^sb_secret_/.test(k)) return true; try { return JSON.parse(atob(String(k).split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).role === "service_role"; } catch (e) { return false; } };
  const unsafe = !!(cfg.key && secretKey(cfg.key));
  if (unsafe) console.warn("Data Detective: js/player/config.js contains a SECRET key. It was not used. Remove it, rotate it in Supabase, and use the publishable key.");
  const configured = !unsafe && !!(R && cfg.url && cfg.key && window.supabase && typeof window.supabase.createClient === "function");
  const PK = "dd_player_v1", QK = "dd_sync_v1";

  /* ---------------- storage ---------------- */
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const blank = () => ({ v: 1, mode: null, nick: "", preDone: null, preBd: [], srv: null, nc: {} });
  let P = Object.assign(blank(), read(PK, {}));
  if (!["joined", "skipped", null].includes(P.mode)) P.mode = null;
  if (typeof P.nc !== "object" || !P.nc) P.nc = {};
  let Q = read(QK, []); if (!Array.isArray(Q)) Q = [];
  const saveP = () => write(PK, P), saveQ = () => write(QK, Q);

  const uuid = () => {
    try { if (crypto.randomUUID) return crypto.randomUUID(); } catch (e) { }
    const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    const h = [...b].map(x => x.toString(16).padStart(2, "0")).join("");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  };

  /* ---------------- events for the UI ---------------- */
  const subs = new Set();
  let status = configured ? "idle" : "off";       // off | idle | syncing | offline | error
  const emit = (type, data) => { for (const f of subs) { try { f(type, data); } catch (e) { } } };
  const setStatus = s => { if (s !== status) { status = s; emit("status", s); } };

  /* ---------------- Supabase client ---------------- */
  let sb = null;
  if (configured) {
    try {
      sb = window.supabase.createClient(cfg.url, cfg.key, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "dd_auth_v1",
          storage: { getItem: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, setItem: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } }, removeItem: k => { try { localStorage.removeItem(k); } catch (e) { } } } }
      });
    } catch (e) { sb = null; }
  }

  // classify an error from supabase-js
  function errInfo(error) {
    const msg = (error && (error.message || String(error))) || "unknown";
    const m = msg.match(/dd:([a-z_]+)/);
    if (m) return { kind: "app", code: m[1], msg };
    const code = error && error.code ? String(error.code) : "";
    if (/^(42501|42883|PGRST\d+|401|403)$/.test(code) || /JWT|apikey|Invalid API key/i.test(msg)) return { kind: "config", code: code || "config", msg };
    return { kind: "net", code: "network", msg };
  }
  // every call has a time limit: a stalled connection (common on mobile) must never freeze the
  // outbox. A timed-out call counts as a network failure and is retried later; retrying is safe
  // because completions carry their event id (the database counts each event once).
  const CALL_TIMEOUT = 15000;
  async function call(fn, args) {
    if (!sb) throw { kind: "off", code: "off" };
    let res, t;
    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    try {
      let q = sb.rpc(fn, args || {});
      if (ctrl && typeof q.abortSignal === "function") q = q.abortSignal(ctrl.signal);
      res = await Promise.race([q, new Promise((_, fail) => { t = setTimeout(() => { try { ctrl && ctrl.abort(); } catch (e) { } fail({ kind: "net", code: "timeout", msg: "timeout" }); }, CALL_TIMEOUT); })]);
    } catch (e) { throw e && e.kind ? e : errInfo(e); }
    finally { clearTimeout(t); }
    if (res.error) throw errInfo(res.error);
    return res.data;
  }
  // → the session · null when this browser DEFINITELY has none · undefined when unknown (error,
  // timeout, offline with an expired token). Only null may ever be treated as "identity lost".
  async function session() {
    if (!sb) return null;
    let t;
    try {
      const r = await Promise.race([sb.auth.getSession(), new Promise(ok => { t = setTimeout(() => ok({ timeout: true }), CALL_TIMEOUT); })]);
      if (!r || r.timeout || r.error) return undefined;
      return (r.data && r.data.session) || null;
    } catch (e) { return undefined; }
    finally { clearTimeout(t); }
  }

  /* ---------------- identity ---------------- */
  const gameDone = () => (typeof S !== "undefined" && S && Array.isArray(S.done) ? S.done.slice() : null);
  const gameBadges = () => (typeof S !== "undefined" && S && S.bd ? [...S.bd] : []);

  async function checkNick(raw) {
    const v = R.validateNick(raw);
    if (!v.ok) return { ok: false, reason: v.reason, value: v.value };
    if (!sb) return { ok: true, value: v.value, unverified: true };
    try { const r = await call("check_nickname", { p_nickname: v.value }); return Object.assign({ value: v.value }, r); }
    catch (e) { return { ok: true, value: v.value, unverified: true, error: e.code }; }
  }

  async function join(raw) {
    const v = R.validateNick(raw);
    if (!v.ok) throw { kind: "app", code: "nickname_" + v.reason };
    if (!sb) throw { kind: "off", code: "off" };
    let s = await session();
    if (s === undefined) throw { kind: "net", code: "network", msg: "session unavailable" };   // never create a second identity by accident
    if (!s) {
      let res;
      try { res = await sb.auth.signInAnonymously(); } catch (e) { throw errInfo(e); }
      if (res.error) { const i = errInfo(res.error); if (/anonymous/i.test(i.msg)) i.code = "anon_disabled"; throw i; }
    }
    let prof;
    try { prof = await call("register_player", { p_nickname: v.value }); }
    catch (e) {
      if (e.code !== "already_registered") throw e;
      prof = await call("get_my_profile");             // this browser already had a file: adopt it
    }
    // cases and badges solved before joining are kept for play but never sent (approved rule)
    P.mode = "joined"; P.nick = prof.nickname; P.srv = prof; P.nc = {};
    P.preDone = gameDone(); P.preBd = gameBadges();
    saveP(); emit("profile", prof);
    flush();
    return prof;
  }
  function skip() { if (P.mode !== "joined") { P.mode = "skipped"; saveP(); emit("profile", null); } }
  function rejoinLater() { if (P.mode === "skipped") { P.mode = null; saveP(); } }

  async function refresh() {
    if (P.mode !== "joined" || !sb) return P.srv;
    try { const prof = await call("get_my_profile"); P.srv = prof; P.nick = prof.nickname; saveP(); emit("profile", prof); return prof; }
    catch (e) { if (e.code === "not_registered" || e.code === "not_signed_in") lost(); throw e; }
  }
  function lost() {                                   // the server no longer knows this browser
    P.mode = null; P.srv = null; Q = []; saveQ(); saveP(); emit("lost"); emit("profile", null);
  }
  async function rename(raw) {
    const v = R.validateNick(raw);
    if (!v.ok) throw { kind: "app", code: "nickname_" + v.reason };
    const prof = await call("rename_player", { p_nickname: v.value });
    P.srv = prof; P.nick = prof.nickname; saveP(); emit("profile", prof); return prof;
  }
  async function deleteData() {
    await call("delete_my_data");
    try { await sb.auth.signOut(); } catch (e) { }
    P = blank(); P.mode = "skipped"; Q = []; saveQ(); saveP(); emit("profile", null);
  }

  /* ---------------- outbox ---------------- */
  function enqueue(ev) {
    if (P.mode !== "joined") return;
    ev.id = ev.id || uuid(); ev.ts = Date.now();
    if (ev.t === "bd" && Q.some(x => x.t === "bd")) return flushSoon();   // one pending badge sync is enough
    if (ev.t === "start" && Q.some(x => x.t === "start" && x.c === ev.c)) return flushSoon();   // "opened" is activity only: once per case is enough
    if (ev.t === "done") {
      // the same case solved again while an earlier solve is still waiting (e.g. replays while offline):
      // keep ONE event with the better score. The server keeps only the best score anyway, so the result
      // is identical with fewer calls. Never merge into an event already sent once: the server may have it.
      const w = Q.find(x => x.t === "done" && x.c === ev.c && !x.sent);
      if (w) { w.q = w.q == null ? ev.q : ev.q == null ? w.q : Math.max(w.q, ev.q); saveQ(); return flushSoon(); }
    }
    Q.push(ev); saveQ(); emit("queue", Q.length); flushSoon();
  }
  let timer = null, busy = false, backoff = 0;
  const flushSoon = (ms = 50) => { clearTimeout(timer); timer = setTimeout(flush, ms); };

  async function flush() {
    if (busy || !sb || P.mode !== "joined") return;
    if (!Q.length) { setStatus("idle"); return; }
    if (typeof navigator !== "undefined" && navigator.onLine === false) { setStatus("offline"); return; }
    busy = true; setStatus("syncing");
    try {
      while (Q.length) {
        const ev = Q[0];
        let r;
        if (!ev.sent) { ev.sent = 1; saveQ(); }
        try { r = await send(ev); }
        catch (e) {
          if (e.kind === "net") { backoff = Math.min(60000, backoff ? backoff * 2 : 2000); setStatus("offline"); flushSoon(backoff); return; }
          if (e.code === "not_registered" || e.code === "not_signed_in") { lost(); return; }
          if (e.kind === "config") { setStatus("error"); flushSoon(60000); return; }
          // invalid event (should never happen): drop it so the queue cannot jam
          Q.shift(); saveQ(); continue;
        }
        if (r === "retry") { setStatus("syncing"); flushSoon(21000); return; }
        Q.shift(); saveQ(); emit("queue", Q.length);
      }
      backoff = 0; setStatus("idle");
    } finally { busy = false; }
  }

  async function send(ev) {
    if (ev.t === "start") { await call("record_case_start", { p_case: ev.c }); return "ok"; }
    if (ev.t === "done") {
      const r = await call("record_case_complete", { p_case: ev.c, p_quality: ev.q == null ? null : ev.q, p_event: ev.id });
      if (r && r.ok === false && r.reason === "rate_limited") return "retry";
      if (r && r.ok === false && r.reason === "locked") { P.nc[ev.c] = 1; saveP(); emit("notcounted", ev.c); return "ok"; }
      if (r && r.ok) {
        delete P.nc[ev.c];
        const prof = await call("get_my_profile").catch(() => null);
        if (prof) { P.srv = prof; P.nick = prof.nickname; }
        saveP();
        emit("completed", { c: ev.c, gained: r.gained || 0, points: r.points, first: !!r.first, duplicate: !!r.duplicate, best: r.best_quality });
        emit("profile", P.srv);
        if (!Q.some(x => x.t === "bd")) Q.splice(1, 0, { t: "bd", id: uuid(), ts: Date.now() });   // badges may now be accepted
      }
      return "ok";
    }
    if (ev.t === "bd") {
      const have = new Set((P.srv && P.srv.badges) || []), pre = new Set(P.preBd || []);
      const want = gameBadges().filter(b => R.BADGES.includes(b) && !have.has(b) && !pre.has(b));
      if (!want.length) return "ok";
      const r = await call("record_badges", { p_badges: want });
      if (r && r.badges && P.srv) { const before = new Set(P.srv.badges); P.srv.badges = r.badges; saveP(); const fresh = r.badges.filter(b => !before.has(b)); if (fresh.length) emit("badges", fresh); emit("profile", P.srv); }
      return "ok";
    }
    return "ok";
  }

  if (typeof window !== "undefined") {
    addEventListener("online", () => { backoff = 0; flushSoon(300); });
    addEventListener("offline", () => setStatus("offline"));
    document.addEventListener("visibilitychange", () => { if (!document.hidden) flushSoon(500); });
  }

  /* ---------------- reads ---------------- */
  const leaderboard = (limit, offset, search) => call("get_leaderboard", { p_limit: limit, p_offset: offset, p_search: search || null });
  const standing = () => call("get_my_standing");
  const publicProfile = nick => call("get_public_profile", { p_nickname: nick });

  /* ---------------- start-up ---------------- */
  async function init() {
    if (!sb) return;
    if (P.mode === "joined") {
      const s = await session();
      if (s === null) { lost(); return; }            // signed out for real (e.g. browser data cleared)
      // undefined = could not check (offline, expired token, slow network): keep the player and the outbox
      refresh().catch(() => { });
      flushSoon(800);
    }
  }

  window.DDP = {
    configured, R,
    get state() { return P; }, get queue() { return Q.slice(); }, get status() { return status; },
    on(f) { subs.add(f); return () => subs.delete(f); },
    checkNick, join, skip, rejoinLater, refresh, rename, deleteData,
    enqueue, flush, leaderboard, standing, publicProfile, session, uuid,
    ready: init()
  };
})();
