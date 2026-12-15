/* ==========================================================================
   DATA DETECTIVE — player experience screens
   Entry (guest nickname) · Journey · Leaderboard · Profile · public profile
   + header chip and sidebar links inside the game.
   --------------------------------------------------------------------------
   • Everything renders inside Shadow DOM (like js/creator.js), so the game's
     translator and styles never touch it, and it never touches the game.
   • Bilingual by itself (Arabic RTL / English LTR), follows <html lang>.
   • Real data only: local game progress (S) + the player's server record.
     Values that are not available are shown as such, never as zero.
   ========================================================================== */
(function () {
  "use strict";
  const P = window.DDP; if (!P) return;
  const R = P.R, doc = document, html = doc.documentElement;
  const CSS_HREF = window.DD_PLAYER_CSS || "css/player-ui.css";
  const inGame = typeof S !== "undefined" && typeof start === "function" && !!doc.querySelector(".app");
  const ar = () => (html.getAttribute("lang") || "").slice(0, 2) === "ar";
  const T = (en, a) => (ar() ? a : en);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const n2 = n => String(n).padStart(2, "0");
  const fmt = n => (n == null ? "–" : Number(n).toLocaleString(ar() ? "ar-u-nu-latn" : "en"));
  const RM = matchMedia("(prefers-reduced-motion: reduce)");
  const tr = s => (ar() && typeof tr2 === "function" ? tr2(s) : s);

  /* ---------------- icons (inline SVG, no emoji) ---------------- */
  const I = {
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M9 21h6M12 14v7"/>',
    crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
    cloud: '<path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9.5a4.3 4.3 0 0 1-1 8.5H7z"/><path d="M9.5 13.5l2 2 3.5-3.5"/>',
    cloudoff: '<path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9.5a4.3 4.3 0 0 1-1 8.5H7z"/><path d="M12 11v3M12 16.5v.01"/>',
    sync: '<path d="M20 11a8 8 0 0 0-14.3-4.3L4 9M4 13a8 8 0 0 0 14.3 4.3L20 15"/><path d="M4 4v5h5M20 20v-5h-5"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6l8-3z"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', bolt: '<path d="M13 2L5 14h6l-1 8 8-12h-6l1-8z"/>',
    play: '<path d="M7 5l12 7-12 7V5z"/>', replay: '<path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.6"/><path d="M4 4v4.6h4.6"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
    board: '<rect x="3" y="12" width="5" height="9"/><rect x="9.5" y="7" width="5" height="14"/><rect x="16" y="14" width="5" height="7"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>', info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.01"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>'
  };
  const ic = (k, c = "") => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${I[k] || ""}</svg>`;

  /* ---------------- the game's real structure (titles in both languages) ---------------- */
  const CASE_T = [["Data Crime Scene", "مسرح جريمة البيانات"], ["The Misleading KPI", "المؤشر المضلِّل"], ["The Visualization Trap", "فخ التصوير البياني"],
    ["The Hidden Outlier", "القيمة الشاذة المخفية"], ["The Case of the Connected Clues", "قضية الأدلة المترابطة"], ["The Pattern Behind the Numbers", "النمط خلف الأرقام"],
    ["The Unexpected Drop", "الانخفاض غير المتوقع"], ["The Case of the Delayed Operations", "قضية العمليات المتأخرة"], ["The Three Files Incident", "حادثة الملفات الثلاثة"],
    ["The Truth Behind the Numbers", "الحقيقة وراء الأرقام"]];
  const RANK_T = [["DATA ROOKIE", "المحقق المبتدئ"], ["DATA SCOUT", "مستكشف البيانات"], ["CLUE HUNTER", "متتبّع الأدلة"], ["PATTERN DETECTIVE", "محقق الأنماط"],
    ["DATA INVESTIGATOR", "المحقق التحليلي"], ["ANALYTICAL AGENT", "الخبير التحليلي"], ["CASE SPECIALIST", "متخصص القضايا"], ["MASTER DATA DETECTIVE", "كبير محققي البيانات"]];
  const BADGE_T = { sharp: ["SHARP EYES", "عين ثاقبة", "eye"], hunter: ["CLUE HUNTER", "متتبّع الأدلة", "link"], pattern: ["PATTERN DETECTIVE", "محقق الأنماط", "chart"],
    investigator: ["DATA INVESTIGATOR", "المحقق التحليلي", "search"], agent: ["ANALYTICAL AGENT", "الخبير التحليلي", "bolt"], specialist: ["CASE SPECIALIST", "متخصص القضايا", "star"],
    master: ["MASTER DATA DETECTIVE", "كبير محققي البيانات", "crown"], eye: ["EAGLE EYE", "عين الصقر", "eye"], pat: ["PATTERN HUNTER", "صائد الأنماط", "chart"],
    det: ["DATA DETECTIVE", "محقق البيانات", "file"], fast: ["FAST INVESTIGATOR", "المحقق السريع", "clock"], conn: ["MASTER CONNECTOR", "خبير الربط", "link"] };
  const caseTitle = c => {
    if (inGame && typeof CASES !== "undefined" && CASES[c]) { const en = CASES[c].name.split(" · ")[1] || CASE_T[c][0]; return ar() ? (tr(en) !== en ? tr(en) : CASE_T[c][1]) : en; }
    return T(CASE_T[c][0], CASE_T[c][1]);
  };
  const levelTitle = l => (l === 1 ? T("Three cases", "ثلاث قضايا") : caseTitle(l + 1));
  const rankTitle = l => T(RANK_T[l - 1][0], RANK_T[l - 1][1]);
  const badgeName = id => (BADGE_T[id] ? T(BADGE_T[id][0], BADGE_T[id][1]) : id);
  const badgeDesc = id => (inGame && typeof BD !== "undefined" && BD[id] ? tr(BD[id][2]) : "");
  const mission = c => (inGame && typeof MS !== "undefined" && MS[c] ? tr(MS[c]) : "");
  const caseLabel = c => T("Level ", "المستوى ") + n2(R.levelOfCase(c)) + " · " + T("Case ", "القضية ") + n2(c + 1);
  const gameRank = () => { try { if (typeof rank === "function") { const en = rank(); if (en === "NO RANK YET") return T("No rank yet", "لا رتبة بعد"); const i = RANK_T.findIndex(r => r[0] === en); return i >= 0 ? T(RANK_T[i][0], RANK_T[i][1]) : tr(en); } } catch (e) { } return null; };

  /* ---------------- avatars ---------------- */
  const AVC = ["#F2B84B", "#16A085", "#E85D75", "#5964E0", "#F28C28", "#6C3FC5"];
  const av = (name, cls = "") => {
    const s = String(name || "?"); let h = 0; for (const ch of s.toLowerCase()) h = (h * 31 + ch.codePointAt(0)) >>> 0;
    const c = AVC[h % AVC.length], fg = ["#6C3FC5", "#5964E0", "#16A085"].includes(c) ? "#fff" : "#25213B";
    return `<span class="av ${cls}" style="background:${c};color:${fg}" aria-hidden="true">${esc([...s][0].toUpperCase())}</span>`;
  };

  /* ---------------- local progress (the game's own state) ---------------- */
  const localDone = () => (inGame && Array.isArray(S.done) ? S.done.map(x => (x ? 1 : 0)) : Array(10).fill(0));
  const localBadges = () => (inGame && S.bd ? [...S.bd] : []);
  function caseStatus(c) {
    const st = P.state, done = localDone(), srv = st.srv;
    const sc = srv && srv.cases ? srv.cases.find(x => x.case === c && x.completed) : null;
    const pending = P.queue.some(e => e.t === "done" && e.c === c);
    return { done: !!done[c], counted: !!sc, best: sc ? sc.best_quality : null, pts: sc ? 100 + (sc.best_quality || 0) : null,
      pending, pre: !!(st.preDone && st.preDone[c]), nc: !!(st.nc && st.nc[c]), joined: st.mode === "joined" };
  }

  /* ---------------- shadow host helpers ---------------- */
  function shadowHost(tag, cls) {
    const host = doc.createElement(tag || "div"); if (cls) host.className = cls;
    const root = host.attachShadow({ mode: "open" });
    const link = doc.createElement("link"); link.rel = "stylesheet"; link.href = CSS_HREF; root.appendChild(link);
    const box = doc.createElement("div"); box.className = "r"; root.appendChild(box);
    const sync = () => { host.setAttribute("lang", ar() ? "ar" : "en"); host.setAttribute("dir", ar() ? "rtl" : "ltr"); };
    sync();
    return { host, root, box, sync };
  }

  /* ==========================================================================
     OVERLAY (one for all screens)
     ========================================================================== */
  let O = null, view = null, pageMode = false, lastFocus = null;
  function ensure() {
    if (O) return O;
    O = shadowHost("div", "ddp-ui");
    O.box.innerHTML = `<div class="ov" hidden></div><div class="toast" aria-live="polite" role="status"></div><div class="dlgs"></div>`;
    doc.body.appendChild(O.host);
    O.ov = O.box.querySelector(".ov"); O.toast = O.box.querySelector(".toast"); O.dlgs = O.box.querySelector(".dlgs");
    O.root.addEventListener("click", onClick);
    O.root.addEventListener("input", onInput);
    O.root.addEventListener("change", onInput);
    O.root.addEventListener("submit", e => { e.preventDefault(); act(e.target.dataset.submit, e.target); });
    O.root.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        if (O.dlgs.firstElementChild) { closeDlg(); e.stopPropagation(); return; }
        if (!pageMode && view) { e.stopPropagation(); view === "entry" ? act("skip") : close(); }
      }
      if (e.key === "Enter" && e.target.matches && e.target.matches("[data-open-player]")) e.target.click();
    });
    return O;
  }

  const VIEWS = {};
  let prevOverflow = "";
  function open(name, opts) {
    ensure();
    if (!view && !pageMode) {
      lastFocus = doc.activeElement;
      if (inGame) { const app = doc.querySelector(".app"); app && app.setAttribute("inert", ""); prevOverflow = doc.body.style.overflow; doc.body.style.overflow = "hidden"; }
    }
    view = name; O.opts = opts || {};
    O.sync(); O.ov.hidden = false; O.ov.classList.remove("in"); void O.ov.offsetWidth; if (!RM.matches) O.ov.classList.add("in");
    O.ov.scrollTop = 0;
    VIEWS[name].enter && VIEWS[name].enter(O.opts);
    draw(true);
    const h = O.ov.querySelector("h1"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
  }
  function close() {
    if (!O || pageMode) return;
    VIEWS[view] && VIEWS[view].leave && VIEWS[view].leave();
    view = null; O.ov.hidden = true; O.ov.innerHTML = ""; closeDlg();
    if (inGame) { const app = doc.querySelector(".app"); app && app.removeAttribute("inert"); doc.body.style.overflow = prevOverflow; }
    try { lastFocus && lastFocus.focus && lastFocus.focus({ preventScroll: true }); } catch (e) { }
    chip.draw();
  }
  function draw(anim) {
    if (!O || !view) return;
    O.sync();
    const v = VIEWS[view];
    O.ov.innerHTML = topbar() + `<div class="wrap${anim && !RM.matches ? " anim" : ""}">${v.render()}</div>`;
    v.after && v.after(anim);
  }
  function topbar() {
    if (view === "entry") return "";
    const tab = (k, icon, label) => `<button class="tab" type="button" data-act="go" data-v="${k}" ${view === k ? 'aria-current="page"' : ""}>${ic(icon, "sm")} ${label}</button>`;
    const tabs = (inGame ? tab("journey", "map", T("Journey", "مسار التقدم")) : "") + tab("board", "board", T("Leaderboard", "الترتيب العام")) + tab("profile", "user", T("Player profile", "ملف اللاعب"));
    const right = pageMode
      ? `<div class="lgs" role="group" aria-label="Language / اللغة"><button type="button" data-act="lang" data-l="ar" aria-pressed="${ar()}" lang="ar">AR</button><button type="button" data-act="lang" data-l="en" aria-pressed="${!ar()}" lang="en">EN</button></div><a class="btn sm pri" href="index.html">${ic("play", "sm flip")} ${T("Play the game", "العب الآن")}</a>`
      : `<button class="x" type="button" data-act="close" aria-label="${T("Back to the game", "العودة إلى اللعبة")}" title="${T("Back to the game", "العودة إلى اللعبة")}">${ic("x")}</button>`;
    return `<div class="bar"><div class="brand">${ic("target")} <span>DATA DETECTIVE</span></div><nav aria-label="${T("Player", "اللاعب")}">${tabs}</nav><div class="bend">${right}</div></div>`;
  }

  /* ---------------- toast & dialogs ---------------- */
  // messages are queued so none hides another (e.g. "+points" then "new badge")
  const toastQ = []; let toastBusy = false;
  function toast(htmlStr, kind) {
    ensure();
    if (toastQ.length < 5) toastQ.push([htmlStr, kind]);
    if (!toastBusy) nextToast();
  }
  function nextToast() {
    const t = toastQ.shift();
    if (!t) { toastBusy = false; O.toast.innerHTML = ""; return; }
    toastBusy = true; O.sync();
    O.toast.innerHTML = `<div class="${t[1] || ""}">${t[0]}</div>`;
    setTimeout(nextToast, toastQ.length ? 3200 : 4200);
  }
  function dlg(inner, label) {
    ensure(); O.sync();
    O.dlgs.innerHTML = `<div class="dlg" data-act="dlgbg"><div class="card" role="dialog" aria-modal="true" aria-label="${esc(label || "")}">
      <button class="x" type="button" data-act="dlgclose" aria-label="${T("Close", "إغلاق")}">${ic("x", "sm")}</button>${inner}</div></div>`;
    const f = O.dlgs.querySelector("h2,[autofocus],button"); f && f.setAttribute("tabindex", f.tagName === "H2" ? "-1" : "0"); f && f.focus();
  }
  function closeDlg() { if (O) O.dlgs.innerHTML = ""; }

  /* ---------------- messages ---------------- */
  const NICK_MSG = {
    empty: ["Choose a nickname.", "اختر اسمًا مستعارًا."], short: ["At least 3 characters.", "3 أحرف على الأقل."], long: ["20 characters at most.", "20 حرفًا كحد أقصى."],
    chars: ["Use letters, numbers, spaces, _ . - only.", "استخدم الحروف والأرقام والمسافة و _ . - فقط."], letter: ["Include at least one letter.", "أضف حرفًا واحدًا على الأقل."],
    sep: ["No space or _ . - at the start, the end, or twice in a row.", "لا مسافة أو _ . - في البداية أو النهاية أو مرتين متتاليتين."],
    reserved: ["This name is reserved. Please choose another.", "هذا الاسم محجوز. اختر اسمًا آخر."], taken: ["This nickname is taken.", "هذا الاسم مستخدم."],
  };
  const nickMsg = r => T(...(NICK_MSG[r] || ["Not available.", "غير متاح."]));
  function errMsg(e) {
    const c = e && e.code;
    if (c && c.startsWith("nickname_")) return nickMsg(c.slice(9));
    const M = {
      network: ["Can't reach the leaderboard right now. Check your connection and try again.", "تعذّر الوصول إلى الترتيب العام الآن. تحقّق من الاتصال وحاول مجددًا."],
      off: ["The online leaderboard isn't connected yet.", "الترتيب العام عبر الإنترنت غير مفعّل بعد."],
      anon_disabled: ["Guest sign-in is not enabled on the server yet.", "الدخول كضيف غير مفعّل في الخادم بعد."],
      rename_too_soon: ["You can change your nickname once every 24 hours.", "يمكنك تغيير اسمك مرة واحدة كل 24 ساعة."],
      not_registered: ["Your detective file was not found on this browser.", "لم يُعثر على ملفك كمحقق في هذا المتصفح."],
    };
    return T(...(M[c] || ["Something went wrong. Please try again.", "حدث خطأ. حاول مجددًا."]));
  }

  /* ==========================================================================
     1 · ENTRY
     ========================================================================== */
  const E = { value: "", res: null, checking: false, agree: false, busy: false, err: "", sugg: [], seq: 0, notice: "" };
  VIEWS.entry = {
    enter(o) { Object.assign(E, { res: null, checking: false, busy: false, err: "", sugg: [], notice: (o && o.notice) || "" }); },
    render() {
      const off = !P.configured;
      const hadLocal = localDone().some(x => x);
      return `<section class="entry" aria-labelledby="ddp-eh">
        <form class="card file" data-submit="join" novalidate>
          <div class="tab-f">${T("CASE FILE · NEW DETECTIVE", "ملف قضية · محقق جديد")}</div>
          <span class="stamp stampf" aria-hidden="true">${T("ID PENDING", "هوية قيد الإصدار")}</span>
          <h1 id="ddp-eh" class="disp">${T("Open your detective file", "افتح ملفك كمحقق")}</h1>
          <p class="mu">${T("Pick a nickname. It is how you appear on the global leaderboard. No email, no password.", "اختر اسمًا مستعارًا يظهر به اسمك في الترتيب العام. بلا بريد إلكتروني ولا كلمة مرور.")}</p>
          ${E.notice ? `<div class="note or" style="margin-top:14px">${ic("info")}<span>${esc(E.notice)}</span></div>` : ""}
          <div class="field">
            <label for="ddp-nick">${T("Detective nickname", "اسمك المستعار كمحقق")}</label>
            <div class="inp" data-inp>${ic("user")}<input id="ddp-nick" name="nick" maxlength="40" autocomplete="nickname" spellcheck="false" placeholder="${T("e.g. Najm", "مثال: نجم")}" value="${esc(E.value)}" aria-describedby="ddp-nh ddp-nr"><span class="cnt num" data-cnt>${[...R.clean(E.value)].length}/20</span></div>
            <div class="hint" id="ddp-nh" aria-live="polite" data-hint></div>
            <div class="sugg" data-sugg></div>
            <div class="rules" id="ddp-nr">${T("3–20 characters · Arabic or English letters, numbers, space, _ . -", "3–20 حرفًا · حروف عربية أو إنجليزية، أرقام، مسافة، _ . -")}</div>
          </div>
          <label class="priv"><input type="checkbox" data-agree ${E.agree ? "checked" : ""}>
            <span><b>${T("I understand how my data is used", "أفهم كيف تُستخدم بياناتي")}</b><br>${T("Your nickname and game progress are saved to show the leaderboard.", "نحفظ اسمك المستعار وتقدّمك في اللعبة لعرض الترتيب العام.")}
              <details><summary>${T("What exactly is stored?", "ما الذي يُحفظ بالضبط؟")}</summary><ul>
                <li>${T("Your nickname, solved cases, best scores, points and badges.", "اسمك المستعار، والقضايا المحلولة، وأفضل درجاتك، والنقاط، والشارات.")}</li>
                <li>${T("An anonymous ID. No email, phone or real name.", "معرّف مجهول. لا بريد ولا هاتف ولا اسم حقيقي.")}</li>
                <li>${T("Your identity lives in this browser. Clearing browser data, private mode or another device starts a new identity, and it can't be recovered.", "هويتك محفوظة في هذا المتصفح. مسح بيانات المتصفح أو التصفح الخاص أو جهاز آخر يبدأ هوية جديدة، ولا يمكن استعادتها.")}</li>
                <li>${T("You can delete your data any time from your profile.", "يمكنك حذف بياناتك في أي وقت من ملفك الشخصي.")}</li>
              </ul></details></span></label>
          ${hadLocal ? `<div class="note" style="margin:-4px 0 16px">${ic("info")}<span>${T("Cases you already solved on this device stay solved. Leaderboard points start with the cases you solve from now on; replay a solved case to earn its points.", "القضايا التي حللتها على هذا الجهاز تبقى محلولة. تبدأ نقاط الترتيب العام من القضايا التي تحلّها من الآن، ويمكنك إعادة لعب قضية محلولة لكسب نقاطها.")}</span></div>` : ""}
          ${off ? `<div class="note or" style="margin-bottom:14px">${ic("cloudoff")}<span>${errMsg({ code: "off" })}</span></div>` : ""}
          <div class="note co" data-err ${E.err ? "" : "hidden"} style="margin-bottom:14px">${ic("info")}<span>${esc(E.err)}</span></div>
          <div class="acts">
            <button class="btn pri" type="submit" data-go>${T("Start investigating", "ابدأ التحقيق")} ${ic("arrow", "flip")}</button>
            <button class="btn ghost" type="button" data-act="skip">${T("Play without the leaderboard", "العب دون الترتيب العام")}</button>
          </div>
        </form></section>`;
    },
    after() { entryState(); const i = O.ov.querySelector("#ddp-nick"); i && setTimeout(() => i.focus(), RM.matches ? 0 : 350); }
  };
  function entryState() {
    const q = s => O.ov.querySelector(s); if (!q("[data-hint]")) return;
    const v = R.validateNick(E.value), hint = q("[data-hint]"), inp = q("[data-inp]"), go = q("[data-go]");
    q("[data-cnt]").textContent = [...R.clean(E.value)].length + "/20";
    let cls = "", msg = "";
    if (!E.value.trim()) { msg = ""; }
    else if (!v.ok) { cls = "bad"; msg = ic("x", "sm") + " " + nickMsg(v.reason); }
    else if (E.checking) { cls = "wait"; msg = `<span class="spin" style="width:14px;height:14px;border-radius:50%;border:2px solid currentColor;border-inline-end-color:transparent;display:inline-block;animation:spin .8s linear infinite"></span> ${T("Checking…", "جارٍ التحقق…")}`; }
    else if (E.res && E.res.ok) { cls = "ok"; msg = ic("check", "sm") + " " + (E.res.unverified ? T("Looks good", "يبدو مناسبًا") : T("Available", "الاسم متاح")); }
    else if (E.res && !E.res.ok) { cls = "bad"; msg = ic("x", "sm") + " " + nickMsg(E.res.reason) + (E.res.suggestions && E.res.suggestions.length ? " " + T("Try:", "جرّب:") : ""); }
    hint.className = "hint " + cls; hint.innerHTML = msg;
    inp.classList.toggle("bad", cls === "bad"); inp.classList.toggle("good", cls === "ok");
    q("[data-sugg]").innerHTML = (E.res && E.res.suggestions || []).map(s => `<button type="button" data-act="sugg" data-s="${esc(s)}">${esc(s)}</button>`).join("");
    const ready = v.ok && E.agree && !E.checking && !(E.res && !E.res.ok) && !E.busy && P.configured;
    go.disabled = !ready; go.setAttribute("aria-disabled", String(!ready));
    go.innerHTML = E.busy ? `<span class="spin"></span> ${T("Creating your file…", "جارٍ إنشاء ملفك…")}` : `${T("Start investigating", "ابدأ التحقيق")} ${ic("arrow", "flip")}`;
    const er = q("[data-err]"); er.hidden = !E.err; er.querySelector("span").textContent = E.err;
  }
  let checkT = null;
  function nickChanged(val) {
    E.value = val; E.res = null; E.err = "";
    const v = R.validateNick(val); clearTimeout(checkT);
    E.checking = v.ok && P.configured;
    entryState();
    if (!E.checking) return;
    const seq = ++E.seq;
    checkT = setTimeout(async () => {
      const r = await P.checkNick(val);
      if (seq !== E.seq) return;
      E.checking = false; E.res = r; entryState();
    }, 380);
  }
  async function doJoin() {
    const v = R.validateNick(E.value); if (!v.ok || !E.agree || E.busy) return;
    E.busy = true; E.err = ""; entryState();
    try {
      const prof = await P.join(E.value);
      E.busy = false; close();
      toast(`${ic("check")} <span>${T("Welcome, ", "أهلًا، ")}<b>${esc(prof.nickname)}</b>. ${T("Your detective file is open.", "تم فتح ملفك كمحقق.")}</span>`, "em");
      chip.bump();
    } catch (e) {
      E.busy = false;
      if (e.code === "nickname_taken") { E.res = await P.checkNick(E.value); if (!E.res || E.res.ok) E.res = { ok: false, reason: "taken", suggestions: [] }; }
      else E.err = errMsg(e);
      entryState();
    }
  }

  /* ==========================================================================
     2 · JOURNEY
     ========================================================================== */
  const MSGS = [
    [0, ["Every number hides a story. Your first case is waiting.", "خلف كل رقم قصة. قضيتك الأولى بانتظارك."]],
    [1, ["First clue found. Keep the investigation going.", "وجدت الدليل الأول. واصل التحقيق."]],
    [3, ["Level 01 complete. The bigger cases start now.", "اكتمل المستوى 01. القضايا الأكبر تبدأ الآن."]],
    [5, ["The clues are starting to connect.", "بدأت الأدلة تترابط."]],
    [7, ["Halfway through the files. Your instincts are sharpening.", "تجاوزت نصف الملفات. حدسك يزداد حدّة."]],
    [9, ["One case left between you and the rank of Master Data Detective.", "قضية واحدة تفصلك عن رتبة كبير محققي البيانات."]],
    [10, ["Every case closed. You found the truth behind the numbers.", "أغلقت كل القضايا. وجدت الحقيقة وراء الأرقام."]],
  ];
  VIEWS.journey = {
    render() {
      const done = localDone(), L = R.levels(done), st = P.state, joined = st.mode === "joined", srv = st.srv;
      const msg = T(...MSGS.filter(m => L.casesDone >= m[0]).pop()[1]);
      const C2 = 2 * Math.PI * 52;
      const curCase = L.currentCase;
      const inCase = inGame && typeof C !== "undefined" && C && C.n === curCase;
      const ctaLabel = L.allDone ? T("Replay the final case", "أعد لعب القضية الأخيرة")
        : inCase ? T("Back to your case", "عُد إلى قضيتك") : T("Continue · ", "تابع · ") + caseLabel(curCase);
      const preUncounted = joined ? done.map((d, c) => d && st.preDone && st.preDone[c] && !caseStatus(c).counted ? c : -1).filter(c => c >= 0) : [];
      const ncList = joined ? Object.keys(st.nc || {}).map(Number).filter(c => !caseStatus(c).counted) : [];
      const q = P.queue.filter(e => e.t === "done").length;
      const notes = [];
      if (P.configured && !joined) notes.push(`<div class="note">${ic("trophy")}<span style="flex:1">${T("Your progress is saved on this device. Join the leaderboard with a nickname to earn points for the cases you solve next.", "تقدّمك محفوظ على هذا الجهاز. انضم إلى الترتيب العام باسم مستعار لتكسب نقاطًا على القضايا التي تحلّها بعد ذلك.")}</span><button class="btn sm pri" type="button" data-act="join">${T("Join", "انضم")}</button></div>`);
      if (preUncounted.length) notes.push(`<div class="note or">${ic("info")}<span>${T("Solved before you joined: ", "حُلّت قبل انضمامك: ")}<b>${preUncounted.map(caseLabel).join(" · ")}</b>. ${T("Replay them to earn their points.", "أعد لعبها لتكسب نقاطها.")}</span></div>`);
      if (ncList.length) notes.push(`<div class="note or">${ic("info")}<span>${T("Not counted yet: ", "لم تُحتسب بعد: ")}<b>${ncList.map(caseLabel).join(" · ")}</b>. ${T("The leaderboard counts cases in order, so replay the earlier cases under your nickname first.", "الترتيب العام يحتسب القضايا بالترتيب، لذا أعد لعب القضايا السابقة باسمك أولًا.")}</span></div>`);
      if (joined && q) notes.push(`<div class="note">${ic("sync")}<span>${P.status === "offline" ? T("You're offline. Solved cases are kept and will be sent when you're back online.", "أنت غير متصل. القضايا المحلولة محفوظة وستُرسل عند عودة الاتصال.") : T("Saving your latest case to the leaderboard…", "جارٍ حفظ قضيتك الأخيرة في الترتيب العام…")}</span></div>`);

      const stations = [];
      for (let l = 1; l <= R.LEVELS; l++) {
        const cs = R.casesOfLevel(l), allDone = cs.every(c => done[c]), hasCur = cs.includes(curCase);
        const state = allDone ? "done" : hasCur ? "cur" : (curCase != null && R.levelOfCase(curCase) + 1 === l) ? "next" : "lock";
        const pinIn = state === "done" ? ic("check") : state === "lock" ? ic("lock", "sm") : n2(l);
        let body = "";
        if (l === 1 || state === "done") {
          body += `<div class="cases">${cs.map(c => caseRow(c, curCase)).join("")}</div>`;
        }
        if (state === "cur" && l !== 1) body += `<p class="desc">${esc(mission(curCase))}</p>`;
        if (state === "cur") body += `<div class="foot"><span class="chip pu">${ic("pin", "sm")} ${T("You are here", "أنت هنا")}</span><button class="btn pri sm" type="button" data-act="play" data-c="${curCase}">${inCase ? T("Back to case", "عُد إلى القضية") : T("Open case", "افتح القضية")} ${ic("arrow", "sm flip")}</button></div>`;
        if (state === "next" || state === "lock") body += `<div class="unl">${ic("lock", "sm")} ${l === 2 ? T("Unlocks when you solve Cases 01–03", "يُفتح بعد حل القضايا 01–03") : T("Unlocks when you complete Level ", "يُفتح بعد إكمال المستوى ") + n2(l - 1)}</div>`;
        if (state === "done") {
          const s = cs.map(caseStatus), cnt = s.filter(x => x.counted).length;
          const sync = !joined ? `<span class="sync off">${ic("file", "sm")} ${T("Saved on this device", "محفوظة على هذا الجهاز")}</span>`
            : cnt === cs.length ? `<span class="sync">${ic("cloud", "sm")} ${T("Saved to the leaderboard", "محفوظة في الترتيب العام")}</span>`
              : s.some(x => x.pending) ? `<span class="sync wait">${ic("sync", "sm")} ${T("Waiting to sync", "بانتظار المزامنة")}</span>`
                : `<span class="sync wait">${ic("info", "sm")} ${T("Not on the leaderboard yet", "غير محتسبة في الترتيب بعد")}</span>`;
          body += `<div class="foot">${sync}${l > 1 ? `<button class="btn sm" type="button" data-act="play" data-c="${cs[0]}">${ic("replay", "sm")} ${T("Replay", "أعد اللعب")}</button>` : ""}</div>`;
        }
        stations.push(`<li class="st ${state}" style="--i:${l - 1}">
          <span class="pin" aria-hidden="true">${pinIn}</span>
          <div class="card box">
            ${state === "done" ? `<span class="stamp2 stampf" aria-hidden="true">${T("LEVEL COMPLETE", "مستوى مكتمل")}</span>` : ""}
            <div class="lv">${T("LEVEL ", "المستوى ")}${n2(l)}<span class="sr"> · ${state === "done" ? T("completed", "مكتمل") : state === "cur" ? T("current", "الحالي") : T("locked", "مقفل")}</span></div>
            <h3>${esc(levelTitle(l))}</h3>
            <span class="rk">${ic("star", "sm")} ${state === "done" ? T("Rank earned: ", "الرتبة المكتسبة: ") : T("Rank to earn: ", "الرتبة القادمة: ")}${rankTitle(l)}</span>
            ${body}
          </div></li>`);
      }
      const pointsChip = joined && srv ? `<span class="chip">${ic("trophy", "sm")} <b class="num" data-count="${srv.points}">${fmt(srv.points)}</b>&nbsp;${T("pts", "نقطة")}</span>`
        : `<span class="chip">${ic("trophy", "sm")} ${P.configured ? T("Points: join to earn", "النقاط: انضم لتكسبها") : T("Points: offline", "النقاط: غير متصل")}</span>`;
      const gr = gameRank();
      return `
      <section class="card jhead" aria-labelledby="ddp-jh">
        <div class="ring" role="img" aria-label="${L.pct}% · ${L.casesDone}/10">
          <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="#25213B" stroke-opacity=".08" stroke-width="12"/>
          <circle class="arc" cx="60" cy="60" r="52" fill="none" stroke="#6C3FC5" stroke-width="12" stroke-linecap="round" stroke-dasharray="${RM.matches ? C2 * L.pct / 100 : 0} ${C2}" data-to="${C2 * L.pct / 100}" data-c="${C2}"/></svg>
          <div class="v"><div><b class="num" data-count="${L.pct}" data-suffix="%">${L.pct}%</b><small>${L.casesDone}/10 ${T("cases", "قضايا")}</small></div></div>
        </div>
        <div>
          <div class="eyebrow">${T("Investigation journey", "مسار التحقيق")}</div>
          <h1 id="ddp-jh" class="disp">${T("Your path to Master Data Detective", "طريقك إلى رتبة كبير محققي البيانات")}</h1>
          <p class="msg">${msg}</p>
          <div class="meta">${gr ? `<span class="chip">${ic("star", "sm")} ${esc(gr)}</span>` : ""}${pointsChip}<span class="chip">${ic("layers", "sm")} ${L.levelsDone}/8 ${T("levels", "مستويات")}</span></div>
        </div>
        <div class="cta">${inGame ? `<button class="btn pri" type="button" data-act="play" data-c="${L.allDone ? 9 : curCase}">${ctaLabel} ${ic("arrow", "flip")}</button>` : ""}
          <button class="btn" type="button" data-act="${pageMode ? "go" : "close"}" data-v="board">${ic("back", "flip")} ${T("Back to the game", "العودة إلى اللعبة")}</button></div>
      </section>
      ${notes.length ? `<div class="jnotes">${notes.join("")}</div>` : ""}
      <div class="trail" data-trail>
        <svg class="path" aria-hidden="true" data-path></svg>
        <ol aria-label="${T("Levels", "المستويات")}">${stations.join("")}</ol>
      </div>
      <div class="card finale${L.allDone ? " won" : ""}" style="margin-top:6px">
        ${ic("crown", "crown")}
        <div class="disp">${L.allDone ? T("Investigation complete", "اكتمل التحقيق") : T("Final report", "التقرير النهائي")}</div>
        <p class="mu" style="margin-top:6px">${L.allDone ? T("You earned the rank Master Data Detective.", "حصلت على رتبة كبير محققي البيانات.") : T("Complete Level 08 to unlock the finale and your Detective Credential.", "أكمل المستوى 08 لفتح الخاتمة وبطاقة اعتماد المحقق.")}</p>
      </div>`;
    },
    after(anim) {
      drawPath(anim);
      countUp(anim);
      const arc = O.ov.querySelector(".ring .arc");
      if (arc && anim && !RM.matches) requestAnimationFrame(() => requestAnimationFrame(() => arc.setAttribute("stroke-dasharray", `${arc.dataset.to} ${arc.dataset.c}`)));
      else if (arc) arc.setAttribute("stroke-dasharray", `${arc.dataset.to} ${arc.dataset.c}`);
      if (!this._ro && window.ResizeObserver) { this._ro = new ResizeObserver(() => drawPath(false)); }
      const t = O.ov.querySelector("[data-trail]"); if (t && this._ro) { this._ro.disconnect(); this._ro.observe(t); }
    },
    leave() { this._ro && this._ro.disconnect(); }
  };
  function caseRow(c, curCase) {
    const s = caseStatus(c);
    let cls = "lock", tail = `${ic("lock", "sm")}`;
    if (s.done) {
      if (s.counted) { cls = "ok"; tail = `<span class="q">${s.best != null ? s.best + "%" : ""}</span><span class="pts">+${s.pts} ${T("pts", "نقطة")}</span>`; }
      else if (s.pending) { cls = "ok"; tail = `<span class="sync wait">${ic("sync", "sm")} ${T("syncing", "مزامنة")}</span>`; }
      else if (s.joined && (s.pre || s.nc)) { cls = "pre"; tail = `<button class="btn sm" type="button" data-act="play" data-c="${c}" title="${T("Replay to earn points", "أعد اللعب لتكسب النقاط")}">${ic("replay", "sm")} ${T("Earn points", "اكسب النقاط")}</button>`; }
      else { cls = "ok"; tail = `<span class="q">${T("solved", "محلولة")}</span>`; }
    } else if (c === curCase) { cls = "now"; tail = `<span class="chip pu" style="padding:1px 8px">${T("current", "الحالية")}</span>`; }
    return `<div class="case ${cls}">${s.done ? ic("check", "sm") : c === curCase ? ic("pin", "sm") : ""}<span>${c <= 2 ? `<span class="mu">${n2(c + 1)}</span> ` : ""}${esc(caseTitle(c))}</span><span class="tail">${tail}</span></div>`;
  }
  function drawPath(anim) {
    const trail = O && O.ov.querySelector("[data-trail]"); if (!trail) return;
    const svg = trail.querySelector("[data-path]"), box = trail.getBoundingClientRect();
    const pins = [...trail.querySelectorAll(".st .pin")].map(p => { const r = p.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]; });
    if (pins.length < 2) return;
    const states = [...trail.querySelectorAll(".st")].map(s => s.classList.contains("done") ? "done" : s.classList.contains("cur") ? "cur" : "x");
    const seg = (a, b) => { const my = (a[1] + b[1]) / 2; return `M${a[0].toFixed(1)} ${a[1].toFixed(1)} C${a[0].toFixed(1)} ${my.toFixed(1)} ${b[0].toFixed(1)} ${my.toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`; };
    let base = "", done = "", cur = "";
    for (let i = 0; i < pins.length - 1; i++) {
      const s = seg(pins[i], pins[i + 1]); base += s;
      if (states[i] === "done" && states[i + 1] === "done") done += s;
      else if (states[i] === "done" && states[i + 1] === "cur") cur += s;
    }
    svg.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
    svg.innerHTML = `<path class="p-base" d="${base}"/>${done ? `<path class="p-done" d="${done}"/>` : ""}${cur ? `<path class="p-cur" d="${cur}"/>` : ""}`;
    if (anim && !RM.matches) {
      const p = svg.querySelector(".p-done");
      if (p && p.getTotalLength) {
        const len = p.getTotalLength(); p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
        p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 1400, delay: 250, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" });
      }
    }
  }
  function countUp(anim) {
    O.ov.querySelectorAll("[data-count]").forEach(el => {
      const to = +el.dataset.count, sfx = el.dataset.suffix || "";
      if (!anim || RM.matches || !Number.isFinite(to) || to === 0) { el.textContent = fmt(to) + sfx; return; }
      const t0 = performance.now(), d = 1100;
      const step = t => { const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(Math.round(to * e)) + sfx; if (k < 1) requestAnimationFrame(step); };
      el.textContent = fmt(0) + sfx; requestAnimationFrame(step);
    });
  }

  /* ==========================================================================
     3 · LEADERBOARD
     ========================================================================== */
  const PAGE = 25;
  const B = { rows: [], total: null, search: "", loading: false, error: null, me: null, seq: 0, end: false, fresh: 0 };
  VIEWS.board = {
    enter() { if (!B.rows.length || B.stale) loadBoard(true); },
    render() {
      const st = P.state, joined = st.mode === "joined";
      const head = `<div class="lbhead"><div><div class="eyebrow">${T("Global leaderboard", "الترتيب العام")}</div>
          <h1 class="disp">${T("The Detectives' Board", "لوحة المحققين")}</h1>
          <p class="mu" style="margin-top:4px">${T("Every detective with at least one solved case, ranked by points.", "كل محقق حلّ قضية واحدة على الأقل، مرتّبين حسب النقاط.")}</p></div>
        <div class="lbside">${B.total != null && !B.search ? `<span class="chip">${ic("user", "sm")} <span class="num">${fmt(B.total)}</span> ${T("detectives", "محققًا")}</span>` : ""}
          ${P.configured ? `<button class="btn sm" type="button" data-act="reload" aria-label="${T("Refresh", "تحديث")}">${ic("sync", "sm")} ${T("Refresh", "تحديث")}</button>` : ""}
          <button class="btn sm" type="button" data-act="rules">${ic("info", "sm")} ${T("How points work", "كيف تُحسب النقاط")}</button></div></div>`;
      if (!P.configured) return head + stateCard("cloudoff", T("The global leaderboard is being set up", "الترتيب العام قيد الإعداد"), T("Online rankings aren't connected yet. Your progress is saved on this device in the meantime.", "لم يُفعَّل الترتيب عبر الإنترنت بعد. تقدّمك محفوظ على هذا الجهاز في الوقت الحالي."));
      const podium = !B.search && B.rows.length ? podiumHtml(B.rows.slice(0, 3)) : "";
      const listRows = B.search ? B.rows : B.rows.slice(3);
      let body;
      if (B.loading && !B.rows.length) body = `<ul class="rows">${hdRow()}${skel(6)}</ul>`;
      else if (B.error && !B.rows.length) body = stateCard(B.error === "network" ? "cloudoff" : "info", B.error === "network" ? T("You're offline", "أنت غير متصل") : T("Couldn't load the leaderboard", "تعذّر تحميل الترتيب"), errMsg({ code: B.error }), `<button class="btn pri" type="button" data-act="reload">${ic("sync", "sm")} ${T("Try again", "حاول مجددًا")}</button>`);
      else if (!B.rows.length && B.search) body = stateCard("search", T("No detective with that name", "لا يوجد محقق بهذا الاسم"), T("Check the spelling, or search part of the nickname.", "تحقّق من الكتابة أو ابحث بجزء من الاسم."));
      else if (!B.rows.length) body = stateCard("trophy", T("No detectives on the board yet", "لا يوجد محققون في اللوحة بعد"), T("Solve a case with your nickname and be the first name here.", "حُلّ قضية باسمك المستعار وكن أول اسم هنا."), joined || !P.configured ? "" : `<button class="btn pri" type="button" data-act="join">${T("Join the leaderboard", "انضم إلى الترتيب العام")}</button>`);
      else body = `<ul class="rows">${hdRow()}${listRows.map((r, i) => rowHtml(r, i)).join("")}${B.loading ? skel(3) : ""}</ul>
          <div class="more">${B.end ? `<span class="mu" style="font-size:13px;font-weight:700">${T("You've reached the end of the board.", "وصلت إلى نهاية اللوحة.")}</span>` : `<button class="btn" type="button" data-act="more" ${B.loading ? "disabled" : ""}>${B.loading ? `<span class="spin"></span>` : ""} ${T("Load more", "عرض المزيد")}</button>`}
          <span class="mu num" style="font-size:12.5px;font-weight:700">${T("Showing ", "يُعرض ")}${fmt(B.rows.length)}${T(" of ", " من ")}${fmt(B.total)}</span></div>`;
      return head + podium + meStrip() + `<section class="card" style="overflow:hidden">
        <div class="tools"><label class="search">${ic("search", "sm")}<span class="sr">${T("Search a nickname", "ابحث عن اسم مستعار")}</span><input type="search" data-search value="${esc(B.search)}" placeholder="${T("Search a nickname", "ابحث عن اسم مستعار")}" maxlength="40" autocomplete="off"></label>
        ${B.search && B.total != null ? `<span class="mu" style="font-size:13px;font-weight:700">${fmt(B.total)} ${T("found", "نتيجة")}</span>` : ""}</div>
        ${body}</section>`;
    },
    after(anim) { B.fresh = 0; if (anim) countUp(true); }
  };
  const hdRow = () => `<li class="row hd" aria-hidden="true"><span>${T("Rank", "الترتيب")}</span><span>${T("Detective", "المحقق")}</span><span>${T("Points", "النقاط")}</span><span>${T("Highest level", "أعلى مستوى")}</span><span>${T("Levels completed", "المستويات المكتملة")}</span><span>${T("Badges", "الشارات")}</span></li>`;
  const skel = n => Array.from({ length: n }, () => `<li class="row skel" aria-hidden="true"><span class="sk" style="width:28px"></span><span class="who"><span class="av"></span><span class="sk" style="width:120px"></span></span><span class="sk" style="width:50px"></span><span class="c-hl"><span class="sk" style="width:36px"></span></span><span class="c-cl"><span class="sk" style="width:110px"></span></span><span class="c-bd"><span class="sk" style="width:24px"></span></span></li>`).join("");
  const pips = n => `<span class="pips" role="img" aria-label="${n}/8">${Array.from({ length: 8 }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</span>`;
  function rowHtml(r, i) {
    const isNew = i >= B.rows.length - B.fresh - (B.search ? 0 : 3);
    const lab = `#${r.rank} ${r.nickname}, ${fmt(r.points)} ${T("points", "نقطة")}`;
    return `<li class="row${r.is_me ? " mine" : ""}${isNew ? " new" : ""}" style="--i:${i % PAGE}" tabindex="0" role="button" data-open-player="${esc(r.nickname)}" aria-label="${esc(lab)}">
      <span class="r${r.rank <= 3 ? " t3" : ""}">#${r.rank}</span>
      <span class="who">${av(r.nickname)}<b data-you="${T("YOU", "أنت")}">${esc(r.nickname)}</b></span>
      <span class="n">${fmt(r.points)}</span>
      <span class="c-hl"><span class="lvc">${r.highest_level ? n2(r.highest_level) : "–"}</span></span>
      <span class="c-cl">${pips(r.levels_done)}</span>
      <span class="c-bd bd">${ic("star", "sm")} ${r.badges}</span>
      <span class="sub">${T("Highest level", "أعلى مستوى")} <span class="lvc">${r.highest_level ? n2(r.highest_level) : "–"}</span> · ${r.levels_done}/8 · ${ic("star", "sm")} ${r.badges}</span></li>`;
  }
  function podiumHtml(top) {
    const slot = (r, place) => r
      ? `<button class="pod p${place}${r.is_me ? " mine" : ""}" type="button" data-open-player="${esc(r.nickname)}" aria-label="#${r.rank} ${esc(r.nickname)}, ${fmt(r.points)} ${T("points", "نقطة")}">
          ${place === 1 ? ic("crown", "crown") : ""}${av(r.nickname)}<span class="nm">${esc(r.nickname)}</span><span class="pt num">${fmt(r.points)} ${T("pts", "نقطة")}</span>
          <span class="blk"><span class="disp">${r.rank}</span><small>${T("LEVEL ", "المستوى ")}${r.highest_level ? n2(r.highest_level) : "–"}</small></span></button>`
      : `<div class="pod p${place} empty" aria-hidden="true"><span class="av">?</span><span class="nm">${T("Open spot", "مكان شاغر")}</span><span class="pt">&nbsp;</span><span class="blk"><span class="disp">${place}</span></span></div>`;
    return `<div class="podium" role="list" aria-label="${T("Top three", "المراكز الثلاثة الأولى")}">${slot(top[1], 2)}${slot(top[0], 1)}${slot(top[2], 3)}</div><div class="podbase" aria-hidden="true"></div>`;
  }
  function meStrip() {
    const st = P.state;
    if (st.mode !== "joined") return P.configured ? `<div class="card me cta"><span style="display:flex;gap:10px;align-items:center">${ic("trophy")}<b>${T("Want your name on this board?", "تريد اسمك على هذه اللوحة؟")}</b></span><span class="mu" style="font-size:13.5px">${T("Join with a nickname. No email or password.", "انضم باسم مستعار. بلا بريد ولا كلمة مرور.")}</span><button class="btn pri sm" type="button" data-act="join">${T("Join the leaderboard", "انضم إلى الترتيب العام")}</button></div>` : "";
    const srv = st.srv || {}, me = B.me;
    const rk = me && me.rank != null ? `#${me.rank}` : "–";
    return `<div class="card me" aria-label="${T("Your position", "موقعك")}">
      <span class="lbl">${T("YOUR POSITION", "موقعك")}</span><span class="rkn disp">${rk}</span>
      <span class="who">${av(st.nick)}<b>${esc(st.nick)}</b>${me && me.rank == null ? `<span class="mu" style="font-size:12.5px">· ${T("solve a case to enter the board", "حُلّ قضية لتدخل اللوحة")}</span>` : ""}</span>
      <span class="n xh" style="font-weight:800">${srv.points != null ? fmt(srv.points) + " " + T("pts", "نقطة") : ""}</span>
      <span class="xh"><button class="btn sm" type="button" data-act="findme">${ic("search", "sm")} ${T("Find me", "ابحث عني")}</button></span></div>`;
  }
  const stateCard = (icon, h, p, extra = "") => `<div class="state"><span class="big">${ic(icon)}</span><h3>${h}</h3><p>${p}</p>${extra}</div>`;
  async function loadBoard(reset) {
    if (!P.configured) return;
    const seq = ++B.seq;
    if (reset) { B.rows = []; B.end = false; B.total = null; B.error = null; }
    B.loading = true; if (view === "board") draw(false);
    try {
      const [rows, me] = await Promise.all([
        P.leaderboard(PAGE, B.rows.length, B.search || null),
        reset && P.state.mode === "joined" ? P.standing().catch(() => null) : Promise.resolve(B.me)
      ]);
      if (seq !== B.seq) return;
      const add = (rows || []).map(r => ({ ...r, rank: Number(r.rank), total: Number(r.total) }));
      B.fresh = add.length; B.rows = B.rows.concat(add); B.me = me;
      B.total = add.length ? add[0].total : (reset ? 0 : B.total);
      B.end = B.rows.length >= (B.total || 0) || add.length < PAGE; B.error = null; B.stale = false;
    } catch (e) { if (seq !== B.seq) return; B.error = e.code === "network" ? "network" : "other"; }
    B.loading = false;
    if (view === "board") { const y = O.ov.scrollTop; draw(reset && B.rows.length > 0 && !B.search); O.ov.scrollTop = y; }
  }
  let searchT = null;

  /* ---------------- public profile dialog ---------------- */
  async function openPlayer(nick) {
    dlg(`<div class="state" style="padding:30px 0"><span class="spin" style="width:28px;height:28px;border-radius:50%;border:3px solid var(--pu);border-inline-end-color:transparent;animation:spin .8s linear infinite"></span></div>`, nick);
    let p = null, err = null;
    try { p = await P.publicProfile(nick); } catch (e) { err = e; }
    if (!O.dlgs.firstElementChild) return;
    if (err || !p) { dlg(stateCard("info", err ? T("Couldn't load this profile", "تعذّر تحميل هذا الملف") : T("Profile not found", "الملف غير موجود"), err ? errMsg(err) : T("This detective may have changed their nickname.", "ربما غيّر هذا المحقق اسمه.")), nick); return; }
    const solved = new Map((p.cases || []).map(c => [c.case, c.best_quality]));
    dlg(`<div style="display:flex;gap:14px;align-items:center;margin-bottom:16px;padding-inline-end:40px">${av(p.nickname)}
        <div style="min-width:0"><div class="eyebrow">${T("Detective file", "ملف المحقق")}${p.is_me ? " · " + T("you", "أنت") : ""}</div><h2 class="disp" style="font-size:30px;margin:0;overflow-wrap:anywhere">${esc(p.nickname)}</h2></div></div>
      <div class="stats" style="grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px">
        <div class="card stat hl" style="padding:12px"><div class="k">${T("Rank", "الترتيب")}</div><div class="v">${p.rank != null ? "#" + p.rank : "–"}</div></div>
        <div class="card stat" style="padding:12px"><div class="k">${T("Points", "النقاط")}</div><div class="v">${fmt(p.points)}</div></div>
        <div class="card stat" style="padding:12px"><div class="k">${T("Levels", "المستويات")}</div><div class="v">${p.levels_done}<small>/8</small></div></div></div>
      <p class="mu" style="font-size:13.5px;margin-bottom:8px"><b>${T("Highest level: ", "أعلى مستوى: ")}</b>${p.highest_level ? n2(p.highest_level) : "–"}</p>
      <div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:14px" aria-label="${T("Cases solved", "القضايا المحلولة")}">${Array.from({ length: 10 }, (_, c) => `<span class="chip${solved.has(c) ? " em" : ""}" style="padding:2px 8px" title="${esc(caseTitle(c))}${solved.has(c) && solved.get(c) != null ? " · " + solved.get(c) + "%" : ""}">${solved.has(c) ? ic("check", "sm") : ""}${n2(c + 1)}</span>`).join("")}</div>
      <div class="badges" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr))">${(p.badges || []).length ? p.badges.map((b, i) => `<div class="badge" style="--i:${i}"><div class="bi">${ic(BADGE_T[b] ? BADGE_T[b][2] : "star")}</div>${badgeName(b)}</div>`).join("") : `<p class="mu" style="font-size:13.5px">${T("No badges yet.", "لا شارات بعد.")}</p>`}</div>
      <p class="mu" style="font-size:12.5px;margin-top:14px">${ic("clock", "sm")} ${T("Last active: ", "آخر نشاط: ")}${p.last_active ? fmtDate(p.last_active) : T("Not available", "غير متاح")}</p>
      ${p.is_me ? `<div class="acts"><button class="btn pri" type="button" data-act="go" data-v="profile">${T("Open my profile", "افتح ملفي")}</button></div>` : ""}`, p.nickname);
  }
  function fmtDate(d) {
    try { const dt = new Date(d.length === 10 ? d + "T12:00:00Z" : d), days = Math.floor((Date.now() - dt.getTime()) / 864e5);
      if (days <= 0) return T("Today", "اليوم"); if (days === 1) return T("Yesterday", "أمس");
      return dt.toLocaleDateString(ar() ? "ar-u-ca-gregory-nu-latn" : "en-GB", { year: "numeric", month: "long", day: "numeric" }); } catch (e) { return "–"; }
  }

  /* ==========================================================================
     4 · PROFILE (mine)
     ========================================================================== */
  const PR = { renaming: false, rn: "", rres: null, rbusy: false, rerr: "", loading: false, err: null };
  VIEWS.profile = {
    enter() { Object.assign(PR, { renaming: false, rres: null, rerr: "" }); if (P.state.mode === "joined") { PR.loading = !P.state.srv; P.refresh().then(() => { PR.loading = false; PR.err = null; view === "profile" && draw(false); }).catch(e => { PR.loading = false; PR.err = e.code; view === "profile" && draw(false); }); } },
    render() {
      const st = P.state, joined = st.mode === "joined", srv = joined ? st.srv : null;
      const done = localDone(), L = R.levels(done), gr = gameRank();
      if (joined && !srv) return PR.err ? stateCard("cloudoff", T("Couldn't load your profile", "تعذّر تحميل ملفك"), errMsg({ code: PR.err }), `<button class="btn pri" type="button" data-act="go" data-v="profile">${T("Try again", "حاول مجددًا")}</button>`)
        : stateCard("sync", T("Loading your detective file…", "جارٍ تحميل ملفك…"), "");
      const name = joined ? st.nick : T("Guest detective", "محقق ضيف");
      const na = t => `<div class="na">${ic("info", "sm")} ${t}</div>`;
      const ranked = srv && srv.rank != null;
      const hd = `<section class="card phead">${av(joined ? name : "?")}
        <div style="min-width:0"><div class="eyebrow">${T("Detective file", "ملف المحقق")}</div><h1 class="disp">${esc(name)}</h1>
          <div class="tags">${gr ? `<span class="chip">${ic("star", "sm")} ${esc(gr)}</span>` : ""}${srv ? `<span class="chip pu">${ic("trophy", "sm")} <b class="num" data-count="${srv.points}">${fmt(srv.points)}</b>&nbsp;${T("pts", "نقطة")}</span>` : ""}
          ${joined ? (P.queue.length ? `<span class="chip or">${ic("sync", "sm")} ${T("Syncing", "مزامنة")}</span>` : `<span class="chip em">${ic("cloud", "sm")} ${T("On the leaderboard", "في الترتيب العام")}</span>`) : `<span class="chip">${ic("file", "sm")} ${T("This device only", "هذا الجهاز فقط")}</span>`}</div></div>
        <div class="rkbig"><div class="eyebrow">${T("Global rank", "الترتيب العام")}</div>${ranked ? `<div class="disp num">#${srv.rank}</div><div class="mu num" style="font-size:12.5px;font-weight:700">${T("of ", "من ")}${fmt(srv.total)}</div>` : `<div class="na">${joined ? T("Solve a case to get ranked", "حُلّ قضية لتحصل على ترتيب") : T("Not on the leaderboard", "خارج الترتيب العام")}</div>`}</div></section>`;
      // figures: server values when joined; the game's local values otherwise (clearly labelled)
      const pts = srv ? `<div class="v num"><span data-count="${srv.points}">${fmt(srv.points)}</span><small> / ${fmt(R.MAX_POINTS)}</small></div><div class="meter" style="margin-top:8px"><i data-w="${srv.points / R.MAX_POINTS * 100}"></i></div>` : na(P.configured ? T("Join to earn points", "انضم لتكسب النقاط") : T("Not available offline", "غير متاح دون اتصال"));
      const lv = srv ? srv.levels_done : L.levelsDone, cur = srv ? srv.current_level : L.current, hi = srv ? srv.highest_level : L.highest;
      const prog = srv ? Math.round(srv.cases_done / 10 * 100) : L.pct;
      const bestQ = srv && srv.cases && srv.cases.some(c => c.best_quality != null) ? Math.max(...srv.cases.filter(c => c.best_quality != null).map(c => c.best_quality)) : null;
      const earned = new Set(srv ? srv.badges : []), local = new Set(localBadges());
      const stats = `<div class="stats">
        <div class="card stat hl"><div class="k">${ic("trophy", "sm")} ${T("Points", "النقاط")}</div>${pts}</div>
        <div class="card stat"><div class="k">${ic("layers", "sm")} ${T("Levels completed", "المستويات المكتملة")}</div><div class="v num">${lv}<small> / 8</small></div></div>
        <div class="card stat"><div class="k">${ic("pin", "sm")} ${T("Current level", "المستوى الحالي")}</div><div class="v num">${n2(cur)}</div></div>
        <div class="card stat"><div class="k">${ic("chart", "sm")} ${T("Highest level", "أعلى مستوى")}</div>${hi ? `<div class="v num">${n2(hi)}</div>` : na(T("No level solved yet", "لم يُحل أي مستوى بعد"))}</div>
        <div class="card stat"><div class="k">${ic("map", "sm")} ${T("Progress", "التقدم")}</div><div class="v num">${prog}%</div><div class="meter" style="margin-top:8px"><i data-w="${prog}"></i></div></div>
        <div class="card stat"><div class="k">${ic("star", "sm")} ${T("Badges", "الشارات")}</div><div class="v num">${srv ? earned.size : local.size}<small> / 12</small></div></div>
        <div class="card stat"><div class="k">${ic("bolt", "sm")} ${T("Best case score", "أفضل درجة قضية")}</div>${bestQ != null ? `<div class="v num">${bestQ}%</div>` : na(T("No score recorded yet", "لا درجة مسجلة بعد"))}</div>
        <div class="card stat"><div class="k">${ic("clock", "sm")} ${T("Last active", "آخر نشاط")}</div>${srv && srv.last_active_at ? `<div class="v txt">${fmtDate(srv.last_active_at)}</div>` : na(T("Not available", "غير متاح"))}</div></div>`;
      const badges = R.BADGES.map((b, i) => {
        const on = earned.has(b), lo = !on && local.has(b);
        return `<div class="badge${on ? "" : lo ? " local" : " off"}" style="--i:${i}" title="${esc(badgeDesc(b))}"><div class="bi">${ic(on || lo ? (BADGE_T[b][2]) : "lock")}</div>${badgeName(b)}${lo ? `<small>${joined ? T("earned on this device", "مكتسبة على هذا الجهاز") : T("this device", "هذا الجهاز")}</small>` : ""}</div>`;
      }).join("");
      const caseRows = Array.from({ length: 10 }, (_, c) => {
        const s = caseStatus(c);
        const status = s.counted ? `<span class="chip em" style="padding:1px 8px">${T("counted", "محتسبة")}</span>` : s.pending ? `<span class="chip or" style="padding:1px 8px">${T("syncing", "مزامنة")}</span>` : s.done ? `<span class="chip" style="padding:1px 8px">${joined ? T("not counted", "غير محتسبة") : T("solved", "محلولة")}</span>` : `<span class="mu">–</span>`;
        return `<tr><td><span class="mu num">${n2(c + 1)}</span> ${esc(caseTitle(c))}</td><td>${status}</td><td class="n">${s.best != null ? `<span class="qbar"><i style="width:${s.best}%"></i></span>${s.best}%` : "–"}</td><td class="n">${s.pts != null ? fmt(s.pts) : "–"}</td></tr>`;
      }).join("");
      const idn = joined ? `<section class="card sec idn"><h2>${ic("shield")} ${T("Your guest identity", "هويتك كضيف")}</h2>
          <p>${T("You play as a guest. Your detective file is tied to this browser. If you clear browser data or switch device, it can't be recovered.", "أنت تلعب كضيف. ملفك مرتبط بهذا المتصفح، ولا يمكن استعادته إذا مسحت بيانات المتصفح أو غيّرت الجهاز.")}</p>
          <p class="mu" style="font-size:13px">${T("Account recovery (email or Google) may be added later without losing progress.", "قد تُضاف لاحقًا استعادة الحساب (بالبريد أو Google) دون فقدان التقدم.")}</p>
          ${PR.renaming ? `<form class="rnm" data-submit="rename" novalidate><div class="inp${PR.rres && !PR.rres.ok ? " bad" : ""}">${ic("user")}<input data-rn maxlength="40" value="${esc(PR.rn)}" aria-label="${T("New nickname", "الاسم الجديد")}" autocomplete="off"></div>
              <button class="btn pri" type="submit" ${PR.rbusy ? "disabled" : ""}>${PR.rbusy ? '<span class="spin"></span>' : ""}${T("Save", "حفظ")}</button><button class="btn" type="button" data-act="rncancel">${T("Cancel", "إلغاء")}</button></form>
              <div class="hint ${PR.rerr ? "bad" : ""}" aria-live="polite">${esc(PR.rerr)}</div>`
            : `<div class="acts"><button class="btn" type="button" data-act="rename">${ic("edit", "sm")} ${T("Change nickname", "تغيير الاسم")}</button><button class="btn danger" type="button" data-act="delete">${ic("trash", "sm")} ${T("Delete my data", "حذف بياناتي")}</button></div>`}</section>`
        : `<section class="card sec idn"><h2>${ic("shield")} ${T("Playing on this device only", "تلعب على هذا الجهاز فقط")}</h2><p>${T("Your progress and badges are saved in this browser. Join with a nickname to appear on the global leaderboard and earn points for the cases you solve next.", "تقدّمك وشاراتك محفوظة في هذا المتصفح. انضم باسم مستعار لتظهر في الترتيب العام وتكسب نقاطًا على القضايا التي تحلّها بعد ذلك.")}</p>
          ${P.configured ? `<div class="acts"><button class="btn pri" type="button" data-act="join">${T("Join the leaderboard", "انضم إلى الترتيب العام")}</button></div>` : `<p class="mu" style="font-size:13px">${errMsg({ code: "off" })}</p>`}</section>`;
      return hd + stats + `<div class="pgrid">
        <div style="display:grid;gap:18px;align-content:start">
          <section class="card sec"><h2>${ic("star")} ${T("Badges", "الشارات")}</h2><div class="badges">${badges}</div></section>
          <section class="card sec"><h2>${ic("file")} ${T("Case files", "ملفات القضايا")}</h2><div style="overflow-x:auto"><table class="ctable"><thead><tr><th>${T("Case", "القضية")}</th><th>${T("Leaderboard", "الترتيب")}</th><th class="n">${T("Best score", "أفضل درجة")}</th><th class="n">${T("Points", "النقاط")}</th></tr></thead><tbody>${caseRows}</tbody></table></div>
            <p class="mu" style="font-size:12.5px;margin-top:10px">${T("Points per case = 100 for solving it the first time + your best Investigation Score (0–100). Maximum 2,000.", "نقاط القضية = 100 عند حلّها أول مرة + أفضل درجة تحقيق لك (0–100). الحد الأقصى 2,000.")}</p></section>
        </div>
        <div style="display:grid;gap:18px;align-content:start">${idn}
          ${inGame ? `<section class="card sec"><h2>${ic("map")} ${T("Journey", "مسار التقدم")}</h2><div class="meter"><i data-w="${L.pct}"></i></div><p class="mu num" style="font-size:13px;margin:8px 0 12px">${L.casesDone}/10 ${T("cases solved on this device", "قضايا محلولة على هذا الجهاز")}</p><button class="btn pri" type="button" data-act="go" data-v="journey">${T("Open my journey", "افتح مسار التقدم")} ${ic("arrow", "sm flip")}</button></section>` : ""}
        </div></div>`;
    },
    after(anim) {
      countUp(anim);
      const bars = O.ov.querySelectorAll(".meter i[data-w]");
      const set = () => bars.forEach(b => b.style.width = Math.max(0, Math.min(100, +b.dataset.w)) + "%");
      anim && !RM.matches ? requestAnimationFrame(() => requestAnimationFrame(set)) : set();
    }
  };

  function confirmDelete() {
    dlg(`<h2>${T("Delete your detective file?", "حذف ملفك كمحقق؟")}</h2>
      <p>${T("This removes your nickname, points, progress record and badges from the leaderboard. It cannot be undone.", "سيحذف هذا اسمك المستعار ونقاطك وسجل تقدّمك وشاراتك من الترتيب العام. لا يمكن التراجع عن ذلك.")}</p>
      <p class="mu" style="font-size:13.5px;margin-top:8px">${T("Your game progress on this device is not affected.", "لن يتأثر تقدّمك في اللعبة على هذا الجهاز.")}</p>
      <div class="acts"><button class="btn danger solid" type="button" data-act="delyes">${ic("trash", "sm")} ${T("Yes, delete my data", "نعم، احذف بياناتي")}</button><button class="btn" type="button" data-act="dlgclose" autofocus>${T("Cancel", "إلغاء")}</button></div>`, T("Delete", "حذف"));
  }
  function rulesDlg() {
    dlg(`<h2>${T("How points and ranking work", "كيف تُحسب النقاط والترتيب")}</h2>
      <ul style="padding-inline-start:20px;margin:10px 0;display:grid;gap:8px;font-size:14.5px">
        <li>${T("<b>100 points</b> the first time you solve each of the 10 cases. Replays never add these again.", "<b>100 نقطة</b> عند حل كل قضية من القضايا العشر لأول مرة. إعادة اللعب لا تضيفها مرة أخرى.")}</li>
        <li>${T("<b>Up to 100 more</b> per case: your <b>best</b> Investigation Score (0–100%), not your last. Replaying can only raise it.", "<b>حتى 100 نقطة إضافية</b> لكل قضية: <b>أفضل</b> درجة تحقيق لك (0–100%)، لا آخر محاولة. إعادة اللعب ترفعها فقط.")}</li>
        <li>${T("The Investigation Score is the average of the skill scores shown in each case's debrief (accuracy, observation, efficiency…).", "درجة التحقيق هي متوسط درجات المهارات المعروضة في تقرير كل قضية (الدقة، الملاحظة، الكفاءة…).")}</li>
        <li>${T("Maximum: <b>2,000 points</b>. Badges are achievements and give no points.", "الحد الأقصى: <b>2,000 نقطة</b>. الشارات إنجازات ولا تمنح نقاطًا.")}</li>
        <li>${T("Ties: more solved case files first, then whoever reached the score earlier.", "عند التعادل: الأكثر حلًّا لملفات القضايا أولًا، ثم من وصل إلى النقاط أولًا.")}</li>
        <li>${T("Cases count in the game's order, and only when solved under your nickname.", "تُحتسب القضايا بترتيب اللعبة، وفقط عند حلّها باسمك المستعار.")}</li>
      </ul>`, T("Rules", "القواعد"));
  }

  /* ==========================================================================
     events
     ========================================================================== */
  function onInput(e) {
    const t = e.target;
    if (t.id === "ddp-nick") nickChanged(t.value);
    else if (t.matches("[data-agree]")) { E.agree = t.checked; entryState(); }
    else if (t.matches("[data-search]") && e.type === "input") {
      clearTimeout(searchT);
      searchT = setTimeout(async () => { B.search = t.value.trim(); await loadBoard(true); const s = O.ov.querySelector("[data-search]"); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); } }, 320);
    } else if (t.matches("[data-rn]")) { PR.rn = t.value; PR.rerr = ""; const v = R.validateNick(t.value); if (!v.ok && t.value.trim()) PR.rerr = nickMsg(v.reason); const h = O.ov.querySelector(".rnm + .hint"); if (h) { h.textContent = PR.rerr; h.className = "hint " + (PR.rerr ? "bad" : ""); } }
  }
  function onClick(e) {
    const pl = e.target.closest("[data-open-player]");
    if (pl) { openPlayer(pl.dataset.openPlayer); return; }
    const a = e.target.closest("[data-act]");
    if (!a) return;
    if (a.dataset.act === "dlgbg" && e.target !== a) return;
    act(a.dataset.act, a);
  }
  async function act(k, el) {
    switch (k) {
      case "join": closeDlg(); open("entry"); break;
      case "skip": P.skip(); close(); chip.draw(); break;
      case "sugg": { const i = O.ov.querySelector("#ddp-nick"); if (i) { i.value = el.dataset.s; nickChanged(el.dataset.s); i.focus(); } break; }
      case "close": close(); break;
      case "go": closeDlg(); open(el.dataset.v); break;
      case "lang": setLang(el.dataset.l); break;
      case "play": { const c = +el.dataset.c; close(); if (inGame) { if (!(typeof C !== "undefined" && C && C.n === c && !S.done[c])) start(c); scrollTo({ top: 0, behavior: RM.matches ? "auto" : "smooth" }); } break; }
      case "more": loadBoard(false); break;
      case "reload": B.stale = true; loadBoard(true); break;
      case "findme": { const s = O.ov.querySelector("[data-search]"); B.search = P.state.nick; if (s) s.value = B.search; loadBoard(true); break; }
      case "rules": rulesDlg(); break;
      case "dlgbg": case "dlgclose": closeDlg(); break;
      case "rename": PR.renaming = true; PR.rn = P.state.nick; PR.rerr = ""; draw(false); { const i = O.ov.querySelector("[data-rn]"); i && i.focus(); } break;
      case "rncancel": PR.renaming = false; draw(false); break;
      case "delete": confirmDelete(); break;
      case "delyes": {
        el.disabled = true;
        try { await P.deleteData(); closeDlg(); B.stale = true; toast(`${ic("check")} <span>${T("Your data was deleted from the leaderboard.", "حُذفت بياناتك من الترتيب العام.")}</span>`); draw(false); chip.draw(); }
        catch (er) { closeDlg(); toast(`${ic("info")} <span>${esc(errMsg(er))}</span>`); }
        break;
      }
    }
  }
  // form submits
  const _act = act;
  act = async function (k, el) {
    if (k === "join" && el && el.tagName === "FORM") return doJoin();
    if (k === "rename" && el && el.tagName === "FORM") {
      const v = R.validateNick(PR.rn); if (!v.ok) { PR.rerr = nickMsg(v.reason); draw(false); return; }
      PR.rbusy = true; draw(false);
      try { await P.rename(PR.rn); PR.renaming = false; PR.rbusy = false; B.stale = true; toast(`${ic("check")} <span>${T("Nickname updated.", "تم تحديث الاسم.")}</span>`, "em"); draw(false); chip.draw(); }
      catch (er) { PR.rbusy = false; PR.rerr = errMsg(er); draw(false); const i = O.ov.querySelector("[data-rn]"); i && i.focus(); }
      return;
    }
    return _act(k, el);
  };

  /* ==========================================================================
     HEADER CHIP + SIDEBAR (game only)
     ========================================================================== */
  const chip = { draw() { }, bump() { } };
  let side = null;
  function mountGameShell() {
    const header = doc.querySelector(".wk > header"), xp = doc.getElementById("xp");
    if (header) {
      const H = shadowHost("div", "ddp-chip");
      H.host.style.cssText = "display:inline-flex;flex:none";
      xp && xp.parentNode === header ? header.insertBefore(H.host, xp) : header.appendChild(H.host);
      let menuOpen = false;
      chip.draw = () => {
        H.sync();
        const st = P.state, joined = st.mode === "joined", pts = st.srv && st.srv.points != null ? st.srv.points : null;
        const label = joined ? `${esc(st.nick)}${pts != null ? `, ${fmt(pts)} ${T("points", "نقطة")}` : ""}` : T("Player menu", "قائمة اللاعب");
        const btn = joined
          ? `<button class="chipb" type="button" data-m aria-haspopup="menu" aria-expanded="${menuOpen}" aria-label="${label}">${av(st.nick)}<span class="nm">${esc(st.nick)}</span>${pts != null ? `<span class="pt">${fmt(pts)}</span>` : ""}${P.queue.length ? '<span class="dot" title="sync"></span>' : ""}</button>`
          : P.configured ? `<button class="chipb join" type="button" data-m aria-haspopup="menu" aria-expanded="${menuOpen}" aria-label="${label}">${ic("trophy", "sm")}<span class="nm">${T("Join the board", "انضم للترتيب")}</span></button>`
            : `<button class="chipb" type="button" data-m aria-haspopup="menu" aria-expanded="${menuOpen}" aria-label="${label}" style="padding:3px 12px">${ic("map", "sm")}<span class="nm">${T("Journey", "المسار")}</span></button>`;
        const item = (k, icon, t) => `<button type="button" role="menuitem" data-go="${k}">${ic(icon, "sm")} ${t}</button>`;
        H.box.innerHTML = `<div class="anchor">${btn}<div class="card menu" role="menu" ${menuOpen ? "" : "hidden"}>
          ${joined ? `<div class="hd"><b>${esc(st.nick)}</b><span class="mu">${pts != null ? fmt(pts) + " " + T("points", "نقطة") : ""}${st.srv && st.srv.rank != null ? " · #" + st.srv.rank : ""}</span></div>` : ""}
          ${!joined && P.configured ? item("join", "trophy", T("Join the leaderboard", "انضم إلى الترتيب العام")) : ""}
          ${item("journey", "map", T("My journey", "مسار التقدم"))}${item("board", "board", T("Leaderboard", "الترتيب العام"))}${item("profile", "user", T("Player profile", "ملف اللاعب"))}</div></div>`;
      };
      const setMenu = v => { menuOpen = v; chip.draw(); if (v) { const f = H.root.querySelector(".menu button"); f && f.focus(); } };
      H.root.addEventListener("click", e => {
        if (e.target.closest("[data-m]")) return setMenu(!menuOpen);
        const g = e.target.closest("[data-go]"); if (g) { setMenu(false); open(g.dataset.go === "join" ? "entry" : g.dataset.go); }
      });
      H.root.addEventListener("keydown", e => {
        if (e.key === "Escape" && menuOpen) { setMenu(false); H.root.querySelector("[data-m]").focus(); }
        if ((e.key === "ArrowDown" || e.key === "ArrowUp") && menuOpen) {
          const items = [...H.root.querySelectorAll(".menu button")], i = items.indexOf(H.root.activeElement);
          items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus(); e.preventDefault();
        }
      });
      doc.addEventListener("click", e => { if (menuOpen && !e.composedPath().includes(H.host)) setMenu(false); });
      chip.bump = () => { chip.draw(); const b = H.root.querySelector(".chipb"); if (b && !RM.matches) { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); } };
      chip.draw();
    }
    const aside = doc.querySelector("aside");
    if (aside) {
      side = shadowHost("div", "ddp-side");
      const links = aside.querySelectorAll(":scope > a");
      (links[links.length - 1] || aside.lastChild).after(side.host);
      const mq = matchMedia("(max-width: 900px)");
      const sdraw = () => {
        side.sync(); side.host.classList.toggle("inline", mq.matches);
        side.host.style.cssText = mq.matches ? "display:inline-block" : "display:block";
        side.box.innerHTML = `<div class="side"><button type="button" data-go="journey">${ic("map")} ${T("My journey", "مسار التقدم")}<span class="new">${T("NEW", "جديد")}</span></button>
          <button type="button" data-go="board">${ic("board")} ${T("Leaderboard", "الترتيب العام")}</button>
          <button type="button" data-go="profile">${ic("user")} ${T("Player profile", "ملف اللاعب")}</button></div>`;
      };
      side.draw = sdraw; sdraw();
      mq.addEventListener ? mq.addEventListener("change", sdraw) : mq.addListener(sdraw);
      side.root.addEventListener("click", e => { const g = e.target.closest("[data-go]"); g && open(g.dataset.go); });
    }
  }

  /* ---------------- language ---------------- */
  function setLang(l) {
    if (inGame) { location.hash = "#" + l; return; }
    html.lang = l; html.dir = l === "ar" ? "rtl" : "ltr";
    try { localStorage.setItem("dd_lang", l); } catch (e) { }
  }
  new MutationObserver(() => {
    if (O) { O.sync(); if (view) draw(false); }
    chip.draw(); side && side.draw();
  }).observe(html, { attributes: true, attributeFilter: ["lang"] });

  /* ---------------- server events ---------------- */
  P.on((type, d) => {
    if (type === "completed") {
      B.stale = true;
      if (!d.duplicate) {
        const msg = d.first
          ? `<span class="pts">+${fmt(d.gained)}</span><span>${T("points · ", "نقطة · ")}${esc(caseTitle(d.c))} ${T("saved to the leaderboard", "حُفظت في الترتيب العام")}</span>`
          : d.gained > 0 ? `<span class="pts">+${fmt(d.gained)}</span><span>${T("New best score: ", "أفضل درجة جديدة: ")}${d.best}%</span>`
            : `${ic("check")}<span>${T("Replay recorded. Your best score stands.", "سُجّلت الإعادة. أفضل درجة لك كما هي.")}</span>`;
        toast(msg, "em"); chip.bump();
      }
    }
    if (type === "notcounted") toast(`${ic("info")}<span>${T("This case isn't counted yet: the leaderboard counts cases in order. Replay the earlier cases under your nickname.", "هذه القضية غير محتسبة بعد: الترتيب يحتسب القضايا بالترتيب. أعد لعب القضايا السابقة باسمك.")}</span>`);
    if (type === "badges") toast(`${ic("star")}<span>${T("New badge on your file: ", "شارة جديدة في ملفك: ")}<b>${d.map(badgeName).join(" · ")}</b></span>`, "em");
    if (type === "lost") { B.stale = true; }
    if (["profile", "queue", "status", "lost"].includes(type)) { chip.draw(); if (view && view !== "entry" && !O.dlgs.firstElementChild) { const y = O.ov.scrollTop; draw(false); O.ov.scrollTop = y; } }
  });

  /* ---------------- start-up ---------------- */
  function whenIntroDone(fn) {
    const busy = () => html.classList.contains("dd-intro-on") || doc.getElementById("dd-intro");
    if (!busy()) return setTimeout(fn, 500);
    const iv = setInterval(() => { if (!busy()) { clearInterval(iv); setTimeout(fn, 600); } }, 200);
  }
  window.DDPUI = {
    open, close, toast,
    page(name) {                                       // standalone page mode (leaderboard.html)
      pageMode = true; ensure();
      const params = new URLSearchParams(location.search);
      open(name);
      const who = params.get("player"); if (who) openPlayer(who.slice(0, 40));
    }
  };
  if (inGame) {
    mountGameShell();
    P.ready.then(() => {
      chip.draw();
      if (P.configured && P.state.mode == null) whenIntroDone(() => { if (!view) open("entry", P._lostNotice ? { notice: P._lostNotice } : null); });
    });
    P.on(t => { if (t === "lost") P._lostNotice = T("Your previous detective file could not be found on this browser. Choose a nickname to open a new one.", "تعذّر العثور على ملفك السابق في هذا المتصفح. اختر اسمًا مستعارًا لفتح ملف جديد."); });
  }
})();
