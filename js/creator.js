/* ==========================================================================
   DATA DETECTIVE — Creator identity: "The Creator's Secret File / ملف صاحبة التحقيق"
   - Pure addition. Never touches game state, game functions or game text.
   - Everything renders inside Shadow DOM, so the game's Arabic translator and
     global styles cannot alter it, and it never appears in the game's own text.
   - Bilingual (EN/AR) by itself; re-renders when the game language changes.
   ========================================================================== */
(() => {
  "use strict";
  const doc = document, html = doc.documentElement;
  const FX = window.DDFX || { play() { }, burstAt() { }, confettiAt() { }, reduced: () => true, motion: () => false, ease: "power3.out" };
  const G = typeof gsap !== "undefined" ? gsap : null;
  const motion = () => !!G && FX.motion();
  const ar = () => html.lang === "ar";

  /* ---------- identity (only details the creator confirmed; no phone number is published) ---------- */
  const ID = {
    name: "Shatha Faisal Alhujaili",
    NAME: "SHATHA FAISAL ALHUJAILI",
    email: "shathaafaisal4@gmail.com",
    linkedin: "https://linkedin.com/in/shatha-faisal-b16a153a4",
    year: 2026,
  };

  /* ---------- copy: five sections, first person ---------- */
  const TX = {
    en: {
      file: "THE CREATOR'S SECRET FILE", fileAlt: "ملف صاحبة التحقيق",
      open: "Open the Creator's File", link: "Creator's File", close: "Close file",
      cover: "Case file Nº 00 · Restricted", coverSub: "The Creator Behind Data Detective",
      coverHint: "Opening file…", stamp: "THE CREATOR", subject: "Subject",
      role: "Creator & Developer of Data Detective",
      by: "Created & Developed by",
      sig: `An interactive analytical learning experience created and developed by ${ID.name}.`,
      tabs: ["Who am I?", "The idea", "Me & data", "My message", "Contact"],
      whoH: "Who am I?",
      who: `Hi, I'm <bdi>${ID.name}</bdi>, the creator of Data Detective. I studied Management Information Systems at Taibah University, and my interests sit where data meets design: data analysis, dashboards, and interfaces that make information easy to use. I enjoy exploring ideas and turning them into interactive experiences, and this game is one of them. Thanks for opening my file.`,
      ideaH: "The idea behind the game", ideaQ: "Every number hides a story.",
      idea: [["One question in every case", "In Data Detective, that idea becomes a series of cases. Each one hands you an operational report, a KPI or a chart, and asks one question: what do the numbers really support?"],
        ["A game, not a lesson", "I wanted you to practise the methods of a careful analyst by playing, not by reading: check the data, question the obvious, connect the evidence, then decide."]],
      mindH: "My relationship with data",
      mindSub: "For me, working with data means exploring ideas, connecting information and discovering patterns, then turning what I find into an interactive experience. Those four steps are also the heart of this game.",
      nodes: [["Explore ideas", "Start with a question, not an answer."], ["Connect information", "One clue is rarely the whole story."], ["Discover patterns", "What repeats deserves a closer look."], ["Build experiences", "Turn findings into something people can use."]],
      core: ["Data Detective", "Learn by investigating."],
      msgH: "My message through the game",
      msgQ: "I hope you leave every case a little more curious, and a little harder to fool with numbers.",
      msg: "A number can be correct and still mislead. An unusual value isn't always a mistake. And a good decision always comes with its evidence. If you finish the game asking yourself what the data really supports, it has done its job.",
      contactH: "Contact", contactSub: "Questions, ideas or feedback about the game? I'd be happy to hear from you.",
      emailL: "Email", inL: "LinkedIn",
      mail: "Send an email", copyMail: "Copy email", openIn: "Open LinkedIn", copyIn: "Copy link",
      copied: "Copied to clipboard", copyFail: "Copy not available — select the text instead",
      creditsH: "Credits", builtH: "Built with", built: "GSAP · Lottie · tsParticles · Apache ECharts", fontsH: "Typefaces", fonts: "Inter · Cairo · Bebas Neue · Special Elite", fontsLic: "SIL Open Font License",
      finK: "Credits · The Creator Behind Data Detective",
      sidebarBy: "Created & developed by",
    },
    ar: {
      file: "ملف صاحبة التحقيق", fileAlt: "THE CREATOR'S SECRET FILE",
      open: "افتح ملف صاحبة التحقيق", link: "ملف صاحبة التحقيق", close: "إغلاق الملف",
      cover: "ملف القضية رقم 00 · مقيّد", coverSub: "صاحبة فكرة Data Detective",
      coverHint: "جارٍ فتح الملف…", stamp: "صاحبة الفكرة", subject: "صاحبة الملف",
      role: "مبتكِرة ومطوِّرة Data Detective",
      by: "من ابتكار وتطوير",
      sig: `تجربة تعليمية تحليلية تفاعلية من ابتكار وتطوير <bdi>${ID.name}</bdi>.`,
      tabs: ["من أنا؟", "فكرة اللعبة", "علاقتي بالبيانات", "رسالتي", "التواصل"],
      whoH: "من أنا؟",
      who: "مرحبًا، أنا شذى فيصل الحجيلي، صاحبة فكرة Data Detective. درستُ نظم المعلومات الإدارية في جامعة طيبة، وتقع اهتماماتي حيث تلتقي البيانات بالتصميم: تحليل البيانات، ولوحات المعلومات، والواجهات التي تجعل المعلومة سهلة الاستخدام. أستمتع باستكشاف الأفكار وتحويلها إلى تجارب تفاعلية، وهذه اللعبة واحدة منها. شكرًا لأنك فتحت ملفي.",
      ideaH: "الفكرة وراء اللعبة", ideaQ: "خلف كل رقم قصة.",
      idea: [["سؤال واحد في كل قضية", "في Data Detective تتحوّل هذه الفكرة إلى سلسلة من القضايا. كل قضية تضع أمامك تقريرًا تشغيليًا أو مؤشر أداء أو رسمًا بيانيًا، وتسألك سؤالًا واحدًا: ما الذي تدعمه الأرقام فعلًا؟"],
        ["لعبة لا درس", "أردتُ أن تتدرّب على منهجية المحلّل الدقيق وأنت تلعب، لا وأنت تقرأ: افحص البيانات، وشكّك في الواضح، واربط الأدلة، ثم قرّر."]],
      mindH: "علاقتي بالبيانات",
      mindSub: "بالنسبة لي، العمل مع البيانات يعني أن أستكشف الأفكار، وأربط المعلومات، وأكتشف الأنماط، ثم أحوّل ما أصل إليه إلى تجربة تفاعلية. وهذه الخطوات الأربع هي أيضًا قلب هذه اللعبة.",
      nodes: [["استكشاف الأفكار", "ابدأ بسؤال، لا بإجابة."], ["ربط المعلومات", "دليل واحد نادرًا ما يروي القصة كلها."], ["اكتشاف الأنماط", "ما يتكرر يستحق نظرة أقرب."], ["بناء التجارب", "حوّل النتائج إلى شيء يمكن استخدامه."]],
      core: ["Data Detective", "تعلّم عبر التحقيق."],
      msgH: "رسالتي عبر اللعبة",
      msgQ: "أتمنى أن تخرج من كل قضية أكثر فضولًا، وأقلّ انخداعًا بالأرقام.",
      msg: "فالرقم قد يكون صحيحًا ومضلِّلًا في الوقت نفسه، والقيمة غير المعتادة ليست خطأً دائمًا، والقرار الجيد يأتي دائمًا مع دليله. وإن أنهيتَ اللعبة وأنت تسأل نفسك: ما الذي تدعمه البيانات فعلًا؟ فقد أدّت رسالتها.",
      contactH: "التواصل", contactSub: "لديك سؤال أو فكرة أو ملاحظة عن اللعبة؟ يسعدني أن أسمع منك.",
      emailL: "البريد الإلكتروني", inL: "LinkedIn",
      mail: "أرسل بريدًا", copyMail: "نسخ البريد", openIn: "افتح LinkedIn", copyIn: "نسخ الرابط",
      copied: "تم النسخ إلى الحافظة", copyFail: "النسخ غير متاح — حدّد النص يدويًا",
      creditsH: "الاعتمادات", builtH: "بُنيت باستخدام", built: "GSAP · Lottie · tsParticles · Apache ECharts", fontsH: "الخطوط", fonts: "Inter · Cairo · Bebas Neue · Special Elite", fontsLic: "رخصة SIL المفتوحة للخطوط",
      finK: "الاعتمادات · صاحبة فكرة Data Detective",
      sidebarBy: "من ابتكار وتطوير",
    },
  };
  function MAP(a) { return a; }
  const t = () => TX[ar() ? "ar" : "en"];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- gold seal (embossed look from flat palette strokes, no gradients) ---------- */
  let sid = 0;
  function seal(cls = "") {
    const id = "sp" + (++sid), pts = [];
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, r = i % 2 ? 54 : 58; pts.push((60 + r * Math.cos(a)).toFixed(2) + "," + (60 + r * Math.sin(a)).toFixed(2)); }
    return `<svg class="seal ${cls}" viewBox="0 0 120 120" aria-hidden="true">
      <polygon points="${pts.join(" ")}" fill="#F2B84B" stroke="#25213B" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="60" cy="60" r="46" fill="none" stroke="#FFF9EF" stroke-width="2" opacity=".85"/>
      <circle cx="60" cy="60" r="44" fill="none" stroke="#25213B" stroke-width="1.6"/>
      <circle cx="60" cy="60" r="27" fill="#FFF9EF" stroke="#25213B" stroke-width="2"/>
      <defs><path id="${id}" d="M60,60 m-35,0 a35,35 0 1,1 70,0 a35,35 0 1,1 -70,0"/></defs>
      <text font-family="Special Elite, monospace" font-size="8" fill="#25213B"><textPath href="#${id}" textLength="214" lengthAdjust="spacingAndGlyphs">DATA DETECTIVE ★ CREATOR ★ DEVELOPER ★</textPath></text>
      <text x="60" y="68" text-anchor="middle" font-family="Bebas Neue, Inter, sans-serif" font-size="25" letter-spacing="1" fill="#6C3FC5">SFA</text>
    </svg>`;
  }
  const ICON = {
    mail: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5.5" width="18" height="13" rx="2.5" fill="#FFF9EF" stroke="#25213B" stroke-width="2"/><path d="M4 7l8 6 8-6" fill="none" stroke="#6C3FC5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    file: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h5l2 2h8A1.5 1.5 0 0 1 21 8.5v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z" fill="#F2B84B" stroke="#25213B" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13.5" r="2.6" fill="#6C3FC5" stroke="#25213B" stroke-width="1.6"/></svg>',
    li: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" fill="#5964E0" stroke="#25213B" stroke-width="2"/><rect x="7" y="10.5" width="2.4" height="6.5" fill="#FFF9EF"/><circle cx="8.2" cy="7.6" r="1.4" fill="#FFF9EF"/><path d="M11.6 17v-6.5h2.3v1a2.6 2.6 0 0 1 4.5 1.8V17h-2.4v-3.3a1.2 1.2 0 0 0-2.4 0V17z" fill="#FFF9EF"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#16A085" stroke="#25213B" stroke-width="2"/><path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };
  // hand-drawn gold underline under the name (stroke drawn on reveal)
  const SWASH = '<svg class="swash" viewBox="0 0 300 22" preserveAspectRatio="none" aria-hidden="true"><path d="M4 15 C 60 4, 120 20, 170 10 S 260 6, 296 12" fill="none" stroke="#F2B84B" stroke-width="5" stroke-linecap="round"/></svg>';

  /* ---------- styles shared by every shadow root ---------- */
  const CSS = `
  :host { all: initial; display: block; font-family: Inter, Cairo, system-ui, sans-serif; color: #25213B; -webkit-font-smoothing: antialiased; }
  :host([lang=ar]) { font-family: Cairo, Inter, system-ui, sans-serif; }
  *, *::before, *::after { box-sizing: border-box; }
  button, a.btn { font: inherit; cursor: pointer; }
  bdi { unicode-bidi: isolate; }
  .lat { font-family: Inter, sans-serif; }
  .seal { display: block; width: 100%; height: auto; filter: drop-shadow(0 3px 0 rgba(37,33,59,.9)); }
  :focus-visible { outline: 3px solid #25213B; outline-offset: 2px; }

  /* ---- sidebar entry ---- */
  .lk { display: flex; align-items: center; gap: 10px; width: 100%; padding: 8px 12px; border: 2px solid transparent; border-radius: 12px;
        background: transparent; color: #25213B; font-weight: 700; font-size: 14px; text-align: start; transition: background .2s, border-color .2s; }
  .lk svg { width: 20px; height: 20px; flex: none; }
  .lk:hover { background: color-mix(in srgb, #F2B84B 18%, #fff); border-color: #F2B84B; }
  .sg { margin-top: 14px; display: flex; gap: 12px; align-items: center; width: 100%; text-align: start; padding: 12px; border-radius: 14px;
        background: #FFF9EF; border: 2px solid #25213B; box-shadow: 0 3px 0 #6C3FC5; color: #25213B; transition: transform .2s, box-shadow .2s; }
  .sg:hover { transform: translateY(-2px); box-shadow: 0 5px 0 #6C3FC5; }
  .sg .s { width: 44px; flex: none; }
  .sg small { display: block; font: 10.5px "Special Elite", monospace; letter-spacing: 1.2px; text-transform: uppercase; color: #6C3FC5; }
  :host([lang=ar]) .sg small { font: 700 11px Cairo, sans-serif; letter-spacing: 0; }
  .sg b { display: block; font: 400 17px/1.05 "Bebas Neue", Inter, sans-serif; letter-spacing: 1.2px; margin-top: 3px; }
  .compact .sg { display: none; }

  /* ---- footer credit line ---- */
  .ft { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 12.5px; color: color-mix(in srgb, #25213B 66%, #fff); }
  .ft .d { width: 18px; height: 18px; flex: none; }
  .ft button { border: 0; background: none; padding: 0; color: #6C3FC5; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }

  /* ---- final creator reveal ---- */
  .fin { position: relative; margin: 22px 0 6px; padding: 30px 30px 26px; border-radius: 20px; background: #FFF9EF; border: 2px solid #25213B;
         box-shadow: 0 4px 0 #25213B, 0 24px 40px -30px rgba(37,33,59,.6); display: grid; grid-template-columns: 124px 1fr; gap: 26px; align-items: center; overflow: hidden; }
  .fin::before { content: ""; position: absolute; inset: 10px; border: 1.5px dashed color-mix(in srgb, #6C3FC5 45%, transparent); border-radius: 13px; pointer-events: none; }
  .fin .k { font: 12px "Special Elite", monospace; letter-spacing: 2px; text-transform: uppercase; color: #6C3FC5; }
  :host([lang=ar]) .fin .k { font: 700 13px Cairo, sans-serif; letter-spacing: 0; }
  .fin .by { margin-top: 10px; font-size: 13px; font-weight: 700; color: color-mix(in srgb, #25213B 66%, #fff); letter-spacing: .4px; }
  .fin .nm { position: relative; display: inline-block; font: 400 clamp(34px, 5vw, 52px)/.95 "Bebas Neue", Inter, sans-serif; letter-spacing: 2px; margin: 4px 0 2px; direction: ltr; }
  .fin .nm .swash { position: absolute; left: -2%; width: 104%; height: 16px; bottom: -12px; }
  .fin .ti { margin-top: 14px; font-size: 13.5px; font-weight: 600; }
  .fin .sgl { margin: 10px 0 16px; font-size: 14.5px; line-height: 1.6; max-width: 640px; }
  .fin .sp { color: color-mix(in srgb, #25213B 30%, #fff); margin: 0 6px; }

  /* ---- buttons ---- */
  .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 11px 18px; border-radius: 12px; border: 2px solid #25213B;
         font-weight: 800; font-size: 14px; letter-spacing: .3px; text-decoration: none; color: #25213B; background: #fff; box-shadow: 0 3px 0 #25213B;
         transition: transform .16s cubic-bezier(.2,.8,.2,1), box-shadow .16s, background .18s; white-space: nowrap; }
  .btn:hover { transform: translateY(-1px); box-shadow: 0 4px 0 #25213B; }
  .btn:active { transform: translateY(2px); box-shadow: 0 0 0 #25213B; }
  .btn.p { background: #6C3FC5; color: #fff; }
  .btn.p:hover { background: color-mix(in srgb, #6C3FC5 86%, #25213B); }
  .btn.g { background: #F2B84B; }
  .btn svg { width: 17px; height: 17px; }

  /* ==================== DOSSIER ==================== */
  .ov { position: fixed; inset: 0; z-index: 90; display: grid; place-items: center; padding: 44px 18px 18px; }
  .bk { position: absolute; inset: 0; background: rgba(37,33,59,.62); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); }
  .stage { position: relative; width: min(980px, 100%); height: min(860px, calc(100dvh - 62px)); perspective: 2200px; }
  .tab { position: absolute; top: -26px; inset-inline-start: 34px; height: 30px; padding: 6px 18px 0; border: 2px solid #25213B; border-bottom: 0; border-radius: 12px 12px 0 0;
         background: #F2B84B; font: 12px "Special Elite", monospace; letter-spacing: 1.6px; text-transform: uppercase; z-index: 0; }
  :host([lang=ar]) .tab { font: 700 13px Cairo, sans-serif; letter-spacing: 0; padding-top: 3px; }
  .doc { position: absolute; inset: 0; z-index: 1; background: #FFF9EF; border: 2px solid #25213B; border-radius: 6px 18px 18px 18px; box-shadow: 0 6px 0 #25213B, 0 50px 80px -40px rgba(0,0,0,.6);
         display: flex; flex-direction: column; overflow: hidden; }
  :host([lang=ar]) .doc { border-radius: 18px 6px 18px 18px; }
  /* paper texture: fine ruled lines as an SVG pattern (no gradients) */
  .doc::before { content: ""; position: absolute; inset: 0; pointer-events: none; opacity: .55;
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='30'%3E%3Crect y='29' width='8' height='1' fill='%2325213B' fill-opacity='.05'/%3E%3C/svg%3E"); }
  .bar { position: relative; display: flex; align-items: center; gap: 12px; padding: 14px 18px 0 22px; z-index: 2; }
  .bar .ref { font: 12px "Special Elite", monospace; letter-spacing: 1.4px; color: color-mix(in srgb, #25213B 60%, #fff); }
  .x { margin-inline-start: auto; width: 40px; height: 40px; border-radius: 50%; border: 2px solid #25213B; background: #fff; box-shadow: 0 3px 0 #25213B; display: grid; place-items: center; font-size: 18px; font-weight: 800; color: #25213B; }
  .x:hover { background: color-mix(in srgb, #E85D75 16%, #fff); }
  .nav { position: relative; z-index: 2; display: flex; gap: 6px; padding: 12px 22px 12px; overflow-x: auto; border-bottom: 2px solid #25213B; scrollbar-width: none; }
  .nav button { flex: none; border: 2px solid color-mix(in srgb, #25213B 20%, #fff); background: #fff; color: #25213B; border-radius: 99px; padding: 6px 14px; font-weight: 700; font-size: 13px; transition: background .2s, border-color .2s; }
  .nav button[aria-current=true] { background: #25213B; color: #FFF9EF; border-color: #25213B; }
  /* small screens: all five tabs visible as a balanced 3 + 2 grid (no sideways scrolling, no clipped labels) */
  @media (max-width: 600px) {
    .nav { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px; padding: 10px 14px; overflow: visible; }
    .nav button { grid-column: span 2; min-width: 0; padding: 7px 4px; font-size: 12.5px; line-height: 1.2; white-space: normal; text-align: center; }
    .nav button:nth-child(n+4) { grid-column: span 3; }
  }
  .body { position: relative; z-index: 1; flex: 1; overflow: auto; padding: 26px 34px 40px; scroll-behavior: smooth; overscroll-behavior: contain; }
  section { padding: 8px 0 30px; }
  section + section { border-top: 2px dashed color-mix(in srgb, #25213B 16%, #fff); padding-top: 30px; }
  .h { display: flex; align-items: baseline; gap: 12px; margin: 0 0 16px; }
  .h b { font: 12px "Special Elite", monospace; color: #6C3FC5; letter-spacing: 1px; }
  .h h3 { margin: 0; font-size: 13px; font-weight: 800; letter-spacing: 1.6px; text-transform: uppercase; }
  :host([lang=ar]) .h h3 { letter-spacing: 0; font-size: 15px; }

  /* identity header */
  .idg { display: grid; grid-template-columns: 150px 1fr auto; gap: 28px; align-items: center; }
  .kick { font: 13px "Special Elite", monospace; letter-spacing: 3px; color: #6C3FC5; text-transform: uppercase; }
  .kick span { color: color-mix(in srgb, #25213B 50%, #fff); letter-spacing: 0; text-transform: none; font-family: Cairo, sans-serif; font-weight: 700; margin-inline-start: 10px; }
  :host([lang=ar]) .kick { font: 800 16px Cairo, sans-serif; letter-spacing: 0; }
  :host([lang=ar]) .kick span { font: 12px "Special Elite", monospace; letter-spacing: 2px; }
  .sub { margin-top: 14px; font-size: 12px; font-weight: 800; letter-spacing: 1.4px; text-transform: uppercase; color: color-mix(in srgb, #25213B 55%, #fff); }
  :host([lang=ar]) .sub { letter-spacing: 0; }
  .name { position: relative; display: inline-block; margin: 2px 0 12px; font: 400 clamp(38px, 6vw, 68px)/.9 "Bebas Neue", Inter, sans-serif; letter-spacing: 2px; direction: ltr; }
  .name .swash { position: absolute; left: -1%; width: 102%; height: 18px; bottom: -14px; }
  .tl { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0 10px; }
  .role { display: inline-flex; align-items: center; gap: 8px; padding: 6px 14px; border-radius: 10px; background: #6C3FC5; color: #fff; font-weight: 800; font-size: 13.5px; border: 2px solid #25213B; box-shadow: 0 3px 0 #25213B; }
  .stamp { align-self: start; margin-top: 6px; transform: rotate(-9deg); padding: 6px 12px; border: 3px solid #E85D75; color: #E85D75; border-radius: 8px;
           font: 400 22px/1 "Bebas Neue", Inter, sans-serif; letter-spacing: 3px; }
  :host([lang=ar]) .stamp { font: 800 16px/1.3 Cairo, sans-serif; letter-spacing: 0; transform: rotate(9deg); }
  .notes { display: grid; grid-template-columns: 1.15fr 1fr 1fr; gap: 14px; margin-top: 26px; }
  .note { position: relative; background: #fff; border: 2px solid #25213B; border-radius: 12px; padding: 18px 18px 16px; box-shadow: 0 3px 0 #25213B; font-size: 14.5px; line-height: 1.65; }
  .note::before { content: ""; position: absolute; top: -8px; inset-inline-start: 20px; width: 14px; height: 14px; border-radius: 50%; background: #E85D75; border: 2px solid #25213B; }
  .note:nth-child(2)::before { background: #F2B84B; } .note:nth-child(3)::before { background: #16A085; }
  .note h4 { margin: 0 0 6px; font-size: 12px; letter-spacing: 1.3px; text-transform: uppercase; color: #6C3FC5; }
  :host([lang=ar]) .note h4 { letter-spacing: 0; font-size: 14px; }
  .note p { margin: 0; }
  .note.lead { background: #25213B; color: #FFF9EF; box-shadow: 0 3px 0 #6C3FC5; }
  .note.lead h4 { color: #F2B84B; }

  /* mind map */
  .mind { position: relative; display: grid; grid-template-columns: 1fr 1.1fr 1fr; grid-template-rows: auto auto; gap: 22px 30px; align-items: center; padding: 10px 0; }
  .mind svg.ln { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
  .nd { position: relative; z-index: 1; background: #fff; border: 2px solid #25213B; border-radius: 14px; padding: 14px 16px; box-shadow: 0 3px 0 var(--c); }
  .nd b { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 800; }
  .nd b i { width: 12px; height: 12px; border-radius: 3px; background: var(--c); border: 2px solid #25213B; flex: none; }
  .nd p { margin: 6px 0 0; font-size: 13.5px; line-height: 1.5; color: color-mix(in srgb, #25213B 78%, #fff); }
  .n1 { grid-column: 1; grid-row: 1; --c: #5964E0; } .n2 { grid-column: 3; grid-row: 1; --c: #16A085; }
  .n3 { grid-column: 1; grid-row: 2; --c: #F2B84B; } .n4 { grid-column: 3; grid-row: 2; --c: #E85D75; }
  .core { grid-column: 2; grid-row: 1 / span 2; position: relative; z-index: 1; text-align: center; background: #25213B; color: #FFF9EF; border-radius: 50%; aspect-ratio: 1; display: grid; place-content: center; padding: 22px; border: 3px solid #25213B; box-shadow: 0 0 0 6px #FFF9EF, 0 0 0 8px #6C3FC5; max-width: 260px; justify-self: center; width: 100%; }
  .core .sl { width: 70px; margin: 0 auto 8px; }
  .core b { display: block; font: 400 26px/1 "Bebas Neue", Inter, sans-serif; letter-spacing: 1.5px; color: #F2B84B; }
  :host([lang=ar]) .core b { font: 800 19px/1.3 Cairo, sans-serif; letter-spacing: 0; }
  .core p { margin: 6px 0 0; font-size: 12.5px; line-height: 1.45; }
  .mind-sub { margin: -6px 0 18px; font-size: 14px; color: color-mix(in srgb, #25213B 66%, #fff); }

  /* contact */
  .cc { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .card { position: relative; background: #fff; border: 2px solid #25213B; border-radius: 16px; padding: 20px; box-shadow: 0 4px 0 #25213B; overflow: hidden; }
  .card::after { content: ""; position: absolute; inset-inline-end: -26px; top: -26px; width: 86px; height: 86px; border-radius: 50%; border: 2px dashed color-mix(in srgb, #F2B84B 80%, transparent); }
  .card .lb { display: flex; align-items: center; gap: 10px; font-size: 12px; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; color: #6C3FC5; }
  :host([lang=ar]) .card .lb { letter-spacing: 0; font-size: 14px; }
  .card .lb svg { width: 30px; height: 30px; }
  .card .v { display: block; margin: 12px 0 16px; font: 700 clamp(16px, 2.2vw, 20px)/1.3 Inter, sans-serif; direction: ltr; text-align: start; word-break: break-all; user-select: all; }
  :host([lang=ar]) .card .v { text-align: right; }
  .card .acts { display: flex; flex-wrap: wrap; gap: 8px; }

  /* credits */
  .sigq { position: relative; margin: 0 0 22px; padding: 22px 26px; border-radius: 16px; background: #fff; border: 2px solid #25213B; box-shadow: 0 3px 0 #F2B84B; font-size: clamp(16px, 2vw, 19px); line-height: 1.6; font-weight: 600; }
  .sigq::before { content: "“"; position: absolute; top: -18px; inset-inline-start: 18px; font: 400 64px/1 "Bebas Neue", serif; color: #6C3FC5; }
  .cr { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
  .cr div { padding: 14px 16px; border: 1.5px solid color-mix(in srgb, #25213B 22%, #fff); border-radius: 12px; background: #fff; font-size: 13.5px; line-height: 1.55; }
  .cr small { display: block; font-size: 11px; font-weight: 800; letter-spacing: 1.3px; text-transform: uppercase; color: #6C3FC5; margin-bottom: 4px; }
  :host([lang=ar]) .cr small { letter-spacing: 0; font-size: 12.5px; }
  .copy { margin-top: 26px; display: flex; align-items: center; gap: 14px; }
  .copy .s { width: 60px; }
  .copy b { font: 400 22px/1 "Bebas Neue", Inter, sans-serif; letter-spacing: 1.5px; direction: ltr; }
  .copy small { display: block; font-size: 12.5px; color: color-mix(in srgb, #25213B 66%, #fff); }
  .notes.one { grid-template-columns: 1fr; }
  .notes.one .note { font-size: clamp(15px, 1.7vw, 17px); line-height: 1.75; padding: 22px 24px 20px; }
  .notes.one .note h4 b { color: #FFF9EF; opacity: .7; margin-inline-end: 6px; font-weight: 400; }
  .notes.two { grid-template-columns: 1fr 1fr; margin-top: 0; }
  .msg .mt { margin: 0; padding: 0 6px; font-size: 15px; line-height: 1.75; max-width: 760px; }
  .card .v.url { font-size: clamp(13px, 1.45vw, 16.5px); overflow-wrap: anywhere; }
  .crs { margin-top: 30px; padding-top: 22px; border-top: 2px dashed color-mix(in srgb, #25213B 28%, #fff); }
  .crs h4 { margin: 0 0 12px; font-size: 12px; letter-spacing: 1.3px; text-transform: uppercase; color: #6C3FC5; }
  .crs .cr div { font-size: 12.5px; }
  .crs .copy { margin-top: 18px; }
  .crs .copy .s { width: 46px; }
  .crs .copy b { font-size: 18px; }

  /* cover (file-opening) */
  .cover { position: absolute; inset: 0; z-index: 5; border-radius: 6px 18px 18px 18px; background: #F2B84B; border: 2px solid #25213B; display: grid; place-content: center; justify-items: center; text-align: center; gap: 10px;
           transform-origin: left center; backface-visibility: hidden; padding: 30px; }
  :host([lang=ar]) .cover { transform-origin: right center; border-radius: 18px 6px 18px 18px; }
  .cover::before { content: ""; position: absolute; inset: 16px; border: 2px dashed rgba(37,33,59,.45); border-radius: 12px; }
  .cover .cs { width: 150px; }
  .cover .ck { font: 13px "Special Elite", monospace; letter-spacing: 3px; text-transform: uppercase; }
  :host([lang=ar]) .cover .ck { font: 800 15px Cairo, sans-serif; letter-spacing: 0; }
  .cover h2 { margin: 0; font: 400 clamp(40px, 7vw, 76px)/.9 "Bebas Neue", Inter, sans-serif; letter-spacing: 2px; }
  :host([lang=ar]) .cover h2 { font: 800 clamp(30px, 5vw, 52px)/1.2 Cairo, sans-serif; letter-spacing: 0; }
  .cover p { margin: 0; font-weight: 700; }
  .cover .hint { font: 12px "Special Elite", monospace; letter-spacing: 1.5px; opacity: .7; margin-top: 8px; }

  /* toast */
  .ok { position: absolute; z-index: 6; left: 50%; bottom: 22px; transform: translateX(-50%); display: flex; align-items: center; gap: 8px; padding: 10px 16px; border-radius: 12px;
        background: #fff; border: 2px solid #25213B; box-shadow: 0 3px 0 #16A085; font-weight: 800; font-size: 14px; opacity: 0; pointer-events: none; white-space: nowrap; }
  .ok svg { width: 22px; height: 22px; }
  .ok.bad { box-shadow: 0 3px 0 #F28C28; }

  @media (max-width: 820px) {
    .idg { grid-template-columns: 96px 1fr; gap: 18px; }
    .stamp { grid-column: 2; justify-self: start; margin-top: -6px; }
    .notes, .notes.two, .cc, .cr { grid-template-columns: 1fr; }
    .mind { grid-template-columns: 1fr; }
    .mind svg.ln { display: none; }
    .n1, .n2, .n3, .n4, .core { grid-column: 1; grid-row: auto; }
    .core { order: 5; max-width: 230px; }
    .body { padding: 20px 18px 34px; }
    .fin { grid-template-columns: 1fr; padding: 24px 20px; gap: 14px; }
    .fin .s { width: 90px; }
  }
  @media (max-width: 520px) {
    .ov { padding: 34px 8px 8px; }
    .stage { height: calc(100dvh - 42px); }
    .tab { inset-inline-start: 18px; }
    .btn { flex: 1 1 auto; }
  }
  @media (prefers-reduced-motion: reduce) { * { transition: none !important; scroll-behavior: auto !important; } }
  `;
  let SHEET = null;
  function shadow(host) {
    const r = host.attachShadow({ mode: "open" });
    try {
      if (!SHEET) { SHEET = new CSSStyleSheet(); SHEET.replaceSync(CSS); }
      r.adoptedStyleSheets = [SHEET];
    } catch (e) { const s = doc.createElement("style"); s.textContent = CSS; r.appendChild(s); }
    return r;
  }
  const hosts = new Set();
  function mount(host, render) {
    host.classList.add("dd-crh");
    const r = shadow(host);
    const box = doc.createElement("div"); r.appendChild(box);
    const draw = () => { host.setAttribute("lang", ar() ? "ar" : "en"); host.dir = ar() ? "rtl" : "ltr"; box.innerHTML = render(); };
    hosts.add(draw); draw();
    return { host, root: r, box, draw };
  }

  /* ==========================================================================
     1 · SIDEBAR — entry in Headquarters + creator seal card (main menu)
     ========================================================================== */
  const aside = doc.querySelector("aside");
  if (aside) {
    const links = aside.querySelectorAll(":scope > a");
    const lh = doc.createElement("div"); lh.className = "dd-crl";
    (links[links.length - 1] || aside.lastChild).after(lh);
    const L = mount(lh, () => `<button class="lk" type="button">${ICON.file}<span>${esc(t().link)}</span></button>`);
    L.root.addEventListener("click", e => e.target.closest("button") && open("id", e.target.closest("button")));
    const sh = doc.createElement("div"); sh.className = "dd-crs";
    aside.appendChild(sh);
    const SG = mount(sh, () => `<button class="sg" type="button" aria-label="${esc(t().open)}"><span class="s">${seal()}</span><span><small>${esc(t().sidebarBy)}</small><b>${ID.NAME}</b></span></button>`);
    SG.root.addEventListener("click", e => e.target.closest("button") && open("id", e.target.closest("button")));
  }

  /* 2 · FOOTER — the signature line + credits */
  const footer = doc.querySelector(".wk > footer");
  if (footer) {
    const fh = doc.createElement("div"); fh.className = "dd-crft";
    footer.appendChild(fh);
    const F = mount(fh, () => `<div class="ft"><span class="d">${seal()}</span><span>${t().sig}</span><button type="button">${esc(t().creditsH)}</button></div>`);
    F.root.addEventListener("click", e => e.target.closest("button") && open("cr", e.target.closest("button")));
  }

  /* ==========================================================================
     3 · THE CREATOR'S SECRET FILE (dossier)
     ========================================================================== */
  let D = null, lastFocus = null, isOpen = false;
  function dossierHTML() {
    const x = t();
    const tabsIds = ["id", "idea", "mind", "msg", "ct"];
    return `<div class="ov" role="dialog" aria-modal="true" aria-labelledby="dn">
      <div class="bk" data-close></div>
      <div class="stage">
        <div class="tab">${esc(x.file)}</div>
        <div class="doc">
          <div class="bar"><span class="ref">DD-00 · ${esc(x.cover)}</span><button class="x" type="button" data-close aria-label="${esc(x.close)}">✕</button></div>
          <div class="nav" role="tablist">${x.tabs.map((n, i) => `<button type="button" data-go="${tabsIds[i]}" aria-current="${i ? "false" : "true"}">${esc(n)}</button>`).join("")}</div>
          <div class="body">
            <section id="s-id">
              <div class="idg">
                <div class="s0">${seal("big")}</div>
                <div>
                  <div class="kick">${esc(x.file)}<span>${esc(x.fileAlt)}</span></div>
                  <div class="sub">${esc(x.subject)}</div>
                  <h2 class="name" id="dn">${ID.NAME}${SWASH}</h2>
                  <span class="role">★ ${esc(x.role)}</span>
                </div>
                <div class="stamp">${esc(x.stamp)}</div>
              </div>
              <div class="notes one">
                <div class="note lead"><h4><b class="lat">01</b> ${esc(x.whoH)}</h4><p>${x.who}</p></div>
              </div>
            </section>
            <section id="s-idea">
              <div class="h"><b>02</b><h3>${esc(x.ideaH)}</h3></div>
              <p class="sigq">${esc(x.ideaQ)}</p>
              <div class="notes two">${x.idea.map(n => `<div class="note"><h4>${esc(n[0])}</h4><p>${esc(n[1])}</p></div>`).join("")}</div>
            </section>
            <section id="s-mind">
              <div class="h"><b>03</b><h3>${esc(x.mindH)}</h3></div>
              <p class="mind-sub">${esc(x.mindSub)}</p>
              <div class="mind">
                <svg class="ln" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  ${[[18, 25], [82, 25], [18, 75], [82, 75]].map(([a, b], i) => `<path d="M${a} ${b} L50 50" stroke="${["#5964E0", "#16A085", "#F2B84B", "#E85D75"][i]}" stroke-width="3" stroke-dasharray="1 0" vector-effect="non-scaling-stroke" fill="none" stroke-linecap="round"/>`).join("")}
                </svg>
                ${x.nodes.map((n, i) => `<div class="nd n${i + 1}"><b><i></i>${esc(n[0])}</b><p>${esc(n[1])}</p></div>`).join("")}
                <div class="core"><div class="sl">${seal()}</div><b>${esc(x.core[0])}</b><p>${esc(x.core[1])}</p></div>
              </div>
            </section>
            <section id="s-msg">
              <div class="h"><b>04</b><h3>${esc(x.msgH)}</h3></div>
              <div class="msg"><p class="sigq">${esc(x.msgQ)}</p><p class="mt">${esc(x.msg)}</p></div>
            </section>
            <section id="s-ct">
              <div class="h"><b>05</b><h3>${esc(x.contactH)}</h3></div>
              <p class="mind-sub">${esc(x.contactSub)}</p>
              <div class="cc">
                <div class="card"><div class="lb">${ICON.mail}${esc(x.emailL)}</div><span class="v">${ID.email}</span>
                  <div class="acts"><a class="btn p" href="mailto:${ID.email}">${esc(x.mail)}</a><button class="btn" type="button" data-copy="${ID.email}">${ICON.copy}${esc(x.copyMail)}</button></div></div>
                <div class="card"><div class="lb">${ICON.li}${esc(x.inL)}</div><span class="v url">${ID.linkedin.replace(/^https:\/\//, "")}</span>
                  <div class="acts"><a class="btn p" href="${ID.linkedin}" target="_blank" rel="noopener">${esc(x.openIn)}</a><button class="btn" type="button" data-copy="${ID.linkedin}">${ICON.copy}${esc(x.copyIn)}</button></div></div>
              </div>
              <div class="crs" id="s-cr">
                <h4>${esc(x.creditsH)}</h4>
                <div class="cr">
                  <div><small>${esc(x.by)}</small><span class="lat">${ID.name}</span><br>${esc(x.role)}</div>
                  <div><small>${esc(x.builtH)}</small><span class="lat">${esc(x.built)}</span></div>
                  <div><small>${esc(x.fontsH)}</small><bdi class="lat">${esc(x.fonts)}</bdi><br>${esc(x.fontsLic)}</div>
                </div>
                <div class="copy"><span class="s">${seal()}</span><span><b>© ${ID.year} ${ID.NAME}</b><small>${esc(x.role)}</small></span></div>
              </div>
            </section>
          </div>
          <div class="ok" role="status" aria-live="polite"></div>
        </div>
        <div class="cover" aria-hidden="true"><div class="cs">${seal()}</div><div class="ck">${esc(x.cover)}</div><h2>${esc(x.file)}</h2><p>${esc(x.coverSub)}</p><div class="hint">${esc(x.coverHint)}</div></div>
      </div>
    </div>`;
  }

  function ensureDossier() {
    if (D) return D;
    const host = doc.createElement("div"); host.id = "dd-dossier";
    host.hidden = true;
    doc.body.appendChild(host);
    D = mount(host, dossierHTML);
    const r = D.root;
    r.addEventListener("click", e => {
      const el = e.target.closest("[data-close],[data-go],[data-copy]"); if (!el) return;
      if (el.hasAttribute("data-close")) return close();
      if (el.dataset.go) return goTo(el.dataset.go);
      if (el.dataset.copy) return copy(el.dataset.copy, el);
    });
    r.addEventListener("keydown", e => {
      if (e.key === "Escape") { e.stopPropagation(); close(); }
      if (e.key === "Tab") {                                     // keep focus inside the file
        const f = [...r.querySelectorAll("button, a[href]")].filter(n => n.getClientRects().length);
        if (!f.length) return;
        const a = r.activeElement, i = f.indexOf(a);
        if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    return D;
  }
  function wireScrollSpy() {
    const r = D.root, body = r.querySelector(".body");
    const secs = [...r.querySelectorAll("section")];
    body.addEventListener("scroll", () => {
      if (D.pin) return;   // a tab/link was chosen: keep it highlighted until the reader scrolls by hand
      const top = body.getBoundingClientRect().top + 90;
      let cur = secs[0];
      secs.forEach(s => { if (s.getBoundingClientRect().top <= top) cur = s; });
      if (body.scrollTop + body.clientHeight >= body.scrollHeight - 4) cur = secs[secs.length - 1];   // reached the end
      r.querySelectorAll(".nav button").forEach(b => b.setAttribute("aria-current", String("s-" + b.dataset.go === cur.id)));
    }, { passive: true });
    const unpin = () => { D.pin = null; };
    ["wheel", "touchstart", "pointerdown", "keydown"].forEach(ev => body.addEventListener(ev, unpin, { passive: true }));
  }
  function goTo(id, instant) {
    const r = D.root, body = r.querySelector(".body"), s = r.getElementById("s-" + id);
    if (!s) return;
    const bb = body.getBoundingClientRect(), k = body.offsetHeight / (bb.height || 1);   // undo the opening animation scale
    const top = (s.getBoundingClientRect().top - bb.top) * k + body.scrollTop - 10;
    body.scrollTo({ top, behavior: instant || !motion() ? "auto" : "smooth" });
    const tab = (s.closest("section") || s).id.slice(2); D.pin = tab;
    r.querySelectorAll(".nav button").forEach(b => b.setAttribute("aria-current", String(b.dataset.go === tab)));
  }

  function open(section = "id", from) {
    ensureDossier();
    if (isOpen) return goTo(section);
    isOpen = true; lastFocus = from || doc.activeElement;
    D.draw(); wireScrollSpy();
    D.host.hidden = false;
    html.style.overflow = "hidden";
    FX.play("open");
    const r = D.root, stage = r.querySelector(".stage"), cover = r.querySelector(".cover"), bk = r.querySelector(".bk");
    goTo(section, true);
    const focusClose = () => { const x = r.querySelector(".x"); x && x.focus({ preventScroll: true }); };
    if (!motion()) { cover.remove(); focusClose(); return; }
    const rtl = ar();
    const tl = G.timeline({ defaults: { ease: FX.ease } });
    tl.fromTo(bk, { opacity: 0 }, { opacity: 1, duration: .3 }, 0)
      .fromTo(stage, { y: 40, scale: .94, rotationX: 8, autoAlpha: 0 }, { y: 0, scale: 1, rotationX: 0, autoAlpha: 1, duration: .6 }, 0)
      .from(cover.querySelector(".cs"), { scale: .5, rotation: -40, autoAlpha: 0, duration: .55, ease: "back.out(1.7)" }, .2)
      .from(cover.querySelectorAll(".ck, h2, p, .hint"), { y: 12, autoAlpha: 0, stagger: .06, duration: .4 }, .3)
      .to(cover, { rotationY: rtl ? 168 : -168, duration: 1, ease: "power3.inOut" }, .95)
      .to(cover, { autoAlpha: 0, duration: .2 }, 1.75)
      .add(() => { cover.remove(); focusClose(); }, 1.95);
    revealInside(tl, 1.25);
  }
  function revealInside(tl, at) {
    const r = D.root;
    const seal0 = r.querySelector(".s0");
    tl.from(r.querySelectorAll(".kick, .sub"), { y: 10, autoAlpha: 0, stagger: .07, duration: .4 }, at)
      .fromTo(r.querySelector(".name"), { clipPath: ar() ? "inset(-20% 0 -40% 100%)" : "inset(-20% 100% -40% 0)" }, { clipPath: "inset(-20% 0% -40% 0%)", duration: .8, ease: "power3.inOut", clearProps: "clipPath" }, at + .1)
      .fromTo(r.querySelector(".name .swash path"), { strokeDasharray: 320, strokeDashoffset: 320 }, { strokeDashoffset: 0, duration: .9, ease: "power2.inOut" }, at + .55)
      .from(r.querySelector(".role"), { scale: .85, autoAlpha: 0, duration: .45, ease: "back.out(2)" }, at + .7)
      .fromTo(seal0, { scale: 1.9, rotation: -30, autoAlpha: 0 }, { scale: 1, rotation: -8, autoAlpha: 1, duration: .5, ease: "back.out(1.4)" }, at + .8)
      .add(() => { const [x, y] = ctr(seal0); FX.burstAt(x, y, .9); FX.play("badge"); }, at + 1.05)
      .fromTo(r.querySelector(".stamp"), { scale: 2.2, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .35, ease: "power4.in", clearProps: "transform,opacity,visibility" }, at + 1.15)
      .from(r.querySelectorAll(".note"), { y: 22, autoAlpha: 0, stagger: .09, duration: .5 }, at + 1.0)
      .from(r.querySelectorAll(".nav button"), { y: -6, autoAlpha: 0, stagger: .04, duration: .3 }, at + .2);
    // the mind map draws itself the first time it scrolls into view
    const mind = r.querySelector(".mind"), body = r.querySelector(".body");
    const io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return; io.disconnect();
      const paths = mind.querySelectorAll("svg.ln path");
      G.timeline({ defaults: { ease: FX.ease } })
        .from(mind.querySelector(".core"), { scale: .6, autoAlpha: 0, duration: .55, ease: "back.out(1.6)" }, 0)
        .fromTo(paths, { attr: { "stroke-dasharray": "0 200" } }, { attr: { "stroke-dasharray": "200 0" }, duration: .7, stagger: .08, ease: "power2.out" }, .25)
        .from(mind.querySelectorAll(".nd"), { autoAlpha: 0, scale: .9, stagger: .09, duration: .45, ease: "back.out(1.6)" }, .35);
    }, { root: body, threshold: .3 });
    io.observe(mind);
    const cards = r.querySelectorAll(".card");
    const io2 = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return; io2.disconnect();
      G.from(cards, { y: 20, autoAlpha: 0, stagger: .1, duration: .5, ease: FX.ease });
    }, { root: body, threshold: .25 });
    io2.observe(r.querySelector(".cc"));
  }
  const ctr = el => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };

  function close() {
    if (!isOpen) return;
    const r = D.root, stage = r.querySelector(".stage"), bk = r.querySelector(".bk");
    const done = () => {
      isOpen = false; D.host.hidden = true; html.style.overflow = "";
      if (lastFocus && lastFocus.focus) try { lastFocus.focus({ preventScroll: true }); } catch (e) { }
    };
    if (!motion()) return done();
    G.timeline({ onComplete: done })
      .to(stage, { y: 24, scale: .96, autoAlpha: 0, duration: .32, ease: "power2.in" }, 0)
      .to(bk, { opacity: 0, duration: .3 }, .05);
  }

  /* ---------- copy with confirmation ---------- */
  let okT = 0;
  async function copy(text, btn) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; }
    catch (e) {
      try {
        const ta = doc.createElement("textarea"); ta.value = text; ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;opacity:0;top:0;left:0"; doc.body.appendChild(ta); ta.select();
        ok = doc.execCommand("copy"); ta.remove();
      } catch (e2) { ok = false; }
    }
    const box = D.root.querySelector(".ok");
    box.className = "ok" + (ok ? "" : " bad");
    box.innerHTML = (ok ? ICON.check : "") + `<span>${esc(ok ? t().copied : t().copyFail)}</span><span class="lat" dir="ltr" style="opacity:.6;font-weight:600">${esc(ok ? text : "")}</span>`;
    FX.play(ok ? "good" : "warn");
    clearTimeout(okT);
    if (motion()) {
      G.killTweensOf(box);
      G.fromTo(box, { autoAlpha: 0, y: 14, xPercent: -50, x: 0 }, { autoAlpha: 1, y: 0, duration: .35, ease: "back.out(2)" });
      okT = setTimeout(() => G.to(box, { autoAlpha: 0, y: 8, duration: .3 }), 2200);
      btn && G.fromTo(btn, { scale: .94 }, { scale: 1, duration: .35, ease: "back.out(3)", clearProps: "transform" });
    } else { box.style.opacity = 1; okT = setTimeout(() => { box.style.opacity = 0; }, 2200); }
  }

  /* ==========================================================================
     4 · FINAL CREATOR REVEAL — a separate credit after the player's achievement
     ========================================================================== */
  const M = doc.getElementById("m");
  let finHost = null;
  function finale() {
    const fz = M && M.querySelector("[data-fin]");
    if (!fz) return;
    if (finHost && finHost.isConnected) { if (finHost.previousElementSibling !== fz) fz.after(finHost); return; }
    finHost = doc.createElement("div"); finHost.className = "dd-crf";
    fz.after(finHost);
    const F = mount(finHost, () => `<div class="fin"><span class="s">${seal()}</span><div>
        <div class="k">${esc(t().finK)}</div>
        <div class="by">${esc(t().by)}</div>
        <div class="nm">${ID.NAME}${SWASH}</div>
        <div class="ti">${esc(t().role)}</div>
        <p class="sgl">${t().sig}</p>
        <button class="btn g" type="button">${ICON.file}${esc(t().open)}</button></div></div>`);
    F.root.addEventListener("click", e => e.target.closest("button") && open("id", e.target.closest("button")));
    const still = fz.classList.contains("fz-still");
    if (!motion() || still) return;
    // after the player's own moment (title, journey, actions) has played
    const r = F.root, card = r.querySelector(".fin");
    G.timeline({ delay: 3.6, defaults: { ease: FX.ease } })
      .from(card, { y: 40, autoAlpha: 0, duration: .7 })
      .fromTo(r.querySelector(".s"), { scale: 1.8, rotation: -30, autoAlpha: 0 }, { scale: 1, rotation: -8, autoAlpha: 1, duration: .55, ease: "back.out(1.5)" }, "-=.3")
      .add(() => { const s = r.querySelector(".s"); if (s && finHost.isConnected) { const [x, y] = ctr(s); FX.burstAt(x, y, .7); } })
      .from(r.querySelectorAll(".k, .by"), { y: 10, autoAlpha: 0, stagger: .08, duration: .4 }, "-=.35")
      .fromTo(r.querySelector(".nm"), { clipPath: "inset(-20% 100% -50% 0)" }, { clipPath: "inset(-20% 0% -50% 0%)", duration: .8, ease: "power3.inOut", clearProps: "clipPath" }, "-=.2")
      .fromTo(r.querySelector(".nm .swash path"), { strokeDasharray: 320, strokeDashoffset: 320 }, { strokeDashoffset: 0, duration: .8, ease: "power2.inOut" }, "-=.35")
      .from(r.querySelectorAll(".ti, .sgl, .btn"), { y: 10, autoAlpha: 0, stagger: .08, duration: .4 }, "-=.5");
  }
  if (M) new MutationObserver(() => finale()).observe(M, { childList: true });
  finale();

  /* ---------- language: every creator surface re-renders in the game's language ---------- */
  addEventListener("hashchange", () => setTimeout(() => {
    hosts.forEach(draw => { if (!(D && draw === D.draw && isOpen)) draw(); });
    if (D && isOpen) { const at = D.root.querySelector(".body").scrollTop; D.draw(); D.root.querySelector(".cover")?.remove(); wireScrollSpy(); D.root.querySelector(".body").scrollTop = at; }
  }, 0));

  window.DDCreator = { open, close };
})();
