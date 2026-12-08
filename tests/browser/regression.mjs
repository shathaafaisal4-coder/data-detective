// Differential regression test: the ORIGINAL published game (/orig/ = ../data-detective-launch/game)
// and the NEW build (index.html + player layer) are driven side by side with the SAME seeded
// Math.random and the SAME sequence of random player actions. After every action the full game
// state is compared: S, C, the main panel text, the case list, the rank, the saved progress,
// the modal, the hash. Any difference means the player layer changed the game: the test fails.
//
// Runs: every level as the starting point (EN with the leaderboard off, AR as a joined player)
// plus a sample of EN-joined and AR-off; a reload in the middle of every run. The walk is
// "guided" 70% of the time (correct answer / main button) so cases really get solved. Run: npm run test:regression   (STEPS=n to change the walk length)
import { startMock } from "../support/mock-supabase.mjs";
import { launch, sleep } from "../support/cdp.mjs";

const STEPS = +(process.env.STEPS || 120);
const SETTLE = 260;

// seeded generator, the same in Node (to choose actions) and in the pages (Math.random)
const MULBERRY = `function(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}`;
const rng = seed => eval("(" + MULBERRY + ")")(seed);

// starting progress: "c<k>" = cases before k already solved, so case k is the one in play
// (c0 = brand-new player, c9 = MASTER case open); "all" = everything solved (finale, replays, restart)
const save = k => ({ v: 1, done: [...Array(10)].map((_, i) => i < k ? 1 : 0), bd: [], ul: {}, xp: 150 * k, td: 1, ti: {}, seed: 4000 + k, t: 462 - 30 * Math.min(k, 9), hist: [] });
const PRELOAD = Object.fromEntries([...Array(10)].map((_, k) => ["c" + k, k ? save(k) : null]).concat([["all", save(10)]]));
const EVERY = Object.keys(PRELOAD), SOME = ["c0", "c5", "all"];
// every level in English (leaderboard off) and in Arabic (joined player); a sample in the other two
const MATRIX = [["en", "off", EVERY], ["ar", "joined", EVERY], ["en", "joined", SOME], ["ar", "off", SOME]];

// everything the player can see or that the game keeps, read only
const SNAP = `(()=>{
  const seen=new WeakSet();
  const rep=(k,v)=>{ if(typeof v==='function') return undefined; if(v instanceof Set) return {$set:[...v]}; if(v instanceof Map) return {$map:[...v]};
    if(typeof Node!=='undefined' && v instanceof Node) return '<node>'; if(v&&typeof v==='object'){ if(seen.has(v)) return '<cycle>'; seen.add(v);} return v; };
  const j=x=>{ try{ return JSON.stringify(x,rep) }catch(e){ return 'ERR '+e.message } };
  // textContent, not innerText: the presentation layer (fx.js) fades content in with GSAP, and innerText
  // skips text that is still mid-fade. The player layer adds no page CSS (its styles live in Shadow DOM),
  // so the rendered CONTENT is what can differ, and that is what is compared.
  // the ONLY masked value: record.js shows real seconds spent on a case (wall clock), which two
  // browsers cannot match to the second. Everything else, including the game's own clocks, is compared.
  const tx=s=>{ const e=document.querySelector(s); return e? e.textContent.replace(/\\s+/g,' ').replace(/\\d+:\\d\\d(?=\\s*(on the case|على القضية|Time on case|الوقت على القضية))/g,'‹time›').trim() : null };
  return {
    S:j(S), C:j(C), m:tx('#m'), nav:tx('#nav'), xp:tx('#xp'), ov:tx('#ov'), fb:tx('#fb'),
    rank: typeof rank==='function' ? j(rank()) : null,
    save: localStorage.getItem('dd_progress_v1'), hash: location.hash, title: document.title,
    lang: document.documentElement.lang, dir: document.documentElement.dir
  };
})()`;

