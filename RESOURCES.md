# Data Detective — resource inventory

Prepared: 2026-12-06 · Phase 1 (preparation) · **Phase 2 (presentation layer) added the same day — see the end of this file**

## Project structure

```
data-detective/
├── index.html                 ← the game; inline CSS + JS byte-identical to Phase 1 (only <link>/<script> tags added, Google Fonts → local)
├── css/premium.css            ← Phase 2 design layer
├── js/fx.js                   ← Phase 2 motion, sound and celebration layer
├── js/lottie-data.js          ← generated from assets/lottie/*.json (lets Lottie work from file://)
├── package.json               ← npm dependencies (exact versions) + "vendor" script
├── package-lock.json          ← locked dependency tree (integrity hashes)
├── node_modules/              ← created by `npm ci` (not included in the zip, 115 MB)
├── vendor/                    ← browser-ready library files, loaded with local paths
│   ├── gsap/
│   ├── tsparticles/
│   ├── lottie/
│   └── echarts/
├── assets/
│   ├── lottie/                ← Lottie JSON animations (empty — see README)
│   ├── kenney/                ← Kenney packs (empty — see README)
│   └── sounds/                ← sound effects (empty — see README)
├── scripts/copy-vendor.mjs    ← copies browser builds from node_modules into vendor/
├── tools/check-resources.html ← opens every library offline and shows ✅ / ❌
├── tools/lottie-test-check.json ← tiny test animation (made for the check page, not a game asset)
└── RESOURCES.md               ← this file
```

## Technology found

The game is **one self-contained HTML file** (inline CSS and JavaScript, no framework, no bundler, no build step).
It already loads Google Fonts (Bebas Neue, Cairo, Inter, Special Elite) from the web.
Because there is no bundler, libraries are used as plain `<script src="vendor/…">` files. npm is used only to
download, lock and update them; `npm run vendor` refreshes the `vendor/` copies. No build system was added or changed.

## Installed libraries — ready to use

| Library | Version | License | Local path (load in this order) | Size | Intended use |
|---|---|---|---|---|---|
| GSAP core | 3.15.1 | Standard "No Charge" GSAP License — free incl. commercial | `vendor/gsap/gsap.min.js` | 72 KB | Timelines for stage transitions, reveals, case-closed sequences |
| GSAP Flip | 3.15.1 | same | `vendor/gsap/Flip.min.js` | 25 KB | Badge flying into the collection, cards moving to the case board |
| GSAP MotionPathPlugin | 3.15.1 | same | `vendor/gsap/MotionPathPlugin.min.js` | 21 KB | Curved paths (badge → collection, evidence → board) |
| GSAP DrawSVGPlugin | 3.15.1 | same | `vendor/gsap/DrawSVGPlugin.min.js` | 4 KB | Drawing emblem rings, connectors, strike-through lines |
| GSAP SplitText | 3.15.1 | same | `vendor/gsap/SplitText.min.js` | 8 KB | Letter-by-letter title reveal (finale, case titles) |
| GSAP CustomEase | 3.15.1 | same | `vendor/gsap/CustomEase.min.js` | 7 KB | Consistent house easing curve |
| tsParticles confetti bundle | 4.6.0 | MIT | `vendor/tsparticles/tsparticles.confetti.bundle.min.js` | 134 KB | Confetti in theme colours for badge unlocks and the finale (`confetti({...})`) |
| Lottie player (light, SVG only) | 5.13.0 | MIT | `vendor/lottie/lottie_light.min.js` | 164 KB | Playing Lottie JSON animations from `assets/lottie/` |
| Apache ECharts | 6.1.0 | Apache-2.0 | `vendor/echarts/echarts.min.js` | 1.1 MB | Optional: interactive charts (tooltips, hover) for data levels |

License texts are next to each library: `vendor/tsparticles/LICENSE`, `vendor/lottie/LICENSE.md`,
`vendor/echarts/LICENSE` + `NOTICE`, `vendor/gsap/LICENSE-NOTICE.md` (GSAP ships no license file; the notice links the official text).

**GSAP license note:** free for commercial use; the only restriction relevant to most projects is that GSAP may not be used
to build a visual no-code animation builder competing with Webflow. Animating this game's interface is a permitted use.

**ECharts note:** it is the largest file (1.1 MB). Load it only on screens that need interactive charts, or later
replace it with a custom build that contains only bar/line charts.

