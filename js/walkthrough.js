/* Case 05 walkthrough: a practice copy that demonstrates ONE connection (baggage scan and cargo desk note).
   It only reads the current flight's figures through evd() and LKT(). It never calls the case's own
   actions and writes nothing to the case file, score, mistakes, history or saved progress. */
(() => {
  "use strict";
  const T = (en, ar) => (LG == "ar" ? ar : en);
  let root = null, step = 0, opener = null;

  // what each step shows on the practice copy, and which control the player presses
  const STEPS = [
    { say: () => T("Practise one connection. Nothing you do here is saved or scored.", "تدرّب على ربط واحد. لا شيء تفعله هنا يُحفظ أو يُحتسب.") },
    { hit: "bags", say: () => T("Click a source to open it and read it.", "انقر على مصدر لتفتحه وتقرأه.") },
    { hit: "add", say: () => T("Add it to your case file. It appears on the board.", "أضفه إلى ملف القضية. سيظهر على اللوحة.") },
    { hit: "cargo", say: () => T("The first clue opened a new lead. Open it.", "فتح لك الدليل الأول خيطًا جديدًا. افتحه.") },
    { hit: "add", say: () => T("Add this second source to your case file.", "أضف هذا المصدر الثاني إلى ملف القضية.") },
    { hit: "node-cargo", say: () => T("On the board, click one clue…", "على اللوحة، انقر على دليل…") },
    { hit: "node-bags", say: () => T("…then the other one, to link them.", "…ثم على الآخر لتربط بينهما.") },
    { hit: "verify", say: () => T("A link is unverified until you check it.", "الربط غير متحقَّق منه حتى تفحصه.") },
    { say: () => T("The two bag counts match. Now find the other links yourself.", "تطابق عدد الحقائب في المصدرين. ابحث الآن عن الروابط الأخرى بنفسك.") }
  ];
  const LAST = STEPS.length - 1;

  const CSS = `
  .ddw{position:fixed;inset:0;z-index:2000;background:rgba(37,33,59,.62);display:flex;align-items:center;justify-content:center;padding:12px}
  .ddw-box{background:#FFF9EF;border:2px solid #25213B;border-radius:16px;box-shadow:0 4px 0 #25213B;width:min(860px,100%);max-height:100%;display:flex;flex-direction:column;overflow:hidden}
  .ddw-top,.ddw-foot{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding:12px 16px;background:#fff}
  .ddw-top{border-bottom:2px solid #25213B}.ddw-foot{border-top:2px solid #25213B}
  .ddw-say{flex:1 1 260px;margin:0;font-weight:700}
  .ddw-stage{position:relative;overflow:auto;padding:16px;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:14px;align-items:start}
  .ddw-pane{background:#fff;border:2px solid #25213B;border-radius:12px;padding:12px;min-width:0}
  .ddw-srcs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}
  .ddw-stage button{min-height:44px}
  .ddw-src.on{background:var(--g2);border-color:#16A085}
  .ddw-board{display:flex;flex-direction:column;align-items:center;gap:0;min-height:150px;justify-content:center}
  .ddw-line{width:0;height:36px;border-inline-start:4px dashed #5964E0}.ddw-line.ok{border-inline-start:5px solid #16A085}.ddw-line.none{visibility:hidden}
  .ddw-node.sel{outline:4px solid #6C3FC5}
  .ddw-stage [data-hit]:not([disabled]){box-shadow:0 0 0 4px #F2B84B;animation:ddw-p 1.4s ease-in-out infinite}
  @keyframes ddw-p{50%{box-shadow:0 0 0 8px rgba(242,184,75,.45)}}
  .ddw-ptr{position:absolute;width:30px;height:30px;pointer-events:none;z-index:3;transition:left .45s ease,top .45s ease}
  @media (max-width:640px){.ddw{padding:0}.ddw-box{height:100%;border-radius:0}.ddw-stage{grid-template-columns:minmax(0,1fr)}}
  @media (prefers-reduced-motion:reduce){.ddw-ptr{transition:none}.ddw-stage [data-hit]:not([disabled]){animation:none}}`;
  const style = document.createElement("style");
  style.textContent = CSS;
  document.head.appendChild(style);

  function paint() {
    if (!root) return;
    const s = STEPS[step], done = step >= LAST;
    const have = { bags: step >= 3, cargo: step >= 5 };               // added to the practice case file
    const seen = step >= 4 ? "cargo" : step >= 2 ? "bags" : null;     // source currently open
    const inFile = seen && have[seen];
    const linked = step >= 7, checked = step >= LAST;
    const hit = k => (s.hit === k ? " data-hit" : " disabled");
    const src = id => `<button type="button" class="ddw-src${have[id] ? " on" : ""}" data-k="${id}"${hit(id)}>${EVN[id]}</button>`;
    const node = id => have[id] ? `<button type="button" class="ddw-node${step === 6 && id === "cargo" ? " sel" : ""}" data-k="node-${id}"${hit("node-" + id)}>${EVN[id]}</button>` : "";
    root.innerHTML = `<div class="ddw-box" role="dialog" aria-modal="true" aria-labelledby="ddw-t">
      <div class="ddw-top"><b id="ddw-t">${T("Practice: connect two clues", "تمرين: اربط دليلين")}</b><span class="mu">${step && !done ? T(`Step ${step} of ${LAST - 1}`, `الخطوة ${step} من ${LAST - 1}`) : ""}</span><button type="button" data-a="exit">${done ? T("Close", "إغلاق") : T("Exit", "خروج")}</button></div>
      <div class="ddw-stage">
        <div class="ddw-pane"><div class="ddw-srcs">${src("bags")}${step >= 3 ? src("cargo") : ""}</div>
          ${seen ? `<div class="out">${evd(seen)}</div>${inFile ? "" : `<p><button type="button" class="alt" data-k="add"${hit("add")}><ic-pin></ic-pin>\u2063 ADD TO CASE FILE</button></p>`}` : ""}</div>
        <div class="ddw-pane"><b class="sm">${T("Practice board", "لوحة التمرين")}</b><div class="ddw-board">${node("cargo")}<div class="ddw-line${checked ? " ok" : linked ? "" : " none"}"></div>${node("bags")}</div>
          ${linked && !checked ? `<p><button type="button" data-k="verify"${hit("verify")}><ic-check></ic-check>\u2063 VERIFY</button></p>` : ""}
          ${checked ? `<div class="out"><b><ic-dot-ok></ic-dot-ok>\u2063 SUPPORTED</b><p>${LKT("bags", "cargo")}</p></div>` : ""}</div>
      </div>
      <div class="ddw-foot"><p class="ddw-say" role="status">${s.say()}</p>
        ${step ? `<button type="button" data-a="back">${T("Back", "السابق")}</button>` : `<button type="button" data-a="exit">${T("Skip", "تخطي")}</button>`}
        <button type="button" class="pri" data-a="${done ? "again" : "next"}">${step === 0 ? T("Start", "ابدأ") : done ? T("Replay", "إعادة") : T("Next", "التالي")}</button></div></div>`;
    point();
  }

  // the visible pointer sits on the control to press; focus goes there too, so Enter works
  function point() {
    requestAnimationFrame(() => {
      if (!root) return;
      const stage = root.querySelector(".ddw-stage"), el = stage.querySelector("[data-hit]");
      if (!el) { root.querySelector(".ddw-foot .pri").focus(); return; }
      el.scrollIntoView({ block: "nearest" });
      const a = el.getBoundingClientRect(), b = stage.getBoundingClientRect();
      const p = document.createElement("div");
      p.className = "ddw-ptr";
      p.setAttribute("aria-hidden", "true");
      p.innerHTML = '<svg viewBox="0 0 24 24" width="30" height="30"><path d="M5 2l14 11h-7l4 8-3 1.5-4-8-4 5z" fill="#fff" stroke="#25213B" stroke-width="1.8" stroke-linejoin="round"/></svg>';
      p.style.left = a.left - b.left + stage.scrollLeft + a.width * 0.72 + "px";
      p.style.top = a.top - b.top + stage.scrollTop + a.height * 0.55 + "px";
      stage.appendChild(p);
      el.focus({ preventScroll: true });
    });
  }

  function go(n) { step = Math.max(0, Math.min(LAST, n)); paint(); }

  function close() {
    if (!root) return;
    root.remove();
    root = null;
    document.removeEventListener("keydown", keys, true);
    opener && opener.isConnected && opener.focus();
  }

  function keys(e) {
    if (e.key === "Escape") { e.preventDefault(); close(); return; }
    if (e.key !== "Tab") return;
    const f = [...root.querySelectorAll("button:not([disabled])")], i = f.indexOf(document.activeElement);
    e.preventDefault();
    f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  }

  function click(e) {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    if (b.dataset.a === "exit") close();
    else if (b.dataset.a === "back") go(step - 1);
    else if (b.dataset.a === "again") go(1);
    else if (b.dataset.a === "next" || b.hasAttribute("data-hit")) go(step + 1);
  }

  function open(from) {
    if (root || typeof C !== "object" || !C || C.n !== 4) return;
    opener = from || null;
    step = 0;
    root = document.createElement("div");
    root.className = "ddw";
    root.addEventListener("click", click);
    document.addEventListener("keydown", keys, true);
    document.body.appendChild(root);
    paint();
  }

  addEventListener("hashchange", () => setTimeout(paint, 0));
  window.DDWalk = { open, close };
})();