// the actions available right now, in document order (the shadow-DOM player layer is not reachable here)
const ACTIONS = `(()=>{
  const vis=e=>{ const r=e.getBoundingClientRect(); return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden' };
  const els=[...document.querySelectorAll('button, [onclick], a[href^="#"], select, input[type=range]')]
    .filter(e=>!e.disabled && vis(e) && !e.closest('.ddp-ui,.ddp-chip,.ddp-side'));
  window.__acts=els;
  return els.map(e=>e.tagName+'|'+(e.getAttribute('onclick')||e.getAttribute('href')||e.id||'')+'|'+(e.innerText||'').trim().slice(0,40));
})()`;
const DO = (i, r) => `(()=>{ const e=window.__acts[${i}]; if(!e) return 'gone';
  if(e.tagName==='SELECT'){ const n=e.options.length; if(n){ e.selectedIndex=Math.floor(${r}*n); e.dispatchEvent(new Event('change',{bubbles:true})); e.dispatchEvent(new Event('input',{bubbles:true})); } return 'select' }
  if(e.tagName==='INPUT'){ const lo=+e.min||0, hi=+(e.max||100); e.value=String(Math.round(lo+${r}*(hi-lo))); e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); return 'range' }
  if (typeof e.click === 'function') e.click(); else e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window })); return 'click' })()`;

// "guided" move, read from the game state (identical in both pages, checked every step): the
// correct answer when a question is open, else the main forward button. Makes the walk actually
// solve cases so every level, the finale and replays are reached — not only the first screens.
const GUIDE = `(()=>{ const a=window.__acts||[], on=e=>e.getAttribute('onclick')||'';
  const q=C&&C.qs&&C.qs[C.qi];
  if(q && document.querySelector('#m .opt') && C.sel!==q.k){ const i=a.findIndex(e=>on(e)==='pick('+q.k+')'); if(i>=0) return {i, rk: q.r ? q.rk : null}; }
  const pri=a.map((e,i)=>[e,i]).filter(([e])=>e.classList.contains('pri') && !/rst|fbSend/.test(on(e)));
  return pri.length ? {i: pri[pri.length-1][1], rk: null} : null })()`;
const SET_RS = rk => `(()=>{ const r=document.querySelector('#rs'); if(r){ r.value=String(${rk}); r.dispatchEvent(new Event('change',{bubbles:true})); } return 1 })()`;
// opens WhatsApp / e-mail: leaves the page, never chosen. Restart: chosen rarely (it wipes progress)
const NEVER = /fbSend|^A\|#?https?:/, RARE = /rstDo|rstGo|rstAsk/;

function firstDiff(a, b) {
  for (const k of Object.keys(a)) if (a[k] !== b[k]) {
    const x = String(a[k]), y = String(b[k]); let i = 0; while (i < x.length && x[i] === y[i]) i++;
    return `${k} differs at char ${i}:\n   original: …${x.slice(Math.max(0, i - 60), i + 120)}\n   new     : …${y.slice(Math.max(0, i - 60), i + 120)}`;
  }
  return null;
}

const ready = (p, i) => p.waitFor(i ? `document.readyState==='complete' && !!window.DDP && !!window.DDPUI` : `document.readyState==='complete' && typeof S!=='undefined'`, 30000);
async function openPair(off, on, mode, lang, preload, seed) {
  const pages = [await launch(), await launch()];
  const urls = [off.url + "/orig/index.html", (mode === "joined" ? on : off).url + "/index.html"];
  for (const p of pages) {
    await p.size(1366, 900);
    await p.send("Page.addScriptToEvaluateOnNewDocument", { source: `Math.random=(${MULBERRY})(${seed});` + (preload ? `try{if(!sessionStorage.getItem('rg')){localStorage.setItem('dd_progress_v1',${JSON.stringify(JSON.stringify(preload))});sessionStorage.setItem('rg','1')}}catch(e){}` : "") });
  }
  await Promise.all(pages.map((p, i) => p.goto(urls[i] + (lang === "ar" ? "#ar" : ""), 2500)));
  await Promise.all(pages.map(ready));                 // fully loaded, not just "a few seconds later"
  await sleep(1500);
  return { pages, urls };
}

