// End-to-end browser tests: the real game + the player layer in headless Chrome, talking to
// a local Supabase stand-in that runs the REAL migration (tests/support/mock-supabase.mjs).
// Run: npm run test:e2e        Screenshots: tests/output/
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { startMock } from "../support/mock-supabase.mjs";
import { launch, sleep } from "../support/cdp.mjs";

const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "output");
mkdirSync(OUT, { recursive: true });
const UI = `document.querySelector('.ddp-ui')?.shadowRoot`;
const ov = `${UI}?.querySelector('.ov')`;
let off, on, A, B2;                       // servers; browser A (main player), B2 (second player)

before(async () => { off = await startMock({ configured: false }); on = await startMock({ configured: true }); });
after(async () => { for (const p of [A, B2]) p && await p.close(); await off.close(); await on.close(); });

const noErrors = (p, what) => assert.deepEqual(p.errors, [], what + ": page errors " + JSON.stringify(p.errors));
const overlayText = p => p.eval(`${ov}?.innerText || ''`);
const click = (p, sel, root = UI) => p.eval(`(()=>{const e=${root}.querySelector(${JSON.stringify(sel)}); if(!e) throw new Error('missing ${sel.replace(/'/g, "")}'); e.click(); return true})()`);
const sideClick = (p, v) => p.eval(`document.querySelector('.ddp-side').shadowRoot.querySelector('[data-go="${v}"]').click()`);
const uidOf = async (srv, nick) => (await srv.db.query("select id from public.players where nickname = $1", [nick])).rows[0]?.id;
const rewind = (srv) => srv.db.query("update public.players set last_complete_at = last_complete_at - interval '1 minute'");

// Solves Case 02 (n=1) or Case 03 (n=2) through the game's own functions — the same calls its
// buttons make: open the evidence, pick the right answer and reason, confirm, continue.
const SOLVE = n => `(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  start(${n}); next();
  if(${n}===1){ op(0); C.xd=1; showQ(); }
  const play=C;
  for(let guard=0; guard<12 && C===play && C.qi<C.qs.length; guard++){
    const q=C.qs[C.qi]; pick(q.k); await wait(30);
    const rs=document.querySelector('#rs'); if(rs&&q.r){ rs.value=String(q.rk); }
    sub(); await wait(30); C.qi++; next(); await wait(30);
  }
  return S.done[${n}]===1 && C.qi>=C.qs.length;
})()`;

/* ===================================================== offline / not configured */
test("not configured: the game runs exactly as before, new screens degrade honestly", async () => {
  const p = await launch();
  try {
    await p.size(1366, 900);
    await p.goto(off.url + "/index.html", 6500);
    assert.equal(await p.eval(`!!(${ov}) && !${ov}.hidden`), false, "no entry screen when the leaderboard is not connected");
    assert.equal(await p.eval(`document.querySelectorAll('#nav button').length`), 10);
    assert.match(await p.eval(`document.querySelector('.ddp-chip').shadowRoot.textContent`), /Journey/);
    await sideClick(p, "journey"); await sleep(600);
    const t = await overlayText(p);
    assert.match(t, /YOUR PATH TO MASTER DATA DETECTIVE/i); assert.match(t, /Data Crime Scene/); assert.match(t, /Points: offline/);
    assert.equal(await p.eval(`${ov}.querySelectorAll('.st').length`), 8, "eight level stations");
    assert.equal(await p.eval(`${ov}.querySelectorAll('.st.cur').length`), 1);
    assert.equal(await p.eval(`document.querySelector('.app').hasAttribute('inert')`), true, "game is inert behind the panel");
    await click(p, '[data-v="board"]'); await sleep(400);
    assert.match(await overlayText(p), /being set up/i);
    await click(p, '[data-v="profile"]'); await sleep(400);
    assert.match(await overlayText(p), /Guest detective/);
    await p.shotPanel(join(OUT, "offline-profile-en.png"), ov);
    await click(p, '[data-act="close"]'); await sleep(200);
    assert.equal(await p.eval(`document.querySelector('.app').hasAttribute('inert')`), false);
    // Arabic
    await p.goto(off.url + "/index.html#ar", 3000);
    await sideClick(p, "journey"); await sleep(600);
    assert.equal(await p.eval(`document.querySelector('.ddp-ui').getAttribute('dir')`), "rtl");
    assert.match(await overlayText(p), /طريقك إلى رتبة كبير محققي البيانات/);
    assert.match(await overlayText(p), /مسرح جريمة البيانات/);
    await p.shotPanel(join(OUT, "offline-journey-ar.png"), ov);
    noErrors(p, "offline mode");
  } finally { await p.close(); }
});