### Example (for the next phase — not added to the game yet)
```html
<script src="vendor/gsap/gsap.min.js"></script>
<script src="vendor/gsap/Flip.min.js"></script>
<script src="vendor/tsparticles/tsparticles.confetti.bundle.min.js"></script>
<script src="vendor/lottie/lottie_light.min.js"></script>
<script>gsap.registerPlugin(Flip);</script>
```

## Not downloaded — need your action

| Resource | Status | Why | License | Where it goes |
|---|---|---|---|---|
| Kenney game assets | ⏳ Not downloaded | kenney.nl was unreachable from the preparation environment; unofficial mirrors were not used | CC0 (public domain), credit optional | `assets/kenney/`, `assets/sounds/` — see `assets/kenney/README.md` |
| LottieFiles animations | ⏳ Not downloaded | lottiefiles.com was unreachable; animations also have to be chosen one by one | Lottie Simple License (free, commercial OK, credit encouraged) | `assets/lottie/` — see `assets/lottie/README.md` |

## Not installed — and why

| Item | Reason |
|---|---|
| Full tsParticles / `@tsparticles/slim` | Only confetti is useful; background particle fields would clash with the game's clean, no-glow style |
| Lottie full / canvas / html players | The light SVG player plays standard Lottie JSON; the other builds are duplicates |
| Other GSAP plugins (ScrollTrigger, ScrollSmoother, MorphSVG, Physics…) | Not needed by the game's interactions |
| Whole Kenney collection | Thousands of files; only two small sound packs are useful |

## Verification (2026-12-06)

- `npm ls` — 4 direct dependencies installed, no errors; `npm install` reported 0 vulnerabilities.
- Every `vendor/` file is byte-identical to its npm source and passes a JavaScript syntax check.
- `tools/check-resources.html` was run in Chromium **with all network access blocked**: GSAP + 5 plugins ✅,
  tsParticles confetti ✅, Lottie (test animation rendered) ✅, ECharts (chart rendered) ✅.
- `index.html` is byte-identical to the live game (SHA-256 above), loads all 10 cases, no JavaScript errors.

### SHA-256 of vendor files
```
3d1bea374ab1b703cc5c4105358eec63c4465efdc573931dc116e34a0a190c1b  vendor/gsap/gsap.min.js
6e9434933eb2b67373947cdb30e70fdba59b68bb8fa480df4251917c71574199  vendor/gsap/Flip.min.js
695284c76e8a558f37ffd45a98ea790ccc6769d636e53a86406e457b248108d4  vendor/gsap/MotionPathPlugin.min.js
e950c5fb54281dcc8b17212b6e5d2b1dc225c1f7e214192a804ca83a8a8ef2e6  vendor/gsap/DrawSVGPlugin.min.js
7b299a6b26b36fd5ce1c0712f31d6d25f98f9a9860778c2d3a78ce8f880f2edf  vendor/gsap/SplitText.min.js
2cf6fd7afab6c4b24b32d233430026c74748dc9af7f0f56b1959cd8a03598028  vendor/gsap/CustomEase.min.js
2bc057570f27a8ec862c509fa8c459a05a1df9b48e4bac62ed1ef2a7a9f2420e  vendor/tsparticles/tsparticles.confetti.bundle.min.js
9588432bec30c8ef8200bac4a67d8aaad881047bc2a6c9fa624d90ec96402410  vendor/lottie/lottie_light.min.js
b66b25aeb4df84e33199dc21694014d336d222cbd9deb0e5a7c14bd6aa0d0fd0  vendor/echarts/echarts.min.js
```

## Commands
```bash
npm ci            # restore node_modules exactly from package-lock.json
npm run vendor    # re-copy the browser builds into vendor/
```
Open `tools/check-resources.html` in a browser to re-check everything.


---

# Phase 2 — presentation layer (2026-12-06)

The game's own `<style>` and both inline `<script>` blocks are **byte-identical** to the Phase 1 file.
`index.html` changed in exactly three places:

1. The Google Fonts `<link>` was replaced by `vendor/fonts/fonts.css` (same four families, self-hosted).
2. `<link rel="stylesheet" href="css/premium.css">` after the game's `<style>`.
3. Six `<script>` tags after the game's script: GSAP, CustomEase, lottie_light, tsParticles confetti, `js/lottie-data.js`, `js/fx.js`.

The untouched original is kept read-only in `../data-detective-BACKUP-original-2026-12-06/`.

## What each file does

