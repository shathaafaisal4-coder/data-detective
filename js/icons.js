/* DATA DETECTIVE — icon system. One 24×24 line style, one definition per icon.
   HTML:  <ic-search></ic-search>            takes the text colour and size around it
   SVG:   DDI.svg("search", x, y, size)      for icons drawn inside charts and boards
   Icons are decorative (the text beside them carries the meaning). */
(function () {
  "use strict";
  const c = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
  const p = d => `<path d="${d}"/>`;
  const r = (x, y, w, h, rx) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`;
  const dot = (x, y, s) => `<circle cx="${x}" cy="${y}" r="${s || 1.1}" fill="#000" stroke="none"/>`;
  const fill = d => `<path d="${d}" fill="#000"/>`;
  const doc = p("M6 3h8l4 4v14H6zM14 3v4h4");
  const folder = p("M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z");
  const lens = c(10.5, 10.5, 6.5) + p("M15.5 15.5 21 21");
  const cal = r(4, 5, 16, 16, 2) + p("M4 10h16M8 3v4M16 3v4");

  const ICONS = {
    search: lens,
    detective: p("M3 10h18M6.5 10l1.4-5.2a1.5 1.5 0 0 1 2-1L12 5l2.1-1.2a1.5 1.5 0 0 1 2 1L17.500 10") + c(8, 15.5, 2.5) + c(16, 15.5, 2.5) + p("M10.500 15.500h3"),
    scale: p("M12 4v16M8 20h8M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"),
    folder,
    "folder-open": p("M3 18V7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v2M3 18l3-7h15l-3 8H5a2 2 0 0 1-2-1z"),
    cabinet: r(5, 3, 14, 18, 2) + p("M5 12h14M10 7.500h4M10 16.500h4"),
    clipboard: r(5, 4, 14, 17, 2) + p("M9 4V3h6v1M9 10h6M9 14h6M9 18h3"),
    note: doc + p("M9 12h6M9 16h6"),
    receipt: p("M6 3h12v18l-2-1.500-2 1.500-2-1.500-2 1.500-2-1.500-2 1.500zM9 8h6M9 12h6"),
    card: r(3, 5, 18, 14, 2) + c(8.500, 11, 2) + p("M5.500 16c.5-2 5.500-2 6 0M14 10h4M14 14h4"),
    book: p("M12 6C9.500 4 6 4 3 5v14c3-1 6.500-1 9 1 2.500-2 6-2 9-1V5c-3-1-6.500-1-9 1zM12 6v14"),
    pin: p("M9 4h6l-1 6 3 3H7l3-3zM12 13v8"),
    location: p("M12 21s-6.500-6-6.500-11.500a6.500 6.500 0 0 1 13 0C18.500 15 12 21 12 21z") + c(12, 9.500, 2.3),
    link: p("M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1.500 1.500M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.500-1.500"),
    puzzle: p("M5 8h4a2.500 2.500 0 1 1 5 0h4v4a2.500 2.500 0 1 1 0 5v3H5v-4a2.500 2.500 0 1 0 0-5z"),
    flag: p("M5 21V4M5 4h13l-2.500 4.500L18 13H5"),
    target: c(12, 12, 9) + c(12, 12, 5) + dot(12, 12, 1.6),
    bulb: p("M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.500 1 1.200 1 2.100h5c0-.9.4-1.600 1-2.100A6 6 0 0 0 12 3z"),
    hand: p("M5 12h12M12.500 6.500 18 12l-5.500 5.500"),
    pointer: p("M7 4l11 7-5 1.200 3 6-2.500 1.300-3-6L7 17z"),
    lock: r(5, 11, 14, 10, 2) + p("M8 11V8a4 4 0 0 1 8 0v3M12 15v2"),
    unlock: r(5, 11, 14, 10, 2) + p("M8 11V8a4 4 0 0 1 7.700-1.500M12 15v2"),
    check: p("M5 12.500 10 17.500 19 7"),
    "check-circle": c(12, 12, 9) + p("M8 12.500l2.800 2.800L16.500 9.500"),
    "x-circle": c(12, 12, 9) + p("M9 9l6 6M15 9l-6 6"),
    cross: p("M6 6l12 12M18 6 6 18"),
    ban: c(12, 12, 9) + p("M5.700 5.700l12.600 12.600"),
    warning: p("M12 4 2.500 20h19zM12 10v4.500") + dot(12, 17.300),
    info: c(12, 12, 9) + p("M12 11v6") + dot(12, 7.600),
    question: c(12, 12, 9) + p("M9.400 9a2.700 2.700 0 1 1 3.800 2.500c-.8.400-1.200 1-1.200 2") + dot(12, 17),
    alert: p("M12 3v3M4.500 6.500l2 2M19.500 6.500l-2 2M7 18v-4a5 5 0 0 1 10 0v4M4 21h16M4 18h16"),
    dot: fill("M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z"),
    blank: r(5, 5, 14, 14, 3),
    play: fill("M8 5.500v13l10.500-6.500z"),
    "play-back": fill("M16 5.500v13L5.500 12z"),
    back: p("M9 7 4 12l5 5M4 12h11a5 5 0 0 1 5 5v1"),
    calculator: r(5, 3, 14, 18, 2) + p("M8 7h8") + dot(8.500, 12) + dot(12, 12) + dot(15.500, 12) + dot(8.500, 16.500) + dot(12, 16.500) + dot(15.500, 16.500),
    bars: p("M4 4v16h16M8 16v-5M12.500 16V8M17 16v-9"),
    "line-up": p("M4 4v16h16M7 15l4-4 3 2 5-6"),
    "line-down": p("M4 4v16h16M7 8l4 4 3-2 5 6"),
    table: r(3, 5, 18, 14, 2) + p("M3 10h18M3 14.500h18M9 10v9M15 10v9"),
    database: `<ellipse cx="12" cy="6" rx="7" ry="3"/>` + p("M5 6v12c0 1.700 3.100 3 7 3s7-1.300 7-3V6M5 12c0 1.700 3.100 3 7 3s7-1.300 7-3"),
    filter: p("M4 5h16l-6 7v6l-4 2v-8z"),
    sort: p("M8 4v16M4.500 7.500 8 4l3.500 3.500M16 20V4M12.500 16.500 16 20l3.500-3.500"),
    repeat: p("M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4"),
    brain: p("M12 5a3 3 0 0 0-5.700 1.300A3 3 0 0 0 5 11.500 3 3 0 0 0 6.500 17 3 3 0 0 0 12 19zM12 5a3 3 0 0 1 5.700 1.300A3 3 0 0 1 19 11.500 3 3 0 0 1 17.500 17 3 3 0 0 1 12 19z"),
    eye: p("M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12z") + c(12, 12, 3),
    medal: c(12, 14.500, 5.500) + p("M9 10 6 3h4l2 4.500L14 3h4l-3 7M12 12.500v4"),
    award: c(12, 9, 6) + p("M9 14.200 7.500 22 12 19.500 16.500 22 15 14.200"),
    crown: p("M4 18 3 7l5 4 4-6 4 6 5-4-1 11zM4 21h16"),
    trophy: p("M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 13v4M8 21h8M10 17h4v4h-4z"),
    star: p("M12 3.500l2.600 5.300 5.900.9-4.300 4.100 1 5.800-5.200-2.700-5.200 2.700 1-5.800-4.300-4.100 5.900-.9z"),
    bolt: p("M13 3 5 13.500h6L10 21l9-11h-6z"),
    rocket: p("M12 3c3.500 2.500 4.500 7 3 12H9C7.500 10 8.500 5.500 12 3zM9 12l-3 3v3l3-2M15 12l3 3v3l-3-2M10.500 18.500v2.500M13.500 18.500v2.500") + c(12, 9, 1.6),
    finish: p("M5 21V4h14v10H5M9.700 4v10M14.400 4v10M5 9h14"),
    map: p("M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"),
    compass: c(12, 12, 9) + p("M15.500 8.500l-2 5-5 2 2-5z"),
    id: r(4, 4, 16, 16, 2) + c(12, 10, 2.5) + p("M8 17c.8-3 7.200-3 8 0"),
    user: c(12, 8, 4) + p("M4 21c0-4.400 3.600-7 8-7s8 2.600 8 7"),
    group: c(9, 8.500, 3.3) + p("M3 20c0-3.800 2.700-6 6-6s6 2.200 6 6M16 5.500a3.300 3.300 0 0 1 0 6.200M17.500 14.500c2.100.8 3.500 2.700 3.500 5.500"),
    worker: c(12, 9.500, 3.5) + p("M7.500 9a4.500 4.500 0 0 1 9 0M6.500 9h11M5 21c0-4 3-6.500 7-6.500s7 2.500 7 6.500"),
    chat: p("M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12.500h5"),
    mail: r(3, 5, 18, 14, 2) + p("M3 7l9 6 9-6"),
    inbox: p("M4 13l3-8h10l3 8v6H4zM4 13h5l1 2h4l1-2h5"),
    clock: c(12, 12, 9) + p("M12 7v5l3.500 2"),
    stopwatch: c(12, 13.500, 7.5) + p("M10 3h4M12 3v3M12 13.500V10"),
    calendar: cal,
    ruler: p("M3 16 16 3l5 5L8 21zM7 12l2 2M10 9l2 2M13 6l2 2"),
    zero: p("M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zM12 7c-2 0-3.2 2-3.2 5s1.2 5 3.2 5 3.2-2 3.2-5-1.2-5-3.2-5z"),
    luggage: r(6, 7, 12, 13, 2) + p("M9 7V4h6v3M10 10.500v6M14 10.500v6M8.500 20v1.500M15.500 20v1.500"),
    plane: p("M12 3c1 0 1.500 1 1.500 2.500V9l7.500 4.500v2l-7.500-2.200V18l2.500 2v1.500L12 20.500l-4 1V20l2.500-2v-4.700L3 15.500v-2L10.500 9V5.500C10.500 4 11 3 12 3z"),
    bus: r(4, 4, 16, 14, 3) + p("M4 11h16M8 18v2.500M16 18v2.500") + dot(8, 14.500) + dot(16, 14.500),
    flask: p("M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.700 3h10.600a2 2 0 0 0 1.700-3l-5-9V3M7.500 15h9"),
    tool: p("M14.500 6.500a4 4 0 0 0 5 5L11 20a2.100 2.100 0 0 1-3-3l8.500-8.500zM14.500 6.500A4 4 0 0 1 19 3l-2 3 1.500 1.500 3-2a4 4 0 0 1-2 6"),
    money: r(3, 6, 18, 12, 2) + c(12, 12, 3) + dot(6.500, 12) + dot(17.500, 12),
    briefcase: r(3, 8, 18, 12, 2) + p("M9 8V5h6v3M3 13h18"),
    "weather": c(9, 9, 3.5) + p("M9 2.500v1.500M2.500 9H4M4.400 4.400l1 1M13.600 4.400l-1 1M10 20h7a3.500 3.500 0 0 0 .5-7 5 5 0 0 0-9.300 1.500A2.800 2.800 0 0 0 10 20z"),
    moon: p("M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"),
    contrast: c(12, 12, 9) + fill("M12 3a9 9 0 0 1 0 18z"),
    sprout: p("M12 21v-9M12 13C12 8 8.500 6 4 6c0 4.500 3 7 8 7zM12 11c0-4 3-6.500 8-6.500 0 4-3 6.500-8 6.500z"),
    spark: p("M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"),
    new: p("M12 2.500l2.300 2.600 3.500-.3.3 3.500 2.600 2.300-2.200 2.700.9 3.400-3.400 1-1.400 3.200-3.200-1.400-3.200 1.400-1.400-3.200-3.400-1 .9-3.400L2.100 10.600l2.600-2.300.3-3.500 3.500.3zM12 8v5") + dot(12, 16),
    door: p("M5 21V3h11v18M3 21h18") + dot(13, 12),
    hole: `<ellipse cx="12" cy="15" rx="9" ry="4.500"/>` + p("M12 4v7M9 8l3 3 3-3"),
    twins: c(8, 8, 3) + c(16, 8, 3) + p("M2.500 20c0-3.500 2.500-6 5.500-6s5.500 2.500 5.500 6M10.500 20c0-3.500 2.500-6 5.500-6s5.500 2.500 5.500 6"),
    text: p("M3 18 7.500 6 12 18M4.700 14h5.600M15 11c3-2 6 0 6 2v5M21 14c-6-.5-7 4-3.500 4 2 0 3.500-1 3.500-2"),
    broom: p("M20 4l-8 8M9 10l5 5-3 6c-3-1-7-5-8-8zM6 15l3 3"),
    sliders: p("M4 7h9M17 7h3M4 17h3M11 17h9") + c(15, 7, 2) + c(9, 17, 2),
    game: r(3, 7, 18, 11, 5) + p("M8 10.500v4M6 12.500h4") + dot(15, 11.500) + dot(17.500, 14),
    pen: p("M4 20l1-5L16 4l4 4L9 19zM14 6l4 4"),
    marker: p("M4 21h8M6 17l8-12 5 3.500-8 12-5 .5z"),
    shrug: c(12, 7, 3) + p("M3 9l3 5h3l3-2 3 2h3l3-5M9 14v7M15 14v7"),
    globe: c(12, 12, 9) + p("M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"),
    home: p("M3 11 12 4l9 7M6 10v10h12V10M10 20v-5h4v5"),
    download: p("M12 4v11M7 10.500l5 4.500 5-4.500M5 20h14"),
    upload: p("M12 15V4M7 8.500 12 4l5 4.500M5 20h14"),
    save: p("M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6")
  };

  // status dots keep their meaning through the game's own colours
  for (const n of ["dot-ok", "dot-gold", "dot-bad"]) ICONS[n] = ICONS.dot;
  const TONE = { "dot-ok": "#16A085", "dot-gold": "#F2B84B", "dot-bad": "#E85D75", "check-circle": "#16A085", "x-circle": "#E85D75", warning: "#F28C28", alert: "#E85D75" };

  const NS = "http://www.w3.org/2000/svg";
  const STROKE = `fill="none" stroke="#000" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"`;
  const url = body => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="${NS}" viewBox="0 0 24 24" ${STROKE}>${body}</svg>`)}")`;

  // one rule per icon: the drawing is a mask, the colour is whatever the surrounding text uses
  const all = Object.keys(ICONS).map(n => "ic-" + n);
  const css = `${all.join(",")}{display:inline-block;width:1.15em;height:1.15em;vertical-align:-.2em;background-color:currentColor;flex:none;-webkit-mask:var(--ic) center/contain no-repeat;mask:var(--ic) center/contain no-repeat;forced-color-adjust:auto}
@media (forced-colors:active){${all.join(",")}{background-color:CanvasText}}
${Object.entries(ICONS).map(([n, b]) => `ic-${n}{--ic:${url(b)}}`).join("\n")}
${Object.entries(TONE).map(([n, col]) => `ic-${n}{background-color:${col}}`).join("")}
html[dir=rtl] ic-play,html[dir=rtl] ic-hand,html[dir=rtl] ic-back{transform:scaleX(-1)}
#xp ic-id,#pos ic-location{margin-inline-end:2px}
#nav button.pri .mi{color:#25213B}
footer span::before{content:"";display:inline-block;width:1.15em;height:1.15em;vertical-align:-.2em;background:currentColor;-webkit-mask:${url(ICONS.save)} center/contain no-repeat;mask:${url(ICONS.save)} center/contain no-repeat}`;
  const style = document.createElement("style");
  style.id = "dd-icons"; style.textContent = css;
  document.head.appendChild(style);

  // The invisible marker (U+2063) after an icon only matters when words follow it in the same text.
  // Alone, it would be an extra item inside centred circles and flex rows and push the icon off centre.
  const drop = root => {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), lone = [];
    for (let n = root.nodeType === 3 ? root : walk.nextNode(); n; n = walk.nextNode()) if (/^⁣+$/.test(n.nodeValue)) lone.push(n);
    lone.forEach(n => n.remove());
  };

  // A flex row with a gap treats the icon and its words as two items, so the gap would be added on
  // top of the space between them. Cancel that extra gap: the spacing stays the single space it was.
  const words = n => n && n.nodeType === 3 && /[^\s⁣]/.test(n.nodeValue);
  const tighten = el => {
    const p = el.parentElement;
    if (!p) return;
    el.style.marginInlineStart = el.style.marginInlineEnd = "";
    const row = getComputedStyle(p), gap = parseFloat(row.columnGap) || 0;
    if (!gap || !/flex/.test(row.display) || !row.flexDirection.startsWith("row")) return;
    const own = getComputedStyle(el);
    if (words(el.nextSibling)) el.style.marginInlineEnd = (parseFloat(own.marginInlineEnd) || 0) - gap + "px";
    if (words(el.previousSibling)) el.style.marginInlineStart = (parseFloat(own.marginInlineStart) || 0) - gap + "px";
  };
  const icons = root => root.nodeType !== 1 ? [] : [...(root.tagName.startsWith("IC-") ? [root] : []), ...root.querySelectorAll(all.join(","))];
  const fit = root => { drop(root); icons(root).forEach(tighten); };
  new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(fit))).observe(document.documentElement, { childList: true, subtree: true });
  // run again once every style sheet is in place, and when the window width changes the layout
  const refit = () => fit(document.body);
  document.addEventListener("DOMContentLoaded", refit);
  addEventListener("load", refit);
  addEventListener("resize", refit);

  window.DDI = {
    names: Object.keys(ICONS),
    // the icon name inside a label such as "<ic-crown></ic-crown> TITLE"
    of: s => (/<ic-([a-z-]+)>/.exec(s) || [])[1],
    // an icon placed inside another SVG, centred on (x, y)
    svg(name, x, y, size, color) {
      return `<svg x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color || "#25213B"}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${(ICONS[name] || "").replace(/#000/g, color || "#25213B")}</svg>`;
    }
  };
})();