/* ===================================================== entry */
test("entry: appears after the opening, validates nicknames, joins as a guest", async () => {
  A = await launch(); const p = A;
  await p.size(1366, 900);
  await p.goto(on.url + "/index.html", 500);
  await p.waitFor(`!!${UI}?.querySelector('#ddp-nick')`, 20000);
  await p.shot(join(OUT, "entry-en.png"));
  const hint = () => p.eval(`${UI}.querySelector('[data-hint]').textContent.trim()`);
  const goDisabled = () => p.eval(`${UI}.querySelector('[data-go]').disabled`);
  const typeNick = async v => { await p.eval(`(()=>{const i=${UI}.querySelector('#ddp-nick'); i.value=''; i.focus(); i.dispatchEvent(new Event('input',{bubbles:true,composed:true}))})()`); await p.type(v); await sleep(700); };
  await typeNick("ab"); assert.match(await hint(), /At least 3/); assert.equal(await goDisabled(), true);
  await typeNick("admin"); assert.match(await hint(), /reserved/);
  await typeNick("na__jm"); assert.match(await hint(), /twice in a row/);
  await typeNick("Najm"); assert.match(await hint(), /Available/);
  assert.equal(await goDisabled(), true, "privacy box must be ticked");
  await click(p, "[data-agree]"); await sleep(100);
  assert.equal(await goDisabled(), false);
  await click(p, "[data-go]");
  await p.waitFor(`DDP.state.mode==='joined'`, 10000);
  await sleep(500);
  assert.equal(await p.eval(`${ov}.hidden`), true, "entry closes");
  assert.match(await p.eval(`document.querySelector('.ddp-chip').shadowRoot.textContent`), /Najm/);
  assert.ok(await uidOf(on, "Najm"), "player row exists on the server");
  assert.equal(await p.eval(`Object.keys(localStorage).some(k=>/dd_auth_v1/.test(k))`), true, "session persisted in this browser");
  noErrors(p, "entry");
});

test("entry: a taken nickname (also with folded letters) is refused with free suggestions", async () => {
  B2 = await launch(); const p = B2;
  await p.size(390, 844);
  await p.goto(on.url + "/index.html#ar", 500);
  await p.waitFor(`!!${UI}?.querySelector('#ddp-nick')`, 20000);
  await p.eval(`${UI}.querySelector('#ddp-nick').focus()`); await p.type("NAJM"); await sleep(900);
  assert.match(await p.eval(`${UI}.querySelector('[data-hint]').textContent`), /مستخدم/);
  const sugg = await p.eval(`[...${UI}.querySelectorAll('[data-sugg] button')].map(b=>b.textContent)`);
  assert.ok(sugg.length >= 1, "suggestions offered");
  await p.shot(join(OUT, "entry-taken-ar-390.png"));
  await click(p, "[data-sugg] button"); await sleep(900);
  assert.match(await p.eval(`${UI}.querySelector('[data-hint]').textContent`), /متاح/);
  await click(p, "[data-agree]"); await click(p, "[data-go]");
  await p.waitFor(`DDP.state.mode==='joined'`, 10000);
  assert.equal(await p.eval(`DDP.state.nick`), sugg[0]);
  noErrors(p, "taken name");
});