| File | Role |
|---|---|
| `css/premium.css` | Shell (sidebar investigation map with rail, locked / available / solved / current nodes, sticky header), buttons, choice markers, feedback cards, tables, modals and badge tiles, toast, mobile strip, RTL via logical properties. Exact original palette, no gradients. |
| `js/fx.js` | Screen transitions, briefing choreography, title wipes, bar growth, correct / wrong / warning feedback, case-solved and badge celebrations, finale beats, opening sequence (once per browser session), sound cues + toggle, ECharts debrief radar. It **reads** `S`, `C`, `isL` and never writes game state or calls game functions. |
| `scripts/make-lottie.mjs` | Builds the three Lottie animations (`npm run lottie`). |
| `tools/lottie-preview.html` | Renders each animation at several frames, plus a font check. |

## Libraries and assets used

| Resource | Where it is used |
|---|---|
| GSAP 3.15.1 + CustomEase | All motion (house curve `dd` = `cubic-bezier(.2,.8,.2,1)`) |
| lottie-web 5.13.0 (light) | `check` (correct answer), `burst` (badges, case solved, finale), `magnifier` (opening) |
| tsParticles confetti 4.6.0 | Case solved, Case 01 badge reveal, finale — theme colours only, never continuous |
| Apache ECharts 6.1.0 | Debrief radar of the *same* scores shown in the bars (lazy-loaded only on debrief screens; needs ≥ 3 skills). The in-game charts were **not** replaced: they are part of the puzzles (truncated-axis lesson in Case 03, clickable bars in Level 08) |
| Fonts (@fontsource, SIL OFL) | Inter, Cairo, Bebas Neue, Special Elite → `vendor/fonts/` (628 KB, woff2, latin / latin-ext / arabic) |
| Lottie animations | Hand-authored in the game palette (`assets/lottie/*.json`) — LottieFiles was not needed |
| Sound | Short cues synthesized with Web Audio (no files). Off/on toggle in the header, remembered as `dd_sound`. No music, nothing plays before the player interacts |

Kenney packs were still not downloaded; nothing depends on them.

## Guarantees and how they were checked

* **Randomness isolation.** The libraries draw random numbers from a private generator (caller-routed in `fx.js`,
  `setRandom` for tsParticles), so the game's own `Math.random` sequence — session seed and trace clock — is exactly what it would be without the layer.
* **Differential test.** Original and redesigned game run side by side with the same seeded randomness and the same
  1,667 actions (tutorial + a 150-action random walk in each of the 10 cases: clicks on buttons, table rows, SVG chart
  elements, selects, number inputs; plus language round-trip, a debrief, the finale, back to the map, reload).
  After every action the full game state (`S`, `C`), all text in the game area and dialogs, the case map, the rank and
  the saved progress were compared. Result: **0 differences** in English, in Arabic, and with full motion on; no page errors.
* **Offline.** With the network disabled: no external requests, no errors, all fonts and libraries load, radar renders.
* **Reduced motion.** No opening sequence, no confetti, no tweens; nothing is left hidden.

## Deploying to GitHub Pages

Publish the contents of `data-detective/` (not `node_modules/`). All paths are relative, so it also runs by opening
`index.html` directly from disk.

---

# Phase 3 — Creator identity: "The Creator's Secret File / ملف صاحبة التحقيق"

`js/creator.js` (loaded after `js/fx.js`) adds the creator identity of **Shatha Faisal Alhujaili** —
MIS Graduate | Data Analysis | Business Intelligence | Operations · Creator & Developer of Data Detective.

* Rendered entirely in **Shadow DOM**: the game's Arabic translator and global styles cannot alter it, and it never
  appears in the game's own text. Bilingual EN/AR by itself; re-renders on language change.
* Entry points: opening sequence signature (in `fx.js`), sidebar "Creator's File" link and seal card, footer
  signature line + Credits, final creator reveal after the finale (separate from the player's achievement).
* Dossier sections (five, written in the first person): 1. Who am I? · 2. The idea behind the game · 3. My relationship
  with data (diagram: Explore ideas · Connect information · Discover patterns · Build experiences → Data Detective) ·
  4. My message through the game · 5. Contact (email: mailto + copy with confirmation; LinkedIn: open link + copy),
  with a small Credits strip at the end of Contact.
* Contact: email `shathaafaisal4@gmail.com` and LinkedIn `https://linkedin.com/in/shatha-faisal-b16a153a4` only. No phone number or WhatsApp.
* The name is shown in Latin script in both languages (no Arabic spelling was provided).
* Verified: the same 1,667-step differential test against the original game — 0 differences (EN, AR, motion on).