async function run(off, on, mode, lang, pre, seed) {
  const tag = `${lang}/${mode}/${pre}`;
  const { pages: [O, N], urls } = await openPair(off, on, mode, lang, PRELOAD[pre], seed);
  const pick = rng(seed * 7 + 1);
  let steps = 0, reloads = 0, retried = 0;
  try {
    if (mode === "joined") {
      const nick = ("Reg" + lang + pre + seed).slice(0, 20);
      const ok = await N.eval(`DDP.join(${JSON.stringify(nick)}).then(()=>DDP.state.mode)`);
      if (ok !== "joined") throw new Error("could not join: " + ok);
      await N.eval(`window.DDPUI && DDPUI.close(); 1`);
    }
    // the game shows some panels after short timers; two browsers sharing one CPU can be a few
    // hundred ms apart, so a difference must PERSIST (≈2.4 s) before it counts as a real one
    const check = async (where) => {
      let d;
      for (let t = 0; t < 8; t++) {
        const [a, b] = await Promise.all([O.eval(SNAP), N.eval(SNAP)]);
        if (!(d = firstDiff(a, b))) { if (t) retried++; return; }
        await sleep(300);
      }
      throw new Error(`[${tag}] ${where}: ${d}`);
    };
    await check("after load");
    for (; steps < STEPS; steps++) {
      if (steps === Math.floor(STEPS / 2)) {             // reload in the middle: saved progress must load the same
        await Promise.all([O, N].map((p, i) => p.goto(urls[i] + (lang === "ar" ? "#ar" : ""), 2500))); reloads++;
        await Promise.all([O, N].map(ready)); await sleep(1500);
        if (mode === "joined") await N.eval(`window.DDPUI && DDPUI.close(); 1`);
        await check("after reload");
      }
      let la, lb;
      for (let t = 0; t < 8; t++) {
        [la, lb] = await Promise.all([O.eval(ACTIONS), N.eval(ACTIONS)]);
        if (JSON.stringify(la) === JSON.stringify(lb)) break;
        await sleep(300);
      }
      if (JSON.stringify(la) !== JSON.stringify(lb)) throw new Error(`[${tag}] step ${steps}: different actions offered\n   original: ${la.join(" ; ").slice(0, 400)}\n   new     : ${lb.join(" ; ").slice(0, 400)}`);
      if (!la.length) { await sleep(SETTLE); continue; }
      const g = pick() < 0.7 ? await O.eval(GUIDE) : null, r = pick();
      let i;
      if (g) i = g.i;
      else {
        const pool = la.map((s, k) => k).filter(k => !NEVER.test(la[k]) && (!RARE.test(la[k]) || pick() < 0.05));
        if (!pool.length) { await sleep(SETTLE); continue; }
        i = pool[Math.floor(pick() * pool.length)];
      }
      await Promise.all([O.eval(DO(i, r)), N.eval(DO(i, r))]);
      if (g && g.rk != null) await Promise.all([O.eval(SET_RS(g.rk)), N.eval(SET_RS(g.rk))]);
      await sleep(SETTLE);
      await check(`step ${steps} (${la[i]})`);
    }
    const errs = [O.errors, N.errors].map(e => e.filter(x => !/Failed to load resource/.test(x)));
    if (JSON.stringify(errs[0]) !== JSON.stringify(errs[1])) throw new Error(`[${tag}] page errors differ: ${JSON.stringify(errs)}`);
    const done = await N.eval(`S.done.join('')`);
    let sent = "";
    if (mode === "joined") {
      // every event the walk produced must reach the database. Completions must be 20 s apart on
      // the server (a refused one is retried after 21 s): allow 25 s per waiting completion, at least 30 s.
      const t0 = Date.now(), allow = Math.max(30000, 25000 * await N.eval(`DDP.queue.filter(e=>e.t==='done').length`)); let left;
      while ((left = await N.eval(`DDP.queue.length`)) && Date.now() - t0 < allow) await sleep(500);
      if (left) {
        const diag = await N.eval(`(async()=>{ const before={status:DDP.status, q:DDP.queue.map(e=>e.t+e.c+'@'+Math.round((Date.now()-e.ts)/1000)+'s')};
          let rpc; try { const s=JSON.parse(localStorage.getItem('dd_auth_v1')); const e=DDP.queue[0];
            const r=await fetch(DD_SUPABASE.url+'/rest/v1/rpc/record_case_complete',{method:'POST',headers:{'content-type':'application/json',apikey:DD_SUPABASE.key,authorization:'Bearer '+s.access_token},body:JSON.stringify({p_case:e.c,p_quality:e.q==null?null:e.q,p_event:e.id})});
            rpc = r.status+' '+(await r.text()) } catch(e){ rpc='err '+e.message }
          await DDP.flush(); return JSON.stringify({before, after:{status:DDP.status, left:DDP.queue.length}, rpc}) })()`);
        throw new Error(`[${tag}] outbox did not empty: ${left} events left · ${diag}`);
      }
      const mode2 = await N.eval(`DDP.state.mode`);
      if (mode2 !== "joined") throw new Error(`[${tag}] player lost their session (mode ${mode2})`);
      const srv = await N.eval(`DDP.refresh().then(()=>({points: DDP.state.srv.points, cases: DDP.state.srv.cases_done}))`);
      if (!(srv.points >= 0 && srv.points <= 2000 && srv.points >= srv.cases * 100)) throw new Error(`[${tag}] impossible server figures ${JSON.stringify(srv)}`);
      sent = ` · outbox emptied in ${((Date.now() - t0) / 1000).toFixed(1)} s · server ${srv.points} pts / ${srv.cases} cases`;
    }
    console.log(`ok  ${tag.padEnd(16)} ${steps} steps, ${reloads} reload, cases ${done}${sent}${retried ? ` · ${retried} late-timer re-checks` : ""}`);
    return true;
  } catch (e) {
    console.log(`FAIL ${tag}: ${e.message}`);
    try { console.log("   page errors (new):", JSON.stringify(N.errors).slice(0, 600), "· url:", await N.eval("location.href")); } catch (x) { }
    if (mode === "joined") try {
      const r = await on.db.query("select now() as now, last_complete_at, points, cases_done, nickname from public.players where nickname like $1", ["Reg" + lang + pre + "%"]);
      console.log("   server row:", JSON.stringify(r.rows));
    } catch (x) { console.log("   server row: " + x.message); }
    return false;
  } finally { await O.close(); await N.close(); }
}