/* ===================================================== real game events → server */
test("solving a case in the game records it once: 100 + best score, never twice", async () => {
  const p = A, uid = await uidOf(on, "Najm");
  // test setup: this player already solved Case 01 under their nickname (recorded through the real function)
  await on.db.transaction(async tx => { await tx.query("set local role authenticated"); await tx.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify({ sub: uid, role: "authenticated" })]); await tx.query("select public.record_case_complete(0, 80, $1)", [randomUUID()]); });
  await rewind(on);
  await p.eval(`S.done[0]=1; S.unl=2; SAVE(); nav(); DDP.refresh()`);
  assert.equal(await p.eval(SOLVE(1)), true, "Case 02 solved through the game");
  const q = await p.eval(`DDRules.quality(C.dim)`);
  assert.ok(q >= 0 && q <= 100);
  await p.waitFor(`DDP.queue.length===0 && DDP.state.srv && DDP.state.srv.cases_done===2`, 10000);
  assert.equal(await p.eval(`DDP.state.srv.points`), 180 + 100 + q, "points = 180 (Case 01) + 100 + score");
  assert.match(await p.eval(`${UI}.querySelector('.toast').textContent`), /saved to the leaderboard/, "points message shown first");
  if (await p.eval(`DDP.state.srv.badges.length`)) await p.waitFor(`/New badge/.test(${UI}.querySelector('.toast').textContent)`, 6000);
  await p.shot(join(OUT, "toast-points-en.png"));
  // replay the same case: completion points are not added again
  await rewind(on);
  assert.equal(await p.eval(SOLVE(1)), true);
  await p.waitFor(`DDP.queue.length===0`, 10000); await sleep(400);
  assert.equal(await p.eval(`DDP.state.srv.points`), 180 + 100 + q, "replay adds nothing (same or lower score)");
  const c = (await on.db.query("select completions from public.case_progress cp join public.players p on p.id=cp.player_id where p.nickname='Najm' and case_index=1")).rows[0];
  assert.equal(c.completions, 2, "the replay itself is recorded");
  noErrors(p, "completion");
});

test("offline: a case solved without network is kept and sent when back online", async () => {
  const p = A;
  await rewind(on);
  await p.offline(true);
  await p.eval(`dispatchEvent(new Event('offline'))`);
  assert.equal(await p.eval(SOLVE(2)), true, "Case 03 solved while offline");
  await sleep(800);
  assert.ok(await p.eval(`DDP.queue.some(e=>e.t==='done'&&e.c===2)`), "event waiting in the outbox");
  assert.equal(await p.eval(`JSON.parse(localStorage.getItem('dd_sync_v1')).some(e=>e.c===2)`), true, "outbox survives a reload");
  assert.equal(await p.eval(`DDP.status`), "offline");
  await sideClick(p, "journey"); await sleep(700);
  assert.match(await overlayText(p), /offline/i);
  await p.shotPanel(join(OUT, "journey-offline-sync-en.png"), ov);
  await p.offline(false);
  await p.eval(`dispatchEvent(new Event('online'))`);
  await p.waitFor(`DDP.queue.length===0 && DDP.state.srv.cases_done===3`, 15000);
  await sleep(600);
  assert.match(await overlayText(p), /Saved to the leaderboard/);
  assert.equal(await p.eval(`${ov}.querySelectorAll('.st.done').length`), 1, "Level 01 complete on the journey");
  assert.match(await overlayText(p), /Continue · Level 02/);
  await p.shotPanel(join(OUT, "journey-en-1366.png"), ov);
  noErrors(p, "offline sync");
});

