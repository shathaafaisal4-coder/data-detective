/* ==========================================================================
   DATA DETECTIVE — DETECTIVE RECORD (additive experience layer)
   --------------------------------------------------------------------------
   • Case-closed stamp moment with the player's real numbers and promotion
   • Detective Record: all ten case files, skills exercised, commendations
   • Seven hidden commendations (separate from the game's 12 badges)
   • Detective Credential at the finale, downloadable as a PNG
   Rules this file follows:
   – never changes game state (S, C), datasets, answers or scoring;
     it only reads them and wraps report/start/rstDo/tzTr to observe calls
   – never calls Math.random (the game's randomness stays untouched)
   – its own data lives in localStorage "dd_record_v1" and is wiped together
     with the game's progress on restart
   ========================================================================== */
(() => {
  "use strict";
  if (typeof S === "undefined" || typeof report !== "function") return;
  const KEY = "dd_record_v1", N = 10;
  const ar = () => (typeof LG !== "undefined" && LG === "ar");
  const T = (e, a) => (ar() ? a : e);
  const t2 = s => (ar() && typeof tr2 === "function" ? tr2(s) : s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const RMQ = matchMedia("(prefers-reduced-motion: reduce)");
  const fx = n => { try { window.DDFX && DDFX.play(n); } catch (e) {} };

  /* ---------- storage ---------- */
  const blank = () => ({ v: 1, c: {}, k: [], L: [], fm: [], nm: "" });
  let R = blank();
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || "null");
    if (d && d.v === 1 && typeof d.c === "object" && Array.isArray(d.k)) {
      R = Object.assign(blank(), d);
      R.k = R.k.filter(k => typeof k === "string"); R.L = (R.L || []).filter(x => x === "ar" || x === "en");
      R.fm = (R.fm || []).filter(x => Number.isInteger(x) && x >= 0 && x < 6); R.nm = typeof R.nm === "string" ? R.nm.slice(0, 40) : "";
    }
  } catch (e) {}
  // keep the record in step with the game's own saved progress
  for (const n of Object.keys(R.c)) if (!S.done[+n]) delete R.c[n];
  if (!S.done.some(x => x)) { R.k = R.k.filter(k => k === "trace" || k === "manual"); R.L = []; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(R)); } catch (e) {} };
  save();

  /* ---------- content ---------- */
  const SK = [ // the core skill each case trains (matches the case's own objective)
    ["Data quality", "جودة البيانات"], ["Rates, not counts", "المعدلات لا الأعداد"], ["Honest charts", "الرسوم الأمينة"],
    ["Spotting outliers", "رصد القيم الشاذة"], ["Connecting evidence", "ربط الأدلة"], ["Recurring patterns", "الأنماط المتكررة"],
    ["Reading context", "قراءة السياق"], ["Narrowing down groups", "تضييق المجموعات"], ["Prioritising under pressure", "ترتيب الأولويات تحت الضغط"],
    ["Root cause, not blame", "السبب الجذري لا اللوم"]];
  const CM = {
    clean: ["<ic-receipt></ic-receipt>⁣", "Clean Sheet", "سجل نظيف", "Closed a case without a single recorded error.", "أغلقت قضية دون أي خطأ مسجّل.", "Some cases can be closed without a single mistake.", "بعض القضايا يمكن إغلاقها دون أي خطأ."],
    solo: ["<ic-compass></ic-compass>⁣", "No Hints Needed", "بلا تلميحات", "Closed a level (Level 02 or later) without opening a hint.", "أغلقت مستوى (من المستوى 02 فما بعده) دون فتح أي تلميح.", "The hint button is always there. You may not need it.", "زر التلميح موجود دائمًا، وقد لا تحتاج إليه."],
    sweep: ["<ic-broom></ic-broom>⁣", "Clean Sweep", "اكتساح كامل", "Found all nine clues in Case 01 and decided every one of them correctly on the first try.", "وجدت الأدلة التسعة في القضية 01 وحسمت كل دليل منها بشكل صحيح من المحاولة الأولى.", "Case 01 rewards a perfect first pass.", "القضية 01 تكافئ الجولة الأولى المثالية."],
    second: ["<ic-repeat></ic-repeat>⁣", "Second Opinion", "رأي ثانٍ", "Replayed a solved case with new data and solved it again.", "أعدت قضية محلولة ببيانات جديدة وحللتها مرة أخرى.", "A good method works on new data too.", "الطريقة الجيدة تنجح مع البيانات الجديدة أيضًا."],
    bilingual: ["<ic-globe></ic-globe>⁣", "Bilingual Analyst", "محلل بلغتين", "Closed cases in both English and Arabic.", "أغلقت قضايا باللغتين العربية والإنجليزية.", "The evidence reads the same in two languages.", "الأدلة تُقرأ بالطريقة نفسها بلغتين."],
    trace: ["<ic-search></ic-search>⁣", "Paper Trail", "أثر الورق", "Opened the investigation trace to review your own steps.", "فتحت سجل التحقيق لتراجع خطواتك.", "Every move you make is written down somewhere.", "كل خطوة تقوم بها مدوّنة في مكان ما."],
    manual: ["<ic-book></ic-book>⁣", "By the Book", "وفق الدليل", "Opened all six files of the field manual.", "فتحت الملفات الستة كلها في دليل الميدان.", "The field manual on the first screen holds six files.", "دليل الميدان في الشاشة الأولى يضم ستة ملفات."]
  };
  const CMK = Object.keys(CM);
  const caseName = i => t2(CASES[i].name.split(" · ")[1]);
  const lvl = i => t2(LB(i));
  const rankT = r => t2(r);
  const mmss = s => s == null ? "–" : (Math.floor(s / 60) + ":" + String(Math.round(s % 60)).padStart(2, "0"));

  /* ---------- commendation reveal ---------- */
  const Q = []; let busy = 0;
  function award(k) {
    if (!CM[k] || R.k.includes(k)) return;
    R.k.push(k); save(); Q.push(k); if (!busy) nextAward();
  }
  function nextAward() {
    const k = Q.shift(); if (!k) { busy = 0; return; } busy = 1;
    let el = document.getElementById("dd-cm");
    if (!el) { el = document.createElement("div"); el.id = "dd-cm"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); document.body.appendChild(el); el.onclick = hideAward; }
    const c = CM[k];
    el.innerHTML = `<span class="i" aria-hidden="true">${c[0]}</span><span><small>${T("<ic-award></ic-award>⁣ HIDDEN COMMENDATION", "<ic-award></ic-award>⁣ وسام خفي")}</small><b>${esc(T(c[1], c[2]))}</b><em>${esc(T(c[3], c[4]))}</em></span>`;
    el.className = ""; void el.offsetWidth; el.className = "on"; fx("badge");
    clearTimeout(el._t); el._t = setTimeout(hideAward, 4600);
  }
  function hideAward() { const el = document.getElementById("dd-cm"); if (!el) return; clearTimeout(el._t); el.className = ""; setTimeout(nextAward, 380); }

  /* ---------- observe the game ---------- */
  const T0 = new WeakMap(); if (C && typeof C === "object") T0.set(C, Date.now());
  const _start = window.start, _report = window.report, _rstDo = window.rstDo, _tzTr = window.tzTr;
  window.start = function (n) { const r = _start.apply(this, arguments); try { if (C && !T0.has(C)) T0.set(C, Date.now()); } catch (e) {} return r; };
  window.report = function () {
    let n = null, before = null, had = false;
    try { n = C.n; before = rank(); had = !!R.c[n]; } catch (e) {}
    const r = _report.apply(this, arguments);
    try { if (n != null) solved(n, before, had); } catch (e) {}
    return r;
  };
  if (typeof _rstDo === "function") window.rstDo = function () { R = Object.assign(blank(), { nm: R.nm }); save(); const r = _rstDo.apply(this, arguments); return r; };
  if (typeof _tzTr === "function") window.tzTr = function (i) { const r = _tzTr.apply(this, arguments); try { if (!R.fm.includes(+i)) { R.fm.push(+i); save(); } if (R.fm.length >= 6) award("manual"); } catch (e) {} return r; };
  document.addEventListener("toggle", e => { if (e.target && e.target.id === "eh" && e.target.open) award("trace"); }, true);

  function solved(n, before, had) {
    const dims = {}; for (const [d, [g, m]] of Object.entries(C.dim || {})) dims[d] = [Math.max(0, g), m];
    const dv = Object.values(dims), score = dv.length ? Math.round(dv.reduce((a, [g, m]) => a + Math.min(1, g / m), 0) / dv.length * 100) : null;
    const errs = Object.values(C.errs || {}).reduce((a, b) => a + b, 0);
    const hints = n === 0 ? ((C.h1 && C.h1.hn) || 0) : n < 3 ? null : (C.hn || 0);
    const t0 = T0.get(C), secs = t0 ? Math.min(99 * 60, (Date.now() - t0) / 1000) : null;
    const prev = R.c[n] || {};
    R.c[n] = { s: score, e: errs, h: hints, t: secs, d: Date.now(), l: ar() ? "ar" : "en", r: (prev.r || 0) + 1, dm: dims };
    if (!R.L.includes(R.c[n].l)) R.L.push(R.c[n].l);
    save();
    const after = rank(), promo = before && after !== before ? after : null;
    // inline record line on the report (both motion modes)
    const win = document.querySelector("#m .win > div:nth-child(2)");
    if (win && !win.querySelector(".dd-rl")) {
      const d = document.createElement("div"); d.className = "dd-rl";
      d.innerHTML = `${score != null ? `<span><b>${score}%</b> ${T("investigation score", "درجة التحقيق")}</span>` : ""}<span><b>${errs}</b> ${T(errs === 1 ? "error" : "errors", "أخطاء")}</span>${secs != null ? `<span><b>${mmss(secs)}</b> ${T("on the case", "على القضية")}</span>` : ""}${promo ? `<span class="pr"><ic-upload></ic-upload>⁣ ${T("Promoted to", "تمت ترقيتك إلى")} <b>${esc(rankT(promo))}</b></span>` : ""}`;
      win.appendChild(d);
    }
    const bar = [...document.querySelectorAll("#m > .bar")].pop();
    if (bar && !bar.querySelector(".dd-recb")) { const b = document.createElement("button"); b.type = "button"; b.className = "dd-recb"; b.innerHTML = T("<ic-cabinet></ic-cabinet>⁣ Detective Record", "<ic-cabinet></ic-cabinet>⁣ سجل المحقق"); b.onclick = () => openRec(n); bar.appendChild(b); }
    // commendations
    if (errs === 0) award("clean");
    if (n >= 3 && hints === 0) award("solo");
    if (n === 0 && C.fnd && C.fnd.length === 9 && C.firstOk === 9) award("sweep");
    if (had) award("second");
    if (R.L.includes("ar") && R.L.includes("en")) award("bilingual");
    if (n < N - 1 && !RMQ.matches) stamp(n, score, errs, secs, promo);
    upLink();
  }

  /* ---------- case-closed stamp moment ---------- */
  function stamp(n, score, errs, secs, promo) {
    let el = document.getElementById("dd-cc");
    if (!el) { el = document.createElement("div"); el.id = "dd-cc"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); document.body.appendChild(el); el.addEventListener("click", closeStamp); }
    el.innerHTML = `<div class="cc"><div class="tab">${esc(lvl(n))}</div><span class="ey">${T("Case", "القضية")} ${String(n + 1).padStart(2, "0")} ${T("of", "من")} 10</span><h3>${esc(caseName(n))}</h3>
      <div class="st">${score != null ? `<div><b>${score}%</b><small>${T("Investigation score", "درجة التحقيق")}</small></div>` : ""}<div><b>${errs}</b><small>${T("Errors recorded", "أخطاء مسجّلة")}</small></div>${secs != null ? `<div><b>${mmss(secs)}</b><small>${T("Time on case", "مدة العمل على القضية")}</small></div>` : ""}</div>
      <div class="sk"><ic-target></ic-target>⁣ ${T("Skill trained", "المهارة المكتسبة")}: <b>${esc(T(SK[n][0], SK[n][1]))}</b></div>
      ${promo ? `<div class="pm"><small>${T("PROMOTED", "تمت الترقية")}</small><b>${esc(rankT(promo))}</b></div>` : ""}
      <div class="sp" aria-hidden="true"><span>${T("CASE CLOSED", "أُغلقت القضية")}</span></div><small class="sk2">${T("Click anywhere to continue", "انقر في أي مكان للمتابعة")}</small></div>`;
    el.className = ""; void el.offsetWidth; el.className = "on";
    document.addEventListener("keydown", escStamp, true);
    clearTimeout(el._t); el._t = setTimeout(closeStamp, promo ? 3900 : 3200);
  }
  function escStamp(e) { if (e.key === "Escape") { closeStamp(); } }
  function closeStamp() { const el = document.getElementById("dd-cc"); document.removeEventListener("keydown", escStamp, true); if (!el || el.className !== "on") return; clearTimeout(el._t); el.className = "off"; setTimeout(() => { if (el.className === "off") { el.className = ""; el.innerHTML = ""; } }, 420); }

  /* ---------- Detective Record panel ---------- */
  let open = false, lastFocus = null;
  function stats() {
    const done = S.done.filter(x => x).length, rows = Object.values(R.c);
    const sc = rows.map(r => r.s).filter(x => x != null), avg = sc.length ? Math.round(sc.reduce((a, b) => a + b, 0) / sc.length) : null;
    const agg = {}; rows.forEach(r => Object.entries(r.dm || {}).forEach(([d, [g, m]]) => { agg[d] = agg[d] || [0, 0]; agg[d][0] += Math.min(g, m); agg[d][1] += m; }));
    const skills = Object.entries(agg).map(([d, [g, m]]) => [d, Math.round(g / m * 100), m]).sort((a, b) => b[2] - a[2] || b[1] - a[1]);
    return { done, avg, skills, errs: rows.reduce((a, r) => a + (r.e || 0), 0) };
  }
  function lockText(i) { return i == 9 ? T("Complete Level 07 to unlock", "أكمل المستوى 07 لفتحها") : i >= 4 ? T(`Complete Level 0${i - 2} to unlock`, `أكمل المستوى 0${i - 2} لفتحها`) : i == 3 ? T("Complete Cases 01–03 to unlock", "أكمل القضايا 01–03 لفتحها") : T(`Complete Case 0${i} to unlock`, `أكمل القضية 0${i} لفتحها`); }
  function recHTML() {
    const s = stats(), bd = S.bd.size, bdn = Object.keys(BD).length, all = S.done.every(x => x);
    const files = CASES.map((_, i) => {
      const r = R.c[i], lk = isL(i), dn = !!S.done[i];
      const st = dn ? "dn" : lk ? "lk" : "op";
      const body = dn ? (r ? `<div class="m"><span><b>${r.s != null ? r.s + "%" : "–"}</b>${T("score", "الدرجة")}</span><span><b>${r.e}</b>${T("errors", "أخطاء")}</span><span><b>${mmss(r.t)}</b>${T("time", "الوقت")}</span></div>` : `<div class="m mu">${T("Solved before the record started", "حُلّت قبل بدء السجل")}</div>`)
        : lk ? `<div class="m mu"><ic-lock></ic-lock>⁣ ${esc(lockText(i))}</div>` : `<div class="m mu"><ic-play></ic-play>⁣ ${T("Open: continue this case", "مفتوحة: تابع هذه القضية")}</div>`;
      return `<button type="button" class="f ${st}" ${lk ? "disabled" : ""} data-go="${i}" aria-label="${esc(lvl(i) + " · " + caseName(i))}"><span class="tb">${String(i + 1).padStart(2, "0")}</span><small>${esc(lvl(i))}</small><b>${esc(caseName(i))}</b><em><ic-target></ic-target>⁣ ${esc(T(SK[i][0], SK[i][1]))}</em>${body}${dn ? `<i class="sv">${T("SOLVED", "محلولة")}</i>` : ""}</button>`;
    }).join("");
    const sk = s.skills.length ? s.skills.slice(0, 8).map(([d, p]) => `<div class="sb2"><span>${(typeof DE !== "undefined" && DE[d]) || "<ic-star></ic-star>⁣"} ${esc(t2(d))}</span><i><u style="width:${p}%"></u></i><b>${p}%</b></div>`).join("")
      : `<p class="mu">${T("Close your first case to see the skills you exercised.", "أغلق قضيتك الأولى لترى المهارات التي مارستها.")}</p>`;
    const cms = CMK.map(k => { const c = CM[k], on = R.k.includes(k); return `<div class="cm ${on ? "on" : ""}"><span class="i" aria-hidden="true">${on ? c[0] : "<ic-lock></ic-lock>⁣"}</span><span><b>${on ? esc(T(c[1], c[2])) : T("Hidden commendation", "وسام خفي")}</b><small>${esc(on ? T(c[3], c[4]) : T(c[5], c[6]))}</small></span></div>`; }).join("");
    const cred = all ? `<div class="cr"><canvas id="dd-cv" width="1200" height="675" role="img" aria-label="${T("Your Detective Credential", "بطاقة اعتماد المحقق")}"></canvas>
        <div class="crf"><label for="dd-nm">${T("Name on the credential (optional, stays on this device)", "الاسم على البطاقة (اختياري، يبقى على هذا الجهاز)")}</label><input id="dd-nm" maxlength="40" value="${esc(R.nm)}" placeholder="${T("Your name", "اسمك")}" autocomplete="name"><button type="button" class="pri" id="dd-dl"><ic-download></ic-download>⁣ ${T("Download credential (PNG)", "تنزيل البطاقة (PNG)")}</button></div></div>`
      : `<div class="cr lkc"><span aria-hidden="true"><ic-card></ic-card>⁣</span><p><b>${T("Detective Credential", "بطاقة اعتماد المحقق")}</b><br>${T(`Close all 10 cases to issue your credential. ${s.done}/10 closed so far.`, `أغلق القضايا العشر لتصدر بطاقتك. أُغلقت ${s.done}/10 حتى الآن.`)}</p></div>`;
    return `<div class="rc" role="dialog" aria-modal="true" aria-labelledby="dd-rt">
      <div class="hd"><div><span class="ey"><ic-cabinet></ic-cabinet>⁣ ${T("DETECTIVE RECORD", "سجل المحقق")}</span><h2 id="dd-rt">${esc(rankT(rank()))}</h2></div><button type="button" class="x" data-close aria-label="${T("Close", "إغلاق")}">✕</button></div>
      <div class="kp"><div><b>${s.done}<small>/10</small></b><span>${T("Cases closed", "قضايا مغلقة")}</span></div><div><b>${bd}<small>/${bdn}</small></b><span>${T("Badges", "الشارات")}</span></div><div><b>${R.k.length}<small>/${CMK.length}</small></b><span>${T("Commendations", "الأوسمة")}</span></div><div><b>${s.avg != null ? s.avg + "%" : "–"}</b><span>${T("Average score", "متوسط الدرجة")}</span></div></div>
      <h3><ic-folder></ic-folder>⁣ ${T("Cases", "القضايا")}</h3><div class="fs">${files}</div>
      <div class="two"><section><h3><ic-bars></ic-bars>⁣ ${T("Skills exercised", "المهارات التي مارستها")}</h3>${sk}</section><section><h3><ic-award></ic-award>⁣ ${T("Hidden commendations", "الأوسمة الخفية")}</h3><p class="mu sm">${T("Optional. They reward observation and never block progress.", "اختيارية، تكافئ الملاحظة ولا تعيق التقدم أبدًا.")}</p><div class="cms">${cms}</div></section></div>
      <h3 id="dd-crh"><ic-card></ic-card>⁣ ${T("Detective Credential", "بطاقة اعتماد المحقق")}</h3>${cred}</div>`;
  }
  function openRec(focusCase, toCred) {
    let el = document.getElementById("dd-rec");
    if (!el) {
      el = document.createElement("div"); el.id = "dd-rec"; document.body.appendChild(el);
      el.addEventListener("click", e => {
        if (e.target === el || e.target.closest("[data-close]")) return closeRec();
        const g = e.target.closest("[data-go]"); if (g && !g.disabled) { const i = +g.dataset.go; closeRec(); if (i !== C.n || !document.querySelector("#m .win")) start(i); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
        if (e.target.id === "dd-dl") download();
      });
      el.addEventListener("input", e => { if (e.target.id === "dd-nm") { R.nm = e.target.value.slice(0, 40); save(); draw(); } });
      el.addEventListener("keydown", e => { if (e.key === "Escape") { e.stopPropagation(); closeRec(); } if (e.key === "Tab") trap(e, el); });
    }
    if (!open) lastFocus = document.activeElement;
    el.innerHTML = recHTML(); el.className = "on"; open = true; document.documentElement.classList.add("dd-noscroll");
    draw();
    const tgt = toCred ? el.querySelector("#dd-crh") : focusCase != null ? el.querySelector(`[data-go="${focusCase}"]`) : null;
    if (tgt) tgt.scrollIntoView({ block: "center" });
    (el.querySelector("[data-close]") || el).focus({ preventScroll: !!tgt });
  }
  function closeRec() { const el = document.getElementById("dd-rec"); if (!el) return; el.className = ""; el.innerHTML = ""; open = false; document.documentElement.classList.remove("dd-noscroll"); if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  function trap(e, el) { const f = [...el.querySelectorAll("button:not(:disabled),input,[tabindex]")]; if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }

  /* ---------- Detective Credential (canvas, works offline) ---------- */
  function draw() {
    const cv = document.getElementById("dd-cv"); if (!cv) return;
    const go = () => paint(cv);
    if (document.fonts && document.fonts.load) Promise.all(["700 40px 'Bebas Neue'", "800 40px Cairo", "600 20px Inter", "400 20px 'Special Elite'"].map(f => document.fonts.load(f).catch(() => 0))
      .concat(["700 15px Cairo", "800 25px Cairo"].map(f => document.fonts.load(f, "اعتماد من المحللة شذى الحجيلي").catch(() => 0)))).then(go, go); else go();   // Arabic letters of the approval seal (also on English credentials)
  }
  function paint(cv) {
    const x = cv.getContext("2d"), W = 1200, H = 675, A = ar(), s = stats();
    const INK = "#25213B", CR = "#FFF9EF", PU = "#6C3FC5", GO = "#F2B84B", EM = "#16A085", CO = "#E85D75", PE = "#5964E0";
    const disp = (sz) => A ? `800 ${sz}px Cairo, sans-serif` : `${sz}px 'Bebas Neue', Inter, sans-serif`;
    const body = (sz, w = 600) => A ? `${w} ${sz}px Cairo, sans-serif` : `${w} ${sz}px Inter, sans-serif`;
    const X = v => A ? W - v : v; // mirror horizontal positions for Arabic
    x.setTransform(1, 0, 0, 1, 0, 0); x.direction = A ? "rtl" : "ltr"; x.textAlign = "start"; x.textBaseline = "alphabetic";
    x.fillStyle = CR; x.fillRect(0, 0, W, H);
    x.globalAlpha = .07; x.fillStyle = INK; for (let i = 24; i < W; i += 24) for (let j = 24; j < H; j += 24) { x.beginPath(); x.arc(i, j, 1.2, 0, 6.3); x.fill(); } x.globalAlpha = 1;
    x.lineWidth = 6; x.strokeStyle = INK; x.strokeRect(18, 18, W - 36, H - 36);
    // side band
    x.fillStyle = PU; x.fillRect(A ? W - 18 - 300 : 18, 18, 300, H - 36); x.strokeRect(A ? W - 18 - 300 : 18, 18, 300, H - 36);
    // emblem in band
    const cx = A ? W - 168 : 168, cy = 250;
    x.fillStyle = INK; x.beginPath(); x.arc(cx, cy + 6, 96, 0, 6.3); x.fill();
    x.fillStyle = CR; x.beginPath(); x.arc(cx, cy, 96, 0, 6.3); x.fill(); x.lineWidth = 5; x.stroke();
    x.strokeStyle = GO; x.lineWidth = 4; x.setLineDash([6, 10]); x.beginPath(); x.arc(cx, cy, 116, 0, 6.3); x.stroke(); x.setLineDash([]);
    [[EM, 30], [PE, 46], [GO, 62]].forEach(([c, h], i) => { x.fillStyle = c; x.fillRect(cx - 34 + i * 22, cy + 30 - h, 16, h); x.strokeStyle = INK; x.lineWidth = 3; x.strokeRect(cx - 34 + i * 22, cy + 30 - h, 16, h); });
    x.strokeStyle = INK; x.lineWidth = 9; x.beginPath(); x.arc(cx - 6, cy - 6, 52, 0, 6.3); x.stroke(); x.lineCap = "round"; x.lineWidth = 16; x.beginPath(); x.moveTo(cx + 32, cy + 32); x.lineTo(cx + 66, cy + 66); x.stroke(); x.strokeStyle = CO; x.lineWidth = 7; x.beginPath(); x.moveTo(cx + 34, cy + 34); x.lineTo(cx + 64, cy + 64); x.stroke(); x.lineCap = "butt";
    x.fillStyle = CR; x.textAlign = "center"; x.font = "40px 'Bebas Neue', Inter, sans-serif"; x.fillText("DATA DETECTIVE", cx, 440);
    x.font = body(18, 500); x.globalAlpha = .85; x.fillText(T("Interactive analytical investigation", "تحقيق تحليلي تفاعلي"), cx, 474); x.globalAlpha = 1;
    x.fillStyle = GO; x.font = disp(A ? 26 : 34); x.fillText(`★ ${s.done} / 10 ★`, cx, 560);
    // main column
    const L = A ? W - 360 : 360; x.textAlign = "start";
    x.fillStyle = PU; x.font = A ? body(22, 800) : `400 22px 'Special Elite', monospace`; x.fillText(T("DETECTIVE CREDENTIAL · ALL CASES CLOSED", "بطاقة اعتماد المحقق · جميع القضايا مغلقة"), L, 92);
    x.fillStyle = INK; x.font = body(A ? 40 : 38, 800); x.fillText(R.nm.trim() || T("Data Detective", "محقق البيانات"), L, 156);
    x.fillStyle = INK; x.font = disp(A ? 54 : 78); x.fillText(rankT(rank()), L, A ? 236 : 240);
    // stat tiles
    const tiles = [[`${s.done}/10`, T("Cases closed", "قضايا مغلقة"), EM], [`${S.bd.size}/${Object.keys(BD).length}`, T("Badges", "الشارات"), GO], [`${R.k.length}/${CMK.length}`, T("Commendations", "الأوسمة"), CO], [s.avg != null ? s.avg + "%" : "–", T("Average score", "متوسط الدرجة"), PE]];
    tiles.forEach(([v, l, c], i) => { const w = 190, gx = 16, px = A ? L - (i + 1) * w - i * gx + w : L + i * (w + gx), left = A ? px - w : px;
      x.fillStyle = INK; x.fillRect(left + 5, 280 + 5, w, 104); x.fillStyle = "#fff"; x.fillRect(left, 280, w, 104); x.lineWidth = 4; x.strokeStyle = INK; x.strokeRect(left, 280, w, 104);
      x.fillStyle = c; x.fillRect(left, 280, w, 10); x.strokeRect(left, 280, w, 10);
      x.fillStyle = INK; x.textAlign = "center"; x.font = disp(A ? 38 : 50); x.fillText(v, left + w / 2, A ? 346 : 350); x.font = body(17, 600); x.fillText(l, left + w / 2, 372); x.textAlign = "start"; });
    // top skills
    x.fillStyle = INK; x.font = body(20, 800); x.fillText(T("STRONGEST SKILLS", "أقوى المهارات"), L, 438);
    s.skills.slice().sort((a, b) => b[1] - a[1] || b[2] - a[2]).slice(0, 3).forEach(([d, p], i) => {
      const y = 472 + i * 40, bw = 300, bx = A ? L - 400 - bw : L + 400;
      x.fillStyle = INK; x.font = body(21, 600); x.fillText(t2(d), L, y + 6);
      x.fillStyle = "#fff"; x.fillRect(bx, y - 12, bw, 22); x.lineWidth = 3; x.strokeStyle = INK; x.strokeRect(bx, y - 12, bw, 22);
      x.fillStyle = [PU, EM, GO][i]; const fw = Math.max(4, bw * p / 100); x.fillRect(A ? bx + bw - fw : bx, y - 12, fw, 22); x.strokeRect(bx, y - 12, bw, 22);
      x.fillStyle = INK; x.font = body(19, 800); x.textAlign = A ? "right" : "left"; x.direction = "ltr"; x.fillText(p + "%", A ? bx - 14 : bx + bw + 14, y + 6); x.direction = A ? "rtl" : "ltr"; x.textAlign = "start";
    });
    // footer + stamp
    const dt = new Date(Math.max(...Object.values(R.c).map(r => r.d || 0), 0) || Date.now());
    x.fillStyle = INK; x.globalAlpha = .7; x.font = body(17, 500);
    x.fillStyle = PU; x.font = body(17, 800); x.fillText("★ " + T("In-game achievement", "إنجاز داخل اللعبة"), L, 600); x.fillStyle = INK; x.font = body(17, 500);
    x.fillText(T("Issued", "تاريخ الإصدار:") + " " + dt.toLocaleDateString(A ? "ar-u-ca-gregory-nu-latn" : "en-GB", { year: "numeric", month: "long", day: "numeric" }) + "  ·  DATA DETECTIVE", L, 628); x.globalAlpha = 1;
    // approval seal of the creator: rosette medallion + double-bordered plate, deep purple ink
    x.save(); x.translate(A ? 180 : W - 180, 608); x.rotate(-0.04); x.globalAlpha = .95;
    const DP = "#4B2C9B", rr = (l, t, w, h, r) => { x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.closePath(); };
    rr(-84, -34, 224, 68, 12); x.fillStyle = "rgba(108,63,197,.07)"; x.fill(); x.strokeStyle = DP; x.lineWidth = 4; x.stroke();
    rr(-78, -28, 212, 56, 8); x.lineWidth = 1.5; x.stroke();
    const mx = -108; x.beginPath(); for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2, r = 36 + 2.4 * Math.cos(a * 20); x.lineTo(mx + r * Math.cos(a), r * Math.sin(a)); } x.closePath(); x.fillStyle = DP; x.fill();
    x.strokeStyle = GO; x.lineWidth = 2; x.beginPath(); x.arc(mx, 0, 28.5, 0, 6.3); x.stroke();
    x.strokeStyle = CR; x.lineCap = "round"; x.lineWidth = 4.5; x.beginPath(); x.arc(mx - 4, -4, 12, 0, 6.3); x.stroke(); x.lineWidth = 5.5; x.beginPath(); x.moveTo(mx + 5, 5); x.lineTo(mx + 14, 14); x.stroke();
    x.strokeStyle = GO; x.lineWidth = 3; x.lineJoin = "round"; x.beginPath(); x.moveTo(mx - 10, -4); x.lineTo(mx - 5.5, 1); x.lineTo(mx + 2, -9); x.stroke(); x.lineCap = "butt"; x.lineJoin = "miter";
    x.fillStyle = DP; x.textAlign = "center"; x.direction = "rtl";
    x.font = "700 15px Cairo, sans-serif"; x.fillText("اعتماد من المحللة", 30, -11);
    x.fillStyle = GO; [-50, 110].forEach(dx => { x.beginPath(); x.moveTo(dx, -20); x.lineTo(dx + 4, -16); x.lineTo(dx, -12); x.lineTo(dx - 4, -16); x.closePath(); x.fill(); });
    x.fillStyle = DP; x.font = "800 25px Cairo, sans-serif"; x.fillText("شذى الحجيلي", 30, 17); x.restore();
  }
  function download() {
    const cv = document.getElementById("dd-cv"); if (!cv) return; paint(cv);
    const a = document.createElement("a"); a.download = "data-detective-credential.png";
    try { a.href = cv.toDataURL("image/png"); document.body.appendChild(a); a.click(); a.remove(); }
    catch (e) { try { if (typeof toast === "function") toast(T("The image could not be created in this browser.", "تعذّر إنشاء الصورة في هذا المتصفح."), "co"); } catch (x) {} }
  }

  /* ---------- entry points: sidebar link, finale button ---------- */
  function upLink() {
    const a = document.getElementById("dd-recl"); if (!a) return;
    a.querySelector("span").innerHTML = T("<ic-cabinet></ic-cabinet>⁣ Detective Record", "<ic-cabinet></ic-cabinet>⁣ سجل المحقق");
    a.querySelector("b").textContent = `${S.done.filter(x => x).length}/10`;
  }
  function addLink() {
    if (document.getElementById("dd-recl")) return upLink();
    const prof = document.querySelector('aside a[onclick*="ov(\'p\')"]'); if (!prof) return;
    const a = document.createElement("a"); a.href = "#"; a.id = "dd-recl"; a.innerHTML = "<span></span><b></b>";
    a.addEventListener("click", e => { e.preventDefault(); openRec(); });
    prof.after(a); upLink();
  }
  function finale() {
    const cta = document.querySelector("#m [data-fin] .fz-cta"); if (!cta || cta.querySelector(".dd-fcr")) return;
    const b = document.createElement("button"); b.type = "button"; b.className = "fz-gh dd-fcr"; b.innerHTML = T("<ic-card></ic-card>⁣ YOUR DETECTIVE CREDENTIAL", "<ic-card></ic-card>⁣ بطاقة اعتماد المحقق");
    b.onclick = () => openRec(null, true); cta.prepend(b);
  }
  addLink();
  new MutationObserver(finale).observe(document.getElementById("m"), { childList: true });
  finale();
  addEventListener("hashchange", () => setTimeout(() => { upLink(); const f = document.querySelector(".dd-fcr"); if (f) f.innerHTML = T("<ic-card></ic-card>⁣ YOUR DETECTIVE CREDENTIAL", "<ic-card></ic-card>⁣ بطاقة اعتماد المحقق"); const r = document.querySelector("#m .dd-recb"); if (r) r.innerHTML = T("<ic-cabinet></ic-cabinet>⁣ Detective Record", "<ic-cabinet></ic-cabinet>⁣ سجل المحقق"); if (open) openRec(); }, 30));
  window.DDRecord = { open: openRec, close: closeRec };
})();
