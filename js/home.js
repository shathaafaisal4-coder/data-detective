/* DATA DETECTIVE — homepage. Every tile opens a screen that already exists in the game;
   the homepage only reads saved progress and never writes it. */
(function () {
  "use strict";
  const boot = window.DDBoot || { done() { } };
  if (typeof S === "undefined" || typeof start !== "function") return boot.done();
  const doc = document, html = doc.documentElement;

  const icon = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const TILES = [
    ["start", "#fff", "Start Investigation", "ابدأ التحقيق", '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>'],
    ["library", "#F2B84B", "Case Library", "مكتبة القضايا", '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'],
    ["badges", "#F2B84B", "Achievements", "الإنجازات", '<circle cx="12" cy="9" r="6"/><path d="M9 14.2 7.5 22 12 19.5 16.5 22 15 14.2"/>'],
    ["profile", "#fff", "My Profile", "ملفي", '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>'],
    ["help", "#fff", "Help Center", "مركز المساعدة", '<circle cx="12" cy="12" r="9"/><path d="M9.4 9a2.7 2.7 0 1 1 3.8 2.5c-.8.4-1.2 1-1.2 2M12 17.2v.1"/>']
  ];

  const el = doc.createElement("div");
  el.id = "dd-home"; el.hidden = true;
  doc.body.appendChild(el);

  function draw() {
    const ar = LG === "ar", T = (e, a) => ar ? a : e;
    const total = CASES.length, solved = S.done.filter(Boolean).length;
    el.innerHTML = `<div class="hw">
      <div class="hh">${typeof TZL === "string" ? TZL : ""}
        <h1 class="dv-t">DATA <span>DETECTIVE</span></h1>
        <p class="sub">${T("Read the evidence. Find the truth in the data.", "اقرأ الأدلة، واكشف الحقيقة في البيانات.")}</p></div>
      <nav aria-label="${T("Main menu", "القائمة الرئيسية")}">${TILES.map(([k, c, en, a, p]) =>
        `<button type="button" class="tile${k === "start" ? " go" : ""}" data-k="${k}"><i style="--c:${c}">${icon(p)}</i><span>${T(en, a)}</span></button>`).join("")}</nav>
      <div class="pg"><div><span>${T("Cases solved", "القضايا المحلولة")}</span><span dir="ltr">${solved} / ${total}</span></div>
        <u role="progressbar" aria-label="${T("Cases solved", "القضايا المحلولة")}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${solved}"><b style="width:${100 * solved / total}%"></b></u></div>
      <div class="lng" role="group" aria-label="Language / اللغة">
        <button type="button" data-l="ar" lang="ar" aria-pressed="${ar}">العربية</button>
        <button type="button" data-l="en" lang="en" aria-pressed="${!ar}">English</button></div></div>`;
  }

  function show() {
    const ov = doc.getElementById("ov"); if (ov) ov.style.display = "none";
    draw(); el.hidden = false; html.classList.add("dd-home"); el.scrollTop = 0;
  }
  function hide() { el.hidden = true; html.classList.remove("dd-home"); }

  const GO = {
    start() { hide(); window.scrollTo(0, 0); },
    library() { if (window.DDRecord) DDRecord.open(); else hide(); },
    badges() { ov("b"); },
    profile() { if (window.DDPUI) DDPUI.open("profile"); else ov("p"); },
    help() { hide(); tut(0); window.scrollTo(0, 0); }
  };

  el.addEventListener("click", e => {
    const l = e.target.closest("[data-l]");
    if (l) { if (l.dataset.l !== LG) location.hash = "#" + l.dataset.l; return; }
    const t = e.target.closest("[data-k]"); if (t) GO[t.dataset.k]();
  });

  // any route that opens a case (case library, player journey, restart) leaves the homepage
  const _start = window.start;
  window.start = function () { const r = _start.apply(this, arguments); hide(); return r; };

  addEventListener("hashchange", () => setTimeout(() => {
    if (el.hidden) return;
    const k = doc.activeElement && doc.activeElement.closest && doc.activeElement.closest("#dd-home [data-l]");
    const l = k && k.dataset.l;
    draw(); if (l) el.querySelector(`[data-l="${l}"]`).focus();
  }, 0));

  // "continue" on the case already open does not call start(), so leave the homepage on the click itself
  // (case library and player journey buttons; the journey lives in a shadow root, hence composedPath)
  doc.addEventListener("click", e => {
    const t = !el.hidden && e.composedPath()[0];
    if (t && t.closest && t.closest('#dd-rec [data-go], [data-act="play"]')) hide();
  }, true);

  window.DDHome = { show, hide };
  show();
  boot.done();
})();