/* ===================================================== leaderboard */
test("leaderboard: podium, my position, search with global rank, public profile, paging", async () => {
  const p = A;
  // test database only: 60 more players with real recorded completions
  for (let i = 0; i < 60; i++) {
    const u = randomUUID(); await on.db.query("insert into auth.users(id) values ($1)", [u]);
    await on.db.transaction(async tx => { await tx.query("set local role authenticated"); await tx.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify({ sub: u, role: "authenticated" })]);
      await tx.query("select public.register_player($1)", ["Tester_" + String(i).padStart(2, "0")]); await tx.query("select public.record_case_complete(0, $1, $2)", [i, randomUUID()]); });
  }
  await click(p, '[data-v="board"]');
  await p.waitFor(`${ov}.querySelectorAll('.row:not(.hd):not(.skel)').length>0`, 10000); await sleep(1300);
  await p.shotPanel(join(OUT, "leaderboard-en-1366.png"), ov);
  const txt = await overlayText(p);
  assert.match(txt, /YOUR POSITION/); assert.match(txt, /#1/);
  assert.equal(await p.eval(`${ov}.querySelector('.pod.p1 .nm').textContent`), "Najm", "first place on the podium");
  assert.equal(await p.eval(`${ov}.querySelectorAll('.row:not(.hd):not(.skel)').length`), 22, "first page: 25 = 3 on the podium + 22 rows");
  await click(p, '[data-act="more"]'); await sleep(900);
  assert.equal(await p.eval(`${ov}.querySelectorAll('.row:not(.hd):not(.skel)').length`), 47);
  await click(p, '[data-act="more"]'); await sleep(900);
  assert.equal(await p.eval(`${ov}.querySelectorAll('.row:not(.hd):not(.skel)').length`), 58, "61 players: 3 + 58");
  assert.match(await overlayText(p), /end of the board/);
  // search keeps the global rank
  await p.eval(`(()=>{const s=${UI}.querySelector('[data-search]'); s.value='tester_59'; s.dispatchEvent(new Event('input',{bubbles:true,composed:true}))})()`);
  await sleep(1200);
  const rows = await p.eval(`[...${ov}.querySelectorAll('.row:not(.hd):not(.skel)')].map(r=>r.innerText.replace(/\\s+/g,' '))`);
  assert.equal(rows.length, 1); assert.match(rows[0], /#2 .*Tester_59/, "Tester_59 (score 59) is globally #2");
  // public profile
  await click(p, ".row[data-open-player]"); await sleep(900);
  const dl = await p.eval(`${UI}.querySelector('.dlg').innerText`);
  assert.match(dl, /Tester_59/); assert.match(dl, /#2/);
  assert.equal(/[0-9a-f]{8}-[0-9a-f]{4}-/.test(await p.eval(`${UI}.querySelector('.dlg').innerHTML`)), false, "no internal ids on screen");
  await p.shot(join(OUT, "public-profile-en.png"));
  await p.key("Escape", "Escape"); await sleep(200);
  assert.equal(await p.eval(`!!${UI}.querySelector('.dlg')`), false, "Escape closes the dialog");
  noErrors(p, "leaderboard");
});

/* ===================================================== profile */
test("profile: real points, rank, levels, badges; rename rules; data shown matches the server", async () => {
  const p = A;
  await click(p, '[data-v="profile"]'); await sleep(1200);
  const srv = (await on.db.query("select points, cases_done from public.players where nickname='Najm'")).rows[0];
  const t = await overlayText(p);
  assert.match(t, new RegExp(String(srv.points).replace(/\B(?=(\d{3})+(?!\d))/g, ","))); assert.match(t, /#1/); assert.match(t, /1\s*\/\s*8/, "levels completed 1/8");
  assert.match(t, /CURRENT LEVEL\s*02/); assert.match(t, /HIGHEST LEVEL\s*01/);
  await p.shotPanel(join(OUT, "profile-en-1366.png"), ov);
  await click(p, '[data-act="rename"]'); await sleep(200);
  await p.eval(`(()=>{const i=${UI}.querySelector('[data-rn]'); i.value='Tester_01'; i.dispatchEvent(new Event('input',{bubbles:true,composed:true}))})()`);
  await p.eval(`${UI}.querySelector('form.rnm').requestSubmit()`); await sleep(900);
  assert.match(await overlayText(p), /taken/);
  await p.eval(`(()=>{const i=${UI}.querySelector('[data-rn]'); i.value='Najm_Data'; i.dispatchEvent(new Event('input',{bubbles:true,composed:true}))})()`);
  await p.eval(`${UI}.querySelector('form.rnm').requestSubmit()`); await sleep(1200);
  assert.equal(await p.eval(`DDP.state.nick`), "Najm_Data");
  assert.match(await p.eval(`document.querySelector('.ddp-chip').shadowRoot.textContent`), /Najm_Data/);
  await click(p, '[data-act="rename"]'); await sleep(200);
  await p.eval(`(()=>{const i=${UI}.querySelector('[data-rn]'); i.value='Najm_Again'; i.dispatchEvent(new Event('input',{bubbles:true,composed:true}))})()`);
  await p.eval(`${UI}.querySelector('form.rnm').requestSubmit()`); await sleep(900);
  assert.match(await overlayText(p), /once every 24 hours/);
  noErrors(p, "profile");
});

test("session survives a reload; keyboard reaches the player menu", async () => {
  const p = A;
  await p.goto(on.url + "/index.html", 6000);
  assert.equal(await p.eval(`DDP.state.mode`), "joined");
  assert.equal(await p.eval(`!${ov} || ${ov}.hidden`), true, "no entry screen for a returning player");
  await p.eval(`document.querySelector('.ddp-chip').shadowRoot.querySelector('[data-m]').focus()`);
  await p.key("Enter", "Enter"); await sleep(250);
  assert.equal(await p.eval(`document.querySelector('.ddp-chip').shadowRoot.querySelector('.menu').hidden`), false, "Enter opens the menu");
  assert.equal(await p.eval(`document.querySelector('.ddp-chip').shadowRoot.activeElement?.dataset.go`), "journey", "focus moves into the menu");
  await p.key("ArrowDown", "ArrowDown");
  assert.equal(await p.eval(`document.querySelector('.ddp-chip').shadowRoot.activeElement?.dataset.go`), "board");
  await p.key("Escape", "Escape"); await sleep(150);
  assert.equal(await p.eval(`document.querySelector('.ddp-chip').shadowRoot.querySelector('.menu').hidden`), true, "Escape closes it");
  noErrors(p, "reload + keyboard");
});

/* ===================================================== pre-join rule */
test("cases solved before joining stay solved but earn points only when replayed", async () => {
  const p = await launch();
  try {
    await p.size(1366, 900);
    await p.goto(on.url + "/index.html", 600);
    await p.waitFor(`!!${UI}?.querySelector('#ddp-nick')`, 20000);
    await click(p, '[data-act="skip"]'); await sleep(200);
    assert.equal(await p.eval(`DDP.state.mode`), "skipped", "play without the leaderboard");
    await p.eval(`S.done=[1,1,1,0,0,0,0,0,0,0]; S.unl=3; SAVE(); nav()`);
    await p.goto(on.url + "/index.html", 6000);
    assert.equal(await p.eval(`!${ov} || ${ov}.hidden`), true, "a player who chose to skip is not asked again");
    await p.eval(`document.querySelector('.ddp-chip').shadowRoot.querySelector('[data-m]').click()`);
    await p.eval(`document.querySelector('.ddp-chip').shadowRoot.querySelector('[data-go="join"]').click()`); await sleep(500);
    assert.match(await overlayText(p), /stay solved/);
    await p.eval(`${UI}.querySelector('#ddp-nick').focus()`); await p.type("Returning_Detective"); await sleep(900);
    await click(p, "[data-agree]"); await click(p, "[data-go]");
    await p.waitFor(`DDP.state.mode==='joined'`, 10000);
    assert.equal((await on.db.query("select points from public.players where nickname='Returning_Detective'")).rows[0].points, 0, "old local cases give no points");
    await sideClick(p, "journey"); await sleep(800);
    const t = await overlayText(p);
    assert.match(t, /Solved before you joined/); assert.match(t, /Earn points/);
    await p.shotPanel(join(OUT, "journey-prejoin-en.png"), ov);
    // solving Level 02 now is not counted: Cases 01–03 are not on the server yet
    await click(p, '[data-act="close"]');
    await p.eval(`(async()=>{start(3);return true})()`);
    await p.eval(`report()`).catch(() => { });         // closing Level 02 directly exercises the "locked" answer
    await p.waitFor(`DDP.queue.length===0`, 8000); await sleep(400);
    assert.equal(await p.eval(`!!DDP.state.nc[3]`), true, "server refused it as out of order");
    assert.equal((await on.db.query("select points from public.players where nickname='Returning_Detective'")).rows[0].points, 0);
    noErrors(p, "pre-join");
  } finally { await p.close(); }
});

/* ===================================================== delete */
test("delete my data removes the player from the board; local game progress stays", async () => {
  const p = B2;
  const nick = await p.eval(`DDP.state.nick`);
  await p.eval(`DDPUI.open('profile')`); await sleep(900);
  await click(p, '[data-act="delete"]'); await sleep(200);
  await p.shot(join(OUT, "delete-confirm-ar-390.png"));
  await click(p, '[data-act="delyes"]'); await sleep(1200);
  assert.equal(await p.eval(`DDP.state.mode`), "skipped");
  assert.equal((await on.db.query("select count(*)::int n from public.players where nickname=$1", [nick])).rows[0].n, 0);
  assert.ok(await p.eval(`Array.isArray(S.done)`));
  noErrors(p, "delete");
});

/* ===================================================== standalone page + responsive */
test("public leaderboard page (Arabic default, English) and mobile layouts without overflow", async () => {
  const p = await launch();
  try {
    for (const [w, h] of [[1366, 900], [768, 1024], [390, 844]]) {
      await p.size(w, h);
      await p.goto(on.url + "/leaderboard.html", 2500);
      await p.waitFor(`${ov}.querySelectorAll('.row:not(.hd):not(.skel)').length>0`, 10000); await sleep(1400);
      assert.equal(await p.eval(`document.documentElement.dir`), "rtl");
      assert.match(await overlayText(p), /لوحة المحققين/);
      assert.equal(await p.eval(`${ov}.scrollWidth <= ${ov}.clientWidth + 1`), true, `no sideways scroll at ${w}px`);
      await p.shotPanel(join(OUT, `leaderboard-page-ar-${w}.png`), ov);
    }
    await p.goto(on.url + "/leaderboard.html?lang=en&player=Najm_Data", 3500);
    assert.match(await p.eval(`${UI}.querySelector('.dlg')?.innerText || ''`), /Najm_Data/);
    await p.shot(join(OUT, "leaderboard-page-en-player-390.png"));
    noErrors(p, "public page");
    // the game's new screens on phone and tablet
    const g = A;
    for (const [w, h] of [[390, 844], [768, 1024]]) {
      await g.size(w, h);
      for (const v of ["journey", "board", "profile"]) {
        await g.goto(on.url + "/index.html#ar", 3500);
        await g.eval(`DDPUI.open('${v}')`); await sleep(1600);
        assert.equal(await g.eval(`${ov}.scrollWidth <= ${ov}.clientWidth + 1`), true, `${v} fits ${w}px`);
        await g.shotPanel(join(OUT, `${v}-ar-${w}.png`), ov);
      }
      assert.equal(await g.eval(`document.documentElement.scrollWidth <= innerWidth + 1`), true, `game shell fits ${w}px`);
    }
    noErrors(g, "mobile");
  } finally { await p.close(); }
});

/* ===================================================== secret-key safety net */
test("a secret / service_role key pasted into config.js is refused; the game still runs", async () => {
  const jwt = "x." + Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url") + ".y";
  for (const [key, want] of [["sb_secret_example", "off"], [jwt, "off"], ["sb_publishable_example", "idle"]]) {
    const p = await launch();
    try {
      await p.size(1366, 900);
      // replaces whatever config.js sets with this test key (config.js itself is not edited)
      await p.send("Page.addScriptToEvaluateOnNewDocument", { source: `let __c; Object.defineProperty(window,'DD_SUPABASE',{configurable:true,get(){return __c},set(v){__c={url:${JSON.stringify(off.url)},key:${JSON.stringify(key)}}}});` });
      await p.goto(off.url + "/index.html", 5000);
      assert.equal(await p.eval(`DDP.status`), want, key.slice(0, 16));
      assert.equal(await p.eval(`document.querySelectorAll('#nav button').length`), 10, "game runs");
    } finally { await p.close(); }
  }
});

/* ===================================================== next day, Supabase unreachable */
test("next day with an expired session and Supabase unreachable: the player and the waiting solve are kept", async () => {
  const p = await launch();
  try {
    await p.size(1366, 900);
    await p.goto(on.url + "/index.html", 5000);
    const nick = "NextDay" + Math.floor(Math.random() * 1e4);
    assert.equal(await p.eval(`DDP.join(${JSON.stringify(nick)}).then(()=>DDP.state.mode)`), "joined");
    await p.eval(`DDPUI.close(); 1`);
    // Case 01 already counted on the server (recorded through the real function, as this player)
    const uid = await uidOf(on, nick);
    await on.db.transaction(async tx => { await tx.query("set local role authenticated"); await tx.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify({ sub: uid, role: "authenticated" })]);
      await tx.query("select public.record_case_complete(0, 90, gen_random_uuid())"); });
    await rewind(on);
    await p.eval(`S.done[0]=1; S.unl=2; SAVE(); 1`);
    // Supabase becomes unreachable; Case 02 is solved and waits in the outbox
    on.state.down = true;
    assert.equal(await p.eval(SOLVE(1)), true, "Case 02 solved");
    const q = await p.eval(`DDRules.quality(C.dim)`);
    await sleep(1500);
    assert.ok(await p.eval(`DDP.queue.some(e=>e.t==='done'&&e.c===1)`), "solve waiting in the outbox");
    // "next day": the stored session has expired; the page is opened again while Supabase is still unreachable
    await p.eval(`(()=>{ const k='dd_auth_v1', s=JSON.parse(localStorage.getItem(k)); s.expires_at=Math.floor(Date.now()/1000)-7200; s.expires_in=-7200; localStorage.setItem(k, JSON.stringify(s)); return 1 })()`);
    await p.goto(on.url + "/index.html", 6000);
    await sleep(17000);                                        // longer than one call's time limit
    assert.equal(await p.eval(`DDP.state.mode`), "joined", "still the same detective");
    assert.ok(await p.eval(`DDP.queue.some(e=>e.t==='done'&&e.c===1)`), "the waiting solve was not thrown away");
    // Supabase reachable again: the session is refreshed and the solve is recorded
    on.state.down = false;
    await p.eval(`dispatchEvent(new Event('online')); 1`);
    await p.waitFor(`DDP.queue.length===0 && DDP.state.srv && DDP.state.srv.cases_done===2`, 40000);
    assert.equal(await p.eval(`DDP.state.srv.points`), 190 + 100 + q, "Case 01 (190) + Case 02 (100 + its score)");
  } finally { on.state.down = false; await p.close(); }
});

