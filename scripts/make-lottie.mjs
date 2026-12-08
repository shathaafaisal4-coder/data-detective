// Generates the game's Lottie animations (hand-authored, theme palette only)
//   assets/lottie/*.json   – standard Lottie JSON (source of truth, playable anywhere)
//   js/lottie-data.js      – the same data as a script, so the game also works when
//                            index.html is opened straight from disk (file:// blocks XHR)
// Run with:  npm run lottie
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const hex = h => [1, 3, 5].map(i => +(parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).concat(1);
const INK = hex("#25213B"), PURPLE = hex("#6C3FC5"), GOLD = hex("#F2B84B"), EMERALD = hex("#16A085"),
  CORAL = hex("#E85D75"), CREAM = hex("#FFF9EF"), PERI = hex("#5964E0");

const st = k => ({ a: 0, k });
// animated property: frames [[t, value], ...]; ease = [outX, outY, inX, inY]
const an = (frames, ease = [0.3, 0, 0.15, 1]) => ({
  a: 1,
  k: frames.map(([t, v], i) => {
    const s = Array.isArray(v) ? v : [v], n = s.length;
    const kf = { t, s };
    if (i < frames.length - 1) {
      kf.o = { x: Array(n).fill(ease[0]), y: Array(n).fill(ease[1]) };
      kf.i = { x: Array(n).fill(ease[2]), y: Array(n).fill(ease[3]) };
    }
    return kf;
  }),
});
const tr = (o = {}) => ({ ty: "tr", p: o.p || st([0, 0]), a: st([0, 0]), s: o.s || st([100, 100]), r: o.r || st(0), o: o.o || st(100), sk: st(0), sa: st(0) });
const ks = (o = {}) => ({ o: o.o || st(100), r: o.r || st(0), p: o.p || st([0, 0, 0]), a: st([0, 0, 0]), s: o.s || st([100, 100, 100]) });
const fill = c => ({ ty: "fl", c: st(c), o: st(100), r: 1 });
const stroke = (c, w) => ({ ty: "st", c: st(c), o: st(100), w: st(w), lc: 2, lj: 2, ml: 4 });
const trim = (s, e) => ({ ty: "tm", s: s || st(0), e: e || st(100), o: st(0), m: 1 });
const ell = d => ({ ty: "el", p: st([0, 0]), s: st([d, d]), d: 1 });
const rect = (x, y, w, h, r = 2) => ({ ty: "rc", p: st([x, y]), s: st([w, h]), r: st(r), d: 1 });
const path = (pts, closed = false) => ({ ty: "sh", ks: st({ i: pts.map(() => [0, 0]), o: pts.map(() => [0, 0]), v: pts, c: closed }) });
const group = (items, t) => ({ ty: "gr", it: [...items, t || tr()] });
let ind = 0;
const layer = (nm, shapes, k, op) => ({ ddd: 0, ind: ++ind, ty: 4, nm, sr: 1, ks: k || ks(), ao: 0, shapes, ip: 0, op, st: 0, bm: 0 });
const comp = (nm, w, h, op, layers) => ({ v: "5.7.4", fr: 60, ip: 0, op, w, h, nm, ddd: 0, assets: [], layers });

// 1 · CHECK — evidence confirmed / correct answer (emerald seal + drawn tick)
ind = 0;
const check = comp("dd-check", 120, 120, 50, [
  layer("tick", [group([path([[-19, 1], [-6, 14], [20, -13]]), trim(null, an([[14, 0], [32, 100]])), stroke(CREAM, 9)])],
    ks({ p: st([60, 60, 0]) }), 50),
  layer("seal", [group([ell(84), fill(EMERALD), stroke(INK, 4)])],
    ks({ p: st([60, 60, 0]), s: an([[0, [0, 0, 100]], [14, [112, 112, 100]], [22, [100, 100, 100]]], [0.3, 0, 0.3, 1]) }), 50),
  layer("ring", [group([ell(84), stroke(EMERALD, 3)])],
    ks({ p: st([60, 60, 0]), s: an([[10, [100, 100, 100]], [40, [138, 138, 100]]]), o: an([[10, 90], [40, 0]]) }), 50),
]);

// 2 · BURST — achievement / discovery (radial rays in theme colours + expanding ring)
ind = 0;
const RAYC = [GOLD, PURPLE, EMERALD, CORAL, PERI, GOLD, PURPLE, EMERALD, CORAL, PERI, GOLD, PURPLE];
const rays = RAYC.map((c, i) => group(
  [path([[0, -46], [0, -96]]), trim(an([[8 + (i % 2) * 3, 0], [34 + (i % 2) * 3, 100]]), an([[0 + (i % 2) * 3, 0], [20 + (i % 2) * 3, 100]])), stroke(c, i % 2 ? 5 : 7)],
  tr({ r: st(i * 30) })));
const dots = [0, 1, 2, 3, 4, 5].map(i => group([ell(9), fill(i % 2 ? GOLD : PURPLE)],
  tr({ r: st(15 + i * 60), p: an([[6, [0, -40]], [30, [0, -108]]]), o: an([[22, 100], [38, 0]]) })));
const burst = comp("dd-burst", 240, 240, 60, [
  layer("rays", rays, ks({ p: st([120, 120, 0]), r: an([[0, -8], [40, 6]]) }), 60),
  layer("dots", dots, ks({ p: st([120, 120, 0]) }), 60),
  layer("ring", [group([ell(80), stroke(GOLD, 6)])],
    ks({ p: st([120, 120, 0]), s: an([[0, [40, 40, 100]], [30, [200, 200, 100]]]), o: an([[0, 100], [30, 0]]) }), 60),
]);

// 3 · MAGNIFIER — opening sequence (lens draws, data bars rise inside, handle draws, gentle sweep)
ind = 0;
const OP3 = 120;
const sweep = an([[44, [80, 74, 0]], [74, [88, 70, 0]], [100, [80, 74, 0]]], [0.45, 0, 0.55, 1]);
const magnifier = comp("dd-magnifier", 160, 160, OP3, [
  layer("lens-ring", [group([ell(76), trim(null, an([[0, 0], [30, 100]])), stroke(INK, 7)])], ks({ p: sweep }), OP3),
  layer("bars", [
    group([rect(-16, 8, 10, 22), fill(EMERALD), stroke(INK, 2.5)], tr({ s: an([[26, [100, 0]], [42, [100, 100]]]) })),
    group([rect(-1, 2, 10, 34), fill(GOLD), stroke(INK, 2.5)], tr({ s: an([[30, [100, 0]], [46, [100, 100]]]) })),
    group([rect(14, -4, 10, 46), fill(CORAL), stroke(INK, 2.5)], tr({ s: an([[34, [100, 0]], [50, [100, 100]]]) })),
  ], ks({ p: sweep, s: st([100, 100, 100]) }), OP3),
  layer("lens-glass", [group([ell(76), fill(CREAM)])], ks({ p: sweep, s: an([[0, [0, 0, 100]], [24, [100, 100, 100]]]) }), OP3),
  layer("handle", [group([path([[27, 27], [56, 56]]), trim(null, an([[24, 0], [40, 100]])), stroke(PURPLE, 12)])], ks({ p: sweep }), OP3),
]);

const out = { check, burst, magnifier };
mkdirSync(join(root, "assets/lottie"), { recursive: true });
mkdirSync(join(root, "js"), { recursive: true });
for (const [k, v] of Object.entries(out)) writeFileSync(join(root, `assets/lottie/${k}.json`), JSON.stringify(v));
writeFileSync(join(root, "js/lottie-data.js"),
  "/* Generated by scripts/make-lottie.mjs — Data Detective Lottie animations (theme palette). Do not edit by hand. */\n" +
  "window.DD_LOTTIE=" + JSON.stringify(out) + ";\n");
console.log("wrote", Object.keys(out).map(k => `assets/lottie/${k}.json`).join(", "), "+ js/lottie-data.js");
