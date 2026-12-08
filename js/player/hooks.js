/* ==========================================================================
   DATA DETECTIVE — player hooks (observe the game, never change it)
   --------------------------------------------------------------------------
   Same pattern as js/record.js: wraps the game's global functions, calls the
   original first with the same arguments, then only READS S / C.
   • start(n)  → "case started"   (only if the game really opened case n)
   • report()  → "case completed" + Investigation Score (once per play of a case)
   • SAVE()    → new badges       (the game saves whenever a badge is awarded)
   Never calls Math.random, never writes S, C, the DOM of the game, or its storage.
   ========================================================================== */
(function () {
  "use strict";
  if (typeof S === "undefined" || typeof report !== "function" || typeof start !== "function" || !window.DDP) return;
  const P = window.DDP, R = P.R;
  const reported = new WeakSet();                 // one completion event per play of a case
  let lastBadges = S.bd ? S.bd.size : 0, inReport = false;

  const _start = window.start;
  window.start = function (n) {
    const before = C;
    const r = _start.apply(this, arguments);
    try { if (C !== before && C && C.n === n) P.enqueue({ t: "start", c: n }); } catch (e) { }
    return r;
  };

  const _report = window.report;
  window.report = function () {
    const play = C;
    let r;
    inReport = true;                              // the game saves inside report(): send the case first, then its badges
    try { r = _report.apply(this, arguments); } finally { inReport = false; }
    try {
      if (play && !reported.has(play) && Number.isInteger(play.n) && S.done[play.n]) {
        reported.add(play);
        P.enqueue({ t: "done", c: play.n, q: R.quality(play.dim) });
      }
      if (S.bd.size !== lastBadges) { lastBadges = S.bd.size; P.enqueue({ t: "bd" }); }
    } catch (e) { }
    return r;
  };

  const _save = window.SAVE;
  if (typeof _save === "function") window.SAVE = function () {
    const r = _save.apply(this, arguments);
    try { if (!inReport && S.bd && S.bd.size !== lastBadges) { lastBadges = S.bd.size; P.enqueue({ t: "bd" }); } } catch (e) { }
    return r;
  };

  // restart wipes the game's local progress; leaderboard points already earned stay (approved rule)
  const _rst = window.rstDo;
  if (typeof _rst === "function") window.rstDo = function () { const r = _rst.apply(this, arguments); try { lastBadges = S.bd.size; } catch (e) { } return r; };
})();