// Completion sweep: every case, Case 01 → MASTER, opened with start(n) and closed with the game's
// own report() (the function the game calls when a case is solved), in both builds. Covers what
// the random walk cannot reach: finishing Levels 02–08, the final report and the credential.
// In joined mode the server total must equal Σ(100 + Investigation Score) over the 10 cases.
// What closing a case needs, identical in both builds. Case 01: its clue lists (normally filled by the
// clue hunt, which the random walks really play). Case 09 (Level 07): a decision in each sub-case,
// made with the game's own l7y(). MASTER case: the supported action with two valid pieces of evidence,
// decided by the game's own l8dc(). Then the game's own report().
const CLOSE = `if(C.n===0){C.fp=C.fp||[];C.fnd=C.fnd||[]}
  if(C.n===8){["A","B","C"].forEach(k=>l7y(k,0))}
  if(C.n===9){C.so=1;C.rz=new Set([0,1]);l8dc()}
  report(); 1`;
async function sweep(off, on, mode, lang, seed) {
  const tag = `${lang}/${mode}/sweep`;
  const { pages: [O, N] } = await openPair(off, on, mode, lang, null, seed);
  try {
    const nick = ("Swp" + lang + seed).slice(0, 20);
    if (mode === "joined") {
      if ((await N.eval(`DDP.join(${JSON.stringify(nick)}).then(()=>DDP.state.mode)`)) !== "joined") throw new Error("could not join");
      await N.eval(`DDPUI.close(); 1`);
    }
    const check = async where => {
      let d;
      for (let t = 0; t < 8; t++) { const [a, b] = await Promise.all([O.eval(SNAP), N.eval(SNAP)]); if (!(d = firstDiff(a, b))) return; await sleep(300); }
      throw new Error(`[${tag}] ${where}: ${d}`);
    };
    let expect = 0;
    for (let n = 0; n < 10; n++) {
      if (mode === "joined") await on.db.query("update public.players set last_complete_at = last_complete_at - interval '1 minute' where nickname = $1", [nick]);
      await Promise.all([O, N].map(p => p.eval(`start(${n}); next(); 1`))); await sleep(400);
      await check(`case ${n + 1} opened`);
      await Promise.all([O, N].map(p => p.eval(CLOSE))); await sleep(900);
      await check(`case ${n + 1} closed`);
      if (mode === "joined") {
        expect += 100 + (await N.eval(`DDRules.quality(C.dim)`) ?? 0);
        await N.waitFor(`DDP.queue.length===0`, 20000);
      }
    }
    const done = await N.eval(`S.done.join('')`);
    if (done !== "1111111111") throw new Error(`[${tag}] not all cases closed: ${done}`);
    let extra = "";
    if (mode === "joined") {
      const srv = await N.eval(`DDP.refresh().then(()=>({points: DDP.state.srv.points, cases: DDP.state.srv.cases_done, levels: DDP.state.srv.levels_done}))`);
      if (srv.cases !== 10 || srv.levels !== 8 || srv.points !== expect) throw new Error(`[${tag}] server ${JSON.stringify(srv)}, expected ${expect} points / 10 cases / 8 levels`);
      extra = ` · server ${srv.points} pts = Σ(100 + score), 10 cases, 8 levels`;
    }
    const errs = [O.errors, N.errors].map(e => e.filter(x => !/Failed to load resource/.test(x)));
    if (JSON.stringify(errs[0]) !== JSON.stringify(errs[1])) throw new Error(`[${tag}] page errors differ: ${JSON.stringify(errs)}`);
    console.log(`ok  ${tag.padEnd(16)} all 10 cases closed, identical after each${extra}`);
    return true;
  } catch (e) { console.log(`FAIL ${tag}: ${e.message}`); return false; }
  finally { await O.close(); await N.close(); }
}

const off = await startMock({ configured: false }), on = await startMock({ configured: true });
let pass = 0, fail = 0, seed = 1000;
try {
  for (const [lang, mode, pres] of MATRIX) for (const pre of pres) {
    seed++;
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(`${lang}/${mode}/${pre}`)) continue;
    (await run(off, on, mode, lang, pre, seed)) ? pass++ : fail++;
  }
  for (const [lang, mode] of [["en", "off"], ["ar", "off"], ["en", "joined"], ["ar", "joined"]]) {
    seed++;
    if (process.env.ONLY && !process.env.ONLY.split(",").includes(`${lang}/${mode}/sweep`)) continue;
    (await sweep(off, on, mode, lang, seed)) ? pass++ : fail++;
  }
} finally { await off.close(); await on.close(); }
console.log(`\nregression: ${pass} passed, ${fail} failed (random walks: ${STEPS} actions each · completion sweeps: all 10 cases each · original vs new compared after every step)`);
process.exit(fail ? 1 : 0);