/* ===================================================== replays while waiting are merged */
test("solving the same case twice while Supabase is unreachable sends one completion with the better score", async () => {
  const p = await launch();
  try {
    await p.size(1366, 900);
    await p.goto(on.url + "/index.html", 2500);
    await p.waitFor(`document.readyState==='complete' && !!window.DDP`, 30000);
    const nick = "Replay" + Math.floor(Math.random() * 1e4);
    assert.equal(await p.eval(`DDP.join(${JSON.stringify(nick)}).then(()=>DDP.state.mode)`), "joined");
    await p.eval(`DDPUI.close(); 1`);
    const uid = await uidOf(on, nick);
    await on.db.transaction(async tx => { await tx.query("set local role authenticated"); await tx.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify({ sub: uid, role: "authenticated" })]);
      await tx.query("select public.record_case_complete(0, 90, gen_random_uuid())"); });
    await rewind(on);
    await p.eval(`S.done[0]=1; S.unl=2; SAVE(); 1`);
    on.state.down = true;
    const qs = [];
    for (let k = 0; k < 2; k++) { assert.equal(await p.eval(SOLVE(1)), true, "Case 02 solved, play " + (k + 1)); qs.push(await p.eval(`DDRules.quality(C.dim)`)); await sleep(400); }
    const waiting = await p.eval(`DDP.queue.filter(e=>e.t==='done'&&e.c===1)`);
    assert.equal(waiting.length, 1, "one waiting completion for Case 02");
    assert.equal(waiting[0].q, Math.max(...qs), "it carries the better score");
    on.state.down = false;
    await p.eval(`dispatchEvent(new Event('online')); 1`);
    await p.waitFor(`DDP.queue.length===0 && DDP.state.srv && DDP.state.srv.cases_done===2`, 60000);
    assert.equal(await p.eval(`DDP.state.srv.points`), 190 + 100 + Math.max(...qs));
    const c1 = (await on.db.query("select completions, best_quality from public.case_progress where player_id=$1 and case_index=1", [uid])).rows[0];
    assert.equal(c1.best_quality, Math.max(...qs));
  } finally { on.state.down = false; await p.close(); }
});
