/* ==========================================================================
   DATA DETECTIVE — presentation & motion layer
   - Observes what the game renders and animates it. It never calls game
     functions and never writes game state: it only READS S / C / isL.
   - Never splits or rewrites game text (the Arabic translation layer works on
     text nodes, so text is animated only as whole elements).
   - Local libraries: GSAP (+CustomEase), lottie-web (light), tsParticles
     confetti, Apache ECharts (lazy-loaded on debrief screens only).
   - prefers-reduced-motion: no intro, no confetti, no motion; content is shown
     immediately.
   ========================================================================== */
(() => {
  "use strict";
  const doc = document, html = doc.documentElement;
  const M = doc.getElementById("m");
  if (!M) return;

  /* Randomness isolation: the presentation libraries (vendor/*) draw from a private
     generator, so the game's own Math.random sequence (seed, trace clock) is exactly
     what it would be without this layer. Game calls go straight to the native function. */
  (() => {
    const native = Math.random;
    let ps = 4242;
    const priv = () => { ps = (ps * 16807) % 2147483647; return ps / 2147483647; };
    Math.random = function random() {
      return /[\/]vendor[\/]/.test(new Error().stack || "") ? priv() : native();
    };
  })();

  const RMQ = matchMedia("(prefers-reduced-motion: reduce)");
  const reduced = () => RMQ.matches;
  const G = typeof gsap !== "undefined" ? gsap : null;
  const motion = () => !!G && !reduced();
  if (G && window.CustomEase) {
    gsap.registerPlugin(CustomEase);
    CustomEase.create("dd", "M0,0 C0.2,0.8 0.2,1 1,1");          // = --dd-ease
    CustomEase.create("ddIn", "M0,0 C0.55,0 0.75,0.3 1,1");
  }
  const EASE = G && window.CustomEase ? "dd" : "power3.out";
  const rtl = () => html.dir === "rtl";
  const ar = () => html.lang === "ar";
  const COLORS = ["#6C3FC5", "#F2B84B", "#16A085", "#E85D75", "#5964E0", "#FFF9EF"];

  /* ---------- read-only game state ---------- */
  const snap = () => {
    try { return { done: S.done.slice(), solved: S.done.filter(Boolean).length, bd: S.bd.size }; }
    catch (e) { return { done: [], solved: 0, bd: 0 }; }
  };
  const locked = i => { try { return isL(i); } catch (e) { return false; } };
  let last = snap();

  /* ==========================================================================
     SOUND — tiny synthesized cues (no files, no music, nothing autoplays).
     Toggle in the header, remembered on this device.
     ========================================================================== */
  const SK = "dd_sound";
  let sndOn = (() => { try { return localStorage.getItem(SK) !== "0"; } catch (e) { return true; } })();
  let ac = null;
  const actx = () => {
    if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac = new A(); }
    if (ac.state === "suspended") ac.resume();
    return ac;
  };
  function tone(f, at, dur, type = "triangle", g = .04, slide = 0) {
    const c = actx(); if (!c) return;
    const t = c.currentTime + at, o = c.createOscillator(), v = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.linearRampToValueAtTime(f + slide, t + dur);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .012);
    v.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(v).connect(c.destination); o.start(t); o.stop(t + dur + .02);
  }
  const SFX = {
    tap: () => tone(1250, 0, .05, "triangle", .016),
    open: () => tone(660, 0, .12, "sine", .022, 260),
    good: () => { tone(659.3, 0, .16, "triangle", .045); tone(987.8, .09, .3, "triangle", .045); },
    bad: () => { tone(233, 0, .2, "sine", .06, -30); tone(174.6, .13, .28, "sine", .05, -16); },
    warn: () => { tone(523.3, 0, .1, "triangle", .03); tone(493.9, .12, .16, "triangle", .028); },
    unlock: () => { tone(784, 0, .1, "triangle", .03); tone(1174.7, .08, .22, "triangle", .03); },
    badge: () => [523.3, 659.3, 784, 1046.5].forEach((f, i) => tone(f, i * .075, .34, "triangle", .04)),
    solve: () => {
      [392, 523.3, 659.3, 784].forEach((f, i) => tone(f, i * .09, .36, "triangle", .042));
      [523.3, 659.3, 784].forEach(f => tone(f, .42, 1.1, "sine", .024));
    },
  };
  const play = k => { if (!sndOn) return; try { SFX[k] && SFX[k](); } catch (e) { } };

  /* ==========================================================================
     EFFECTS — confetti (tsParticles) and Lottie
     ========================================================================== */
  // the confetti engine gets its own random source, so the game's Math.random sequence is never touched
  try {
    let cs = 99991;
    const own = () => { cs = (cs * 16807) % 2147483647; return cs / 2147483647; };
    const I = window.__tsParticlesInternals;
    I && I.bundles && I.bundles.confetti && I.bundles.confetti.setRandom && I.bundles.confetti.setRandom(own);
  } catch (e) { }
  function confettiAt(x, y, o = {}) {
    if (reduced() || typeof confetti !== "function") return;
    try {
      confetti(Object.assign({
        particleCount: 60, spread: 70, startVelocity: 34, gravity: 1, decay: .92, ticks: 190, scalar: .9,
        origin: { x: x / innerWidth, y: y / innerHeight }, colors: COLORS, zIndex: 60, disableForReducedMotion: true,
      }, o));
    } catch (e) { }
  }
  const LD = k => window.DD_LOTTIE && DD_LOTTIE[k] ? JSON.parse(JSON.stringify(DD_LOTTIE[k])) : null;
  function lottieIn(el, k, o = {}) {
    if (!window.lottie || !LD(k)) return null;
    const a = lottie.loadAnimation({ container: el, renderer: "svg", loop: !!o.loop, autoplay: !reduced(), animationData: LD(k), rendererSettings: { preserveAspectRatio: "xMidYMid meet" } });
    if (reduced()) a.addEventListener("DOMLoaded", () => a.goToAndStop(a.totalFrames - 1, true));
    return a;
  }
  function burstAt(x, y, scale = 1) {
    if (reduced() || !window.lottie) return;
    const d = doc.createElement("div");
    d.className = "dd-burst"; d.setAttribute("aria-hidden", "true");
    d.style.left = x + "px"; d.style.top = y + "px"; d.style.transform = `scale(${scale})`;
    doc.body.appendChild(d);
    const a = lottieIn(d, "burst");
    if (!a) return d.remove();
    a.addEventListener("complete", () => { a.destroy(); d.remove(); });
  }
  const center = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const visible = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; };
  function ring(el, color = "rgba(242,184,75,.85)", reps = 1) {
    if (!motion() || !el) return;
    const base = getComputedStyle(el).boxShadow;
    const b = base && base !== "none" ? base + ", " : "";
    G.fromTo(el, { boxShadow: `${b}0 0 0 0 ${color}` }, {
      boxShadow: `${b}0 0 0 16px ${color.replace(/[\d.]+\)$/, "0)")}`,
      duration: .9, ease: "power2.out", repeat: reps - 1, clearProps: "boxShadow",
    });
  }

  /* ==========================================================================
     SHELL — sound toggle, transition bar, progress pips, map states
     ========================================================================== */
  const header = doc.querySelector(".wk > header");
  const bar = doc.createElement("i");
  bar.id = "dd-bar"; bar.setAttribute("aria-hidden", "true");
  header && header.appendChild(bar);

  const snd = doc.createElement("button");
  snd.type = "button"; snd.id = "dd-snd";
  snd.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#25213B" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="#F2B84B"/><path class="w" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/><path class="x" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
  const sndLabel = () => {
    snd.setAttribute("aria-pressed", sndOn ? "true" : "false");
    snd.setAttribute("aria-label", ar() ? (sndOn ? "المؤثرات الصوتية: تعمل" : "المؤثرات الصوتية: متوقفة") : (sndOn ? "Sound effects: on" : "Sound effects: off"));
    snd.title = snd.getAttribute("aria-label");
  };
  snd.addEventListener("click", () => {
    sndOn = !sndOn; try { localStorage.setItem(SK, sndOn ? "1" : "0"); } catch (e) { }
    sndLabel(); if (sndOn) play("unlock");
  });
  const lgb = doc.getElementById("lgb");
  if (lgb && lgb.parentNode) lgb.after(snd);
  sndLabel();
  addEventListener("hashchange", () => setTimeout(() => { sndLabel(); refreshRadar(); }, 0));

  // progress pips under the "Cases" label (digits + shapes only)
  const nl2 = doc.querySelector("aside .nl2");
  const pips = doc.createElement("div");
  pips.className = "dd-pips"; pips.setAttribute("aria-hidden", "true");
  nl2 && nl2.after(pips);

  let mapPrev = null, rankPrev = null, curPrev = null;
  function decorateMap(initial) {
    const nav = doc.getElementById("nav"); if (!nav) return;
    const btns = [...nav.querySelectorAll(":scope > button")];
    const s = snap(), now = [];
    let cur = -1; try { cur = C.n; } catch (e) { }
    btns.forEach((b, i) => {
      const lk = b.disabled || locked(i), dn = !!s.done[i];
      const state = lk ? "lock" : dn ? "done" : "open";
      now.push(state);
      b.classList.toggle("dd-done", dn && !lk);
      b.classList.toggle("dd-open", !lk && !dn);
      if (!initial && mapPrev && mapPrev[i] && mapPrev[i] !== state && motion()) {
        const mi = b.querySelector(".mi");
        if (state === "open" && mapPrev[i] === "lock") {
          G.fromTo(mi, { scale: .4, rotation: -30 }, { scale: 1, rotation: 0, duration: .7, ease: "back.out(2.2)", delay: .6, clearProps: "transform" });
          setTimeout(() => { ring(b, "rgba(242,184,75,.9)", 2); play("unlock"); }, 600);
        } else if (state === "done") {
          G.fromTo(mi, { scale: .5 }, { scale: 1, duration: .6, ease: "back.out(2.4)", delay: .3, clearProps: "transform" });
        }
      }
    });
    mapPrev = now;
    // phones/tablets: the map is a horizontal strip — keep the current case in view (strip scroll only)
    if (cur !== curPrev && nav.scrollWidth > nav.clientWidth + 4 && getComputedStyle(nav).flexDirection === "row") {
      const b = btns[cur];
      if (b) {
        const nr = nav.getBoundingClientRect(), br = b.getBoundingClientRect();
        nav.scrollTo({ left: nav.scrollLeft + (br.left + br.width / 2) - (nr.left + nr.width / 2), behavior: initial || reduced() ? "auto" : "smooth" });
      }
    }
    curPrev = cur;
    pips.innerHTML = now.map((st, i) => `<i class="${st === "done" ? "d" : i === cur ? "c" : st === "open" ? "o" : ""}"></i>`).join("") + `<b>${s.solved}/${now.length}</b>`;
    // rank chip changes → small celebratory pop
    const xp = doc.getElementById("xp");
    if (xp) {
      const t = xp.textContent;
      if (!initial && rankPrev && t !== rankPrev && motion()) {
        G.fromTo(xp, { scale: .7 }, { scale: 1, duration: .7, ease: "back.out(2.6)", delay: .2, clearProps: "transform" });
        ring(xp, "rgba(108,63,197,.6)", 2);
      }
      rankPrev = t;
    }
  }
  const navEl = doc.getElementById("nav");
  if (navEl) new MutationObserver(() => decorateMap(false)).observe(navEl, { childList: true });
  decorateMap(true);

  /* ==========================================================================
     SCREENS — entrance choreography for every screen the game renders
     ========================================================================== */
  const hasCssAnim = el => { const a = getComputedStyle(el).animationName; return a && a !== "none"; };
  const keyOf = () => {
    let n = ""; try { n = C.n; } catch (e) { }
    const h = M.querySelector("h1, h2");
    const f = M.firstElementChild;
    return n + "|" + (f ? f.tagName + "." + f.className : "") + "|" + (h ? h.textContent.trim().slice(0, 80) : "");
  };
  const sig = el => el.tagName + "." + el.className + "#" + el.id;
  let curKey = null, kidsPrev = [];

  function sweepBar() {
    if (!motion()) return;
    G.killTweensOf(bar);
    G.timeline()
      .set(bar, { scaleX: 0, opacity: 1 })
      .to(bar, { scaleX: 1, duration: .55, ease: "power2.out" })
      .to(bar, { opacity: 0, duration: .35 }, "+=.05");
  }

  function enter(els, delay = 0) {
    if (!motion() || !els.length) return;
    const list = els.filter(el => !hasCssAnim(el) && el.getClientRects().length).slice(0, 12);
    if (!list.length) return;
    G.fromTo(list, { autoAlpha: 0, y: 18 }, {
      autoAlpha: 1, y: 0, duration: .55, ease: EASE, stagger: .065, delay,
      clearProps: "opacity,visibility,transform",
    });
  }

  function choreograph(root) {
    if (!motion()) return;
    const tl = G.timeline({ delay: .12 });
    // case / result title: ink wipe in reading direction (whole element, text untouched)
    const h = root.querySelector(".mh h2, .win h2");
    if (h && !hasCssAnim(h)) {
      tl.fromTo(h, { clipPath: rtl() ? "inset(-12% 0 -12% 100%)" : "inset(-12% 100% -12% 0)" },
        { clipPath: "inset(-12% 0% -12% 0%)", duration: .75, ease: "power3.inOut", clearProps: "clipPath" }, 0);
    }
    // briefing board: notes and questions file in one by one
    const notes = root.querySelectorAll(".cbd .cnote, .cbd .cq");
    if (notes.length) tl.fromTo(notes, { autoAlpha: 0, x: rtl() ? 14 : -14 }, { autoAlpha: 1, x: 0, duration: .4, ease: EASE, stagger: .06, clearProps: "opacity,visibility,transform" }, .35);
    const stamp = root.querySelector(".cbd .stp");
    if (stamp && !hasCssAnim(stamp)) tl.fromTo(stamp, { autoAlpha: 0, scale: 1.9, rotation: -14 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: .45, ease: "back.out(1.6)", clearProps: "opacity,visibility,transform" }, .85);
    // stage chips
    const chips = root.querySelectorAll(".stg > span");
    if (chips.length && chips.length < 12) tl.fromTo(chips, { autoAlpha: 0, scale: .85 }, { autoAlpha: 1, scale: 1, duration: .35, ease: "back.out(1.8)", stagger: .05, clearProps: "opacity,visibility,transform" }, .2);
    // score / progress bars grow to their (unchanged) values
    const bars = [...root.querySelectorAll(".sb > i")].filter(b => !hasCssAnim(b));
    if (bars.length) tl.fromTo(bars, { scaleX: 0, transformOrigin: rtl() ? "right center" : "left center" }, { scaleX: 1, duration: .9, ease: "power3.out", stagger: .05, clearProps: "transform,transformOrigin" }, .3);
    // next-step card: pulse its call to action once
    const nxb = root.querySelector(".card.nx button.nxb");
    if (nxb) tl.add(() => ring(nxb, "rgba(242,184,75,.85)", 2), 1.1);
  }

  function onScreen(initial) {
    const kids = [...M.children];
    const key = keyOf();
    const fresh = key !== curKey;
    if (fresh) {
      curKey = key;
      if (!initial) sweepBar();
      enter(kids);
      choreograph(M);
      if (M.querySelector("[data-fin]:not(.fz-still)")) finale();
      if (M.querySelector("#ap")) setTimeout(radar, motion() ? 650 : 0);
    } else {
      // same screen re-rendered: animate only blocks that were not there before
      const prev = new Set(kidsPrev);
      enter(kids.filter(k => !prev.has(sig(k))));
      if (M.querySelector("#ap")) radar();
    }
    kidsPrev = kids.map(sig);
    return fresh;
  }

  /* ==========================================================================
     FEEDBACK — correct / incorrect / warning, choices, hints
     ========================================================================== */
  const FBK = { good: ".fb6.y6", bad: ".fb6.n6", warn: ".fb6.w6", hint: ".hint" };
  const count = () => { const o = {}; for (const k in FBK) o[k] = M.querySelectorAll(FBK[k]).length; return o; };
  let fbPrev = count();

  function feedback(kind, el) {
    play(kind === "hint" ? "tap" : kind);
    if (!motion() || !el) return;
    if (kind === "hint") { G.fromTo(el, { autoAlpha: 0, y: -6 }, { autoAlpha: 1, y: 0, duration: .4, ease: EASE, clearProps: "opacity,visibility,transform" }); return; }
    G.fromTo(el, { autoAlpha: 0, y: 12, scale: .985 }, { autoAlpha: 1, y: 0, scale: 1, duration: .5, ease: EASE, clearProps: "opacity,visibility,transform" });
    const badge = el.querySelector(".r6");
    if (badge) G.fromTo(badge, { scale: .6 }, { scale: 1, duration: .5, ease: "back.out(2.6)", delay: .1, clearProps: "transform" });
    if (kind === "good") {
      const opt = M.querySelector(".opt.ok6");
      opt && G.fromTo(opt, { scale: 1 }, { scale: 1.015, duration: .16, yoyo: true, repeat: 1, ease: "power1.inOut", clearProps: "transform" });
      if (!el.querySelector(".dd-lt")) {
        const d = doc.createElement("div"); d.className = "dd-lt"; d.setAttribute("aria-hidden", "true");
        el.appendChild(d); lottieIn(d, "check");
      }
    } else if (kind === "bad") {
      const opt = M.querySelector(".opt.no6") || el;
      G.fromTo(opt, { x: 0 }, { keyframes: { x: [0, -7, 7, -5, 5, -2, 0] }, duration: .45, ease: "none", clearProps: "transform" });
    } else if (kind === "warn") {
      G.fromTo(el, { rotation: 0 }, { keyframes: { rotation: [0, -.6, .6, 0] }, duration: .35, clearProps: "transform" });
    }
  }

  // option selection: a crisp tick + a tiny settle
  function onClassChange(el) {
    if (el.classList.contains("opt") && el.classList.contains("on")) {
      play("tap");
      motion() && G.fromTo(el, { scale: .99 }, { scale: 1, duration: .3, ease: "back.out(3)", clearProps: "transform" });
    }
  }

  /* ==========================================================================
     MILESTONES — case solved, badges earned (detected from state, read-only)
     ========================================================================== */
  function milestones() {
    const s = snap();
    const solvedNew = s.solved > last.solved;
    const badgesNew = s.bd > last.bd;
    last = s;
    if (!solvedNew && !badgesNew) return;
    const t0 = motion() ? 450 : 0;
    if (solvedNew) {
      setTimeout(() => {
        play("solve");
        const tr = M.querySelector(".win .trophy") || M.querySelector(".win");
        if (tr && visible(tr)) {
          const [x, y] = center(tr);
          burstAt(x, y, 1.1);
          confettiAt(x, y, { particleCount: 80, spread: 80, startVelocity: 38 });
        } else confettiAt(innerWidth / 2, innerHeight * .3, { particleCount: 80 });
        const xpb = M.querySelector(".win .xpb");
        xpb && ring(xpb, "rgba(242,184,75,.9)", 2);
      }, t0);
    }
    if (badgesNew) {
      const rv = doc.getElementById("c1rv");
      if (rv && rv.className === "on") return;           // Case 01 has its own reveal (hooked below)
      setTimeout(() => {
        const card = [...M.querySelectorAll(".card.pop, .c1ach")].find(c => /🏅/.test(c.textContent));
        if (!card) return;
        if (!solvedNew) play("badge");
        ring(card, "rgba(242,184,75,.85)", 2);
        const h = card.querySelector("h3") || card;
        if (visible(h)) { const r = h.getBoundingClientRect(); burstAt(r.left + (rtl() ? r.width - 18 : 18), r.top + r.height / 2, .55); }
      }, t0 + (solvedNew ? 900 : 0));
    }
  }

  // Case 01 badge reveal panel (#c1rv): add burst + confetti + chime when it opens
  function hookReveal(el) {
    if (el.__dd) return; el.__dd = 1;
    new MutationObserver(() => {
      if (el.className !== "on") return;
      play("badge");
      const em = el.querySelector(".c1rm") || el;
      requestAnimationFrame(() => {
        if (!visible(em)) return;
        const [x, y] = center(em);
        burstAt(x, y, .8);
        confettiAt(x, y, { particleCount: 45, spread: 90, startVelocity: 26, scalar: .8, ticks: 150 });
      });
    }).observe(el, { attributes: true, attributeFilter: ["class"] });
  }

  /* ==========================================================================
     FINALE — complements the game's own CSS sequence (timed to its beats)
     ========================================================================== */
  let finT = [];
  function finale() {
    finT.forEach(clearTimeout); finT = [];
    if (reduced()) return;
    const at = (ms, f) => finT.push(setTimeout(f, ms));
    at(950, () => {
      const em = M.querySelector(".fz-em"); if (!em) return;
      const [x, y] = center(em); burstAt(x, y, 1.6); play("badge");
    });
    at(1900, () => {
      if (!M.querySelector("[data-fin]")) return;
      play("solve");
      confettiAt(0, innerHeight * .75, { angle: 60, spread: 60, particleCount: 90, startVelocity: 55 });
      confettiAt(innerWidth, innerHeight * .75, { angle: 120, spread: 60, particleCount: 90, startVelocity: 55 });
    });
    at(2700, () => {
      const t = M.querySelector(".fz-stamp"); if (!t) return;
      const [x, y] = center(t); burstAt(x, y, .5);
    });
  }

  /* ==========================================================================
     OVERLAYS — modal panels (badges, profile, discoveries, restart, feedback)
     ========================================================================== */
  const OV = doc.getElementById("ov");
  let ovOpen = false;
  function ovShow() {
    const pn = OV.querySelector(".pn") || OV.firstElementChild;
    play("open");
    if (!motion() || !pn) return;
    G.fromTo(OV, { opacity: 0 }, { opacity: 1, duration: .25, ease: "power1.out", clearProps: "opacity" });
    G.fromTo(pn, { y: 26, scale: .96, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: .5, ease: EASE, clearProps: "opacity,visibility,transform" });
    const tiles = pn.querySelectorAll(":scope > .bg");
    if (tiles.length) G.fromTo(tiles, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: .35, stagger: .035, delay: .15, ease: EASE, clearProps: "opacity,visibility,transform" });
  }
  if (OV) new MutationObserver(ms => {
    const open = OV.style.display === "flex";
    const content = ms.some(m => m.type === "childList");
    if (open && (!ovOpen || content)) ovShow();
    ovOpen = open;
  }).observe(OV, { attributes: true, attributeFilter: ["style"], childList: true });

  /* toasts carry the game's evidence feedback in every level ("em" = confirmed, "co" = mistake) */
  function hookToast(t) {
    if (t.__dd) return; t.__dd = 1;
    new MutationObserver(() => {
      const c = t.className;
      if (!/\bon\b/.test(c)) return;
      if (/\bem\b/.test(c)) play("good"); else if (/\bco\b/.test(c)) play("bad");
    }).observe(t, { attributes: true, attributeFilter: ["class"] });
  }
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
    if (n.id === "tst") hookToast(n);
    if (n.id === "c1rv") hookReveal(n);
  }))).observe(doc.body, { childList: true });
  ["tst", "c1rv"].forEach(id => { const e = doc.getElementById(id); e && (id === "tst" ? hookToast(e) : hookReveal(e)); });

  // a soft tick on primary actions (only real user clicks)
  doc.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("button.pri, button.alt, .tz-go, .fz-go, #nav button");
    if (b && !b.disabled && e.isTrusted) play("tap");
  }, true);

  /* ==========================================================================
     DEBRIEF RADAR — Apache ECharts view of the SAME scores shown in the bars
     (values and labels are read from the rendered debrief; nothing computed)
     ========================================================================== */
  let ecLoading = null, radarChart = null;
  function loadEC() {
    if (window.echarts) return Promise.resolve(window.echarts);
    if (ecLoading) return ecLoading;
    ecLoading = new Promise((res, rej) => {
      const s = doc.createElement("script");
      s.src = "vendor/echarts/echarts.min.js"; s.onload = () => res(window.echarts); s.onerror = rej;
      doc.head.appendChild(s);
    });
    return ecLoading;
  }
  const readScores = ap => [...ap.querySelectorAll(".sk")].map(sk => {
    const lab = (sk.querySelector(".rw span") || {}).textContent || "";
    const val = parseInt(((sk.querySelector(".rw b") || {}).textContent || "0"), 10);
    return { name: lab.replace(/^[^\p{L}\p{N}]+/u, "").trim(), value: Number.isFinite(val) ? val : 0 };
  });
  function radarOption(sc) {
    const font = ar() ? "Cairo, Inter, sans-serif" : "Inter, Cairo, sans-serif";
    return {
      animation: !reduced(), animationDuration: 1000, animationEasing: "cubicOut",
      textStyle: { fontFamily: font },
      tooltip: { trigger: "item", backgroundColor: "#25213B", borderColor: "#25213B", textStyle: { color: "#FFF9EF", fontFamily: font } },
      radar: {
        center: ["50%", "54%"], radius: "64%", shape: "polygon", splitNumber: 4,
        indicator: sc.map(s => ({ name: s.name, max: 100 })),
        axisName: { color: "#25213B", fontWeight: 700, fontSize: 12, fontFamily: font },
        splitLine: { lineStyle: { color: "rgba(37,33,59,.14)" } },
        splitArea: { show: false },
        axisLine: { lineStyle: { color: "rgba(37,33,59,.18)" } },
      },
      series: [{
        type: "radar", symbol: "circle", symbolSize: 9,
        lineStyle: { color: "#6C3FC5", width: 2.5 },
        areaStyle: { color: "rgba(108,63,197,.18)" },
        itemStyle: { color: "#F2B84B", borderColor: "#25213B", borderWidth: 2 },
        data: [{ value: sc.map(s => s.value), name: "%" }],
      }],
    };
  }
  function radar() {
    const ap = M.querySelector("#ap");
    if (!ap) return;
    const old = ap.querySelector(".dd-radar");
    if (old) {
      if (radarChart && !radarChart.isDisposed() && radarChart.getDom() === old) return;
      if (radarChart && !radarChart.isDisposed()) { radarChart.dispose(); radarChart = null; }
      old.remove();                                 // a static copy restored from saved HTML: rebuild it live
    }
    const sc = readScores(ap);
    if (sc.length < 3) return;                     // a radar needs three axes; the bars stay as they are
    const box = doc.createElement("div");
    box.className = "dd-radar"; box.setAttribute("aria-hidden", "true");   // the bars remain the accessible version
    const first = ap.querySelector(".sk");
    first.parentNode.insertBefore(box, first);
    loadEC().then(ec => {
      if (!box.isConnected) return;
      radarChart && !radarChart.isDisposed() && radarChart.dispose();
      radarChart = ec.init(box, null, { renderer: "svg" });
      radarChart.setOption(radarOption(sc));
    }).catch(() => box.remove());
  }
  function refreshRadar() {
    if (!radarChart || radarChart.isDisposed()) return;
    const ap = M.querySelector("#ap");
    if (!ap || !radarChart.getDom().isConnected) { radarChart.dispose(); radarChart = null; return; }
    radarChart.setOption(radarOption(readScores(ap)));
  }
  addEventListener("resize", () => radarChart && !radarChart.isDisposed() && radarChart.resize());

  /* ==========================================================================
     MAIN OBSERVER — batches every render of #m into one animation pass
     ========================================================================== */
  let pend = null;
  const mo = new MutationObserver(ms => {
    if (!pend) { pend = { screen: false, cls: new Set() }; requestAnimationFrame(flush); }
    for (const m of ms) {
      if (m.type === "childList" && m.target === M) pend.screen = true;
      else if (m.type === "attributes") pend.cls.add(m.target);
    }
  });
  function flush() {
    const p = pend; pend = null;
    let fresh = false;
    if (p.screen) {
      fresh = onScreen(false);
      if (radarChart && !radarChart.isDisposed() && !radarChart.getDom().isConnected) { radarChart.dispose(); radarChart = null; }
    }
    // feedback that appeared on this screen (not re-counted after a screen change)
    const c = count();
    if (!fresh) for (const k in FBK) if (c[k] > fbPrev[k]) { const all = M.querySelectorAll(FBK[k]); feedback(k, all[all.length - 1]); break; }
    fbPrev = c;
    p.cls.forEach(onClassChange);
    milestones();
  }

  /* ==========================================================================
     OPENING — brand sequence once per browser session, then the first screen
     ========================================================================== */
  function start() {
    onScreen(true);
    mo.observe(M, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    if (motion()) {
      const items = doc.querySelectorAll("aside .brand, aside .nl2, aside .dd-pips, #nav > button, aside > a");
      G.fromTo(items, { autoAlpha: 0, x: rtl() ? 16 : -16 }, { autoAlpha: 1, x: 0, duration: .45, ease: EASE, stagger: .03, clearProps: "opacity,visibility,transform" });
      header && G.fromTo(header.children, { autoAlpha: 0, y: -8 }, { autoAlpha: 1, y: 0, duration: .4, stagger: .05, ease: EASE, clearProps: "opacity,visibility,transform" });
    }
  }

  function intro() {
    let seen = false;
    try { seen = sessionStorage.getItem("dd_intro") === "1"; } catch (e) { }
    if (seen || !motion() || !window.lottie) return start();
    try { sessionStorage.setItem("dd_intro", "1"); } catch (e) { }
    html.classList.add("dd-intro-on");
    const ov = doc.createElement("div");
    ov.id = "dd-intro"; ov.setAttribute("aria-hidden", "true");
    const letters = w => [...w].map(ch => `<span>${ch}</span>`).join("");
    ov.innerHTML = `<div class="in"><div class="lt"></div><div class="t"><span class="w">${letters("DATA")}</span>&nbsp;<span class="w g">${letters("DETECTIVE")}</span></div><div class="by"><small>${ar() ? "من ابتكار وتطوير" : "Created &amp; Developed by"}</small><div class="nm"><i></i><b dir="ltr">${letters("SHATHA FAISAL ALHUJAILI").replace(/<span> <\/span>/g, '<span class="sp">&nbsp;</span>')}</b><i></i></div></div><div class="ln"><i></i></div></div>`;
    doc.body.appendChild(ov);
    lottieIn(ov.querySelector(".lt"), "magnifier");
    const L = ov.querySelectorAll(".t .w > span");
    const tl = G.timeline({ onComplete: done });
    tl.from(ov.querySelector(".lt"), { scale: .7, autoAlpha: 0, duration: .5, ease: "back.out(1.8)" }, 0)
      .from(L, { yPercent: 70, autoAlpha: 0, duration: .5, ease: EASE, stagger: .035 }, .35)
      .fromTo(ov.querySelector(".ln i"), { scaleX: 0 }, { scaleX: 1, duration: 1.8, ease: "power1.inOut" }, .2)
      .from(ov.querySelector(".by small"), { autoAlpha: 0, y: 8, duration: .4, ease: EASE }, .95)
      .from(ov.querySelectorAll(".by .nm b > span"), { autoAlpha: 0, y: 6, duration: .3, ease: EASE, stagger: .018 }, 1.05)
      .fromTo(ov.querySelectorAll(".by .nm > i"), { scaleX: 0 }, { scaleX: 1, duration: .6, ease: "power2.out" }, 1.15)
      .addLabel("out", 2.35)
      .to(ov.querySelector(".in"), { y: -24, autoAlpha: 0, duration: .45, ease: "ddIn" }, "out")
      .add(reveal, "out+=.1")
      .to(ov, { clipPath: "inset(0 0 100% 0)", duration: .7, ease: "power3.inOut" }, "out+=.15");
    let shown = false, ended = false;
    // the stage assembles underneath while the curtain lifts
    function reveal() {
      if (shown) return; shown = true;
      html.classList.remove("dd-intro-on");
      start();
    }
    function done() {
      if (ended) return; ended = true;
      reveal(); ov.remove();
      removeEventListener("keydown", skip, true);
    }
    function skip(e) { if (e && e.type === "keydown" && e.key === "Tab") return; if (tl.time() < tl.labels.out) tl.seek("out"); }
    ov.addEventListener("click", skip);
    addEventListener("keydown", skip, true);
  }

  // shared with the creator layer (js/creator.js): presentation helpers only
  window.DDFX = { play, burstAt, confettiAt, reduced, motion, ease: EASE };

  intro();
})();
