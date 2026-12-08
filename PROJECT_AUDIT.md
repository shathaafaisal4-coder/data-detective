# Data Detective — Project Audit (Phase 1)

Date: 2026-12-08 · Scope: the local working copy `data-detective/` · **No game file was changed during this audit.**

Every statement below is based on reading the actual files or on a test that was actually run.
Items marked *(code reading)* were found in the source but not yet exercised in a browser.

---

## 1. Where things are

| Location | What it is |
|---|---|
| `data-detective-phase1/data-detective/` | **Working copy** (this folder). A git repository with **no commits and no remote**: nothing here can reach GitHub. |
| `data-detective-phase1/data-detective-launch/` | The **published package** (showcase page + `game/` folder + PDFs + `README-DEPLOY.md`). Not a git repository. Its `game/index.html`, `css/premium.css`, `js/fx.js`, `js/creator.js` and `js/record.js` are **byte-identical** (SHA-256) to this working copy. |
| `data-detective-phase1/data-detective-BACKUP-original-2026-12-06/`, `…-BACKUP-before-upgrade-2026-12-06/`, `…-RESTORE-before-audit-2026-12-06/` | Earlier backups. Will not be touched. |
| Production | GitHub Pages. `README-DEPLOY.md` names `https://shathaafaisal4-coder.github.io/data-detective/`. It is a **static host**: there is no server to run code on. |

## 2. Architecture

* **No framework, no bundler, no build step.** The whole game is one HTML file, `index.html` (3,731 lines, 587 KB), with the game's CSS in an inline `<style>` and the game's logic in one inline `<script>`.
* Additive layers, loaded after the game script, in this order:
  `vendor/gsap/gsap.min.js` → `CustomEase` → `vendor/lottie/lottie_light.min.js` → `vendor/tsparticles/…confetti…` → `js/lottie-data.js` → `js/fx.js` → `js/creator.js` → `js/record.js`.
* `css/premium.css` is a presentation layer on top of the game's own CSS.
* npm (`package.json`) is used **only to download libraries**; `npm run vendor` copies browser builds into `vendor/`. All paths are relative and nothing is loaded from the internet, so the game runs from `file://`, offline, and on GitHub Pages.
* The existing layers follow one clear convention, which the new work should follow too:
  **never change game state, datasets, answers or scoring; observe the game by wrapping its global functions**
  (`js/record.js` wraps `start`, `report`, `rstDo`, `tzTr`); render its own UI in isolation
  (`js/creator.js` uses Shadow DOM so the game's Arabic translator cannot alter it).

### Page shell (`index.html:761`)
`aside` (brand "ANALYST HQ", **Cases** list `#nav`, **Headquarters** links: Badges, Case File, My Profile, Tutorial) ·
`header` (Investigation Mode, language switch `#lgb`, rank chip `#xp`) · `main#m` (all game screens are rendered here as HTML strings) ·
`footer` ("Progress is saved on this device only." + Restart) · `#ov` (one shared modal dialog).

### Language system
* Content is authored in English. Arabic is produced at runtime by `ARR`, a large English→Arabic phrase dictionary, applied to every text node by a `MutationObserver` (`tx`, `tw`, `tr2` near `index.html:3706`).
* The active language comes from the URL hash (`#ar` / `#en`), else `localStorage.dd_lang`; `lang()` sets `<html lang dir>`. **The URL hash is reserved for language**, so new views cannot use hash routing.
* Verified in the baseline run: Arabic title "محقق البيانات", `dir=rtl`, Arabic text on the first screen.

## 3. Levels (the real structure)

The code has **10 case files** in `CASES` (`index.html`, "case registry"). The player-facing structure is **8 levels**. Level 01 is made of three cases, and Level 08 is the MASTER level:

| # in code | Label shown (`LB`) | Title (EN / AR from the game's dictionary) | Unlock rule (`isL`) |
|---|---|---|---|
| 0 | LEVEL 01 · CASE 01 | Data Crime Scene / مسرح جريمة البيانات | always open |
| 1 | LEVEL 01 · CASE 02 | The Misleading KPI / المؤشر المضلِّل | Case 01 solved |
| 2 | LEVEL 01 · CASE 03 | The Visualization Trap / فخ التصوير البياني | Case 02 solved |
| 3 | LEVEL 02 · DATA SCOUT | The Hidden Outlier / القيمة الشاذة المخفية | Cases 01–03 solved |
| 4 | LEVEL 03 · CLUE HUNTER | The Case of the Connected Clues / قضية الأدلة المترابطة | Level 02 solved |
| 5 | LEVEL 04 · PATTERN DETECTIVE | The Pattern Behind the Numbers / النمط خلف الأرقام | Level 03 solved |
| 6 | LEVEL 05 · DATA INVESTIGATOR | The Unexpected Drop / الانخفاض غير المتوقع | Level 04 solved |
| 7 | LEVEL 06 · ANALYTICAL AGENT | The Case of the Delayed Operations / قضية العمليات المتأخرة | Level 05 solved |
| 8 | LEVEL 07 · CASE SPECIALIST | The Multiple Cases Incident / حادثة القضايا المتعددة | Level 06 solved |
| 9 | LEVEL 08 · MASTER DATA DETECTIVE | The Truth Behind the Numbers / الحقيقة وراء الأرقام | Level 07 solved |

* `UNLOCK_ALL=false`. The order is strictly linear.
* **Ranks** (`RK`, 8 values) map one-to-one to the 8 levels: Data Rookie → Data Scout → Clue Hunter → Pattern Detective → Data Investigator → Analytical Agent → Case Specialist → Master Data Detective. `rank()` counts Level 01 as complete only when all three cases are solved.
* **Final experience:** after Level 08, if every case is done, `fin9()` plays the finale; `js/record.js` then offers the Detective Credential (PNG) and `js/creator.js` the creator reveal.
* A tutorial (`tut(0)`) runs on the first visit; `fx.js` plays an opening sequence once per browser session.

## 4. Progress storage (current)

All progress is **only in the browser's `localStorage`**. There is no server and no account.

| Key | Written by | Content |
|---|---|---|
| `dd_progress_v1` | game `SAVE()` (`index.html:3719`) | `{v:1, done[10], bd[badge ids], ul, xp, td (tutorial done), ti, seed, t, hist[last 40]}` |
| `dd_record_v1` | `js/record.js` | per-case record `c[n] = {s: score %, e: errors, h: hints, t: seconds, d: timestamp, l: lang, r: runs, dm: skill dims}`, commendations `k`, languages `L`, optional credential name `nm` (≤ 40 chars) |
| `dd_lang` | game | `"ar"` / `"en"` |
| `dd_fb_v1` | game | feedback sent → restart unlocked |
| `dd_sound` | `js/fx.js` | sound on/off |

* `LOAD()` validates strictly. It rejects malformed data and **re-enforces the unlock chain** (a case counts as done only if the one before it is done). This is good defensive code.
* A case is marked done **only inside `report()`**, which runs when a case is closed, never when it is merely opened. This is the right hook for "level completed".
* `SAVE()` is called from `nav()` (on every case start and many answer steps), `c1aw()` and `report()`.

## 5. Scoring (current)

There are **three separate numbers**, and none of them is a ready-made leaderboard score:

1. **`S.xp` (hidden XP).** Added in 4 places: `+20×g` per confirmed decision in the question engine (`sub`, `sub6`), `+30×g` in Case 01, `+15` per finding in the full Case 01 (`g` = 1 / .6 / .3 / .1 depending on attempts). It is saved but **never shown anywhere** (no read site in the game or the layers). *(code reading)* Replaying a solved case ("↻ REPLAY CASE (new data)") adds XP again, so XP grows without limit through replays. **Not suitable as a fair leaderboard score as is.**
2. **Investigation score %, per case.** Each case records skill measures with `pt(skill, gained, max)` into `C.dim` (Accuracy, Observation, Efficiency, Tool Use, Connections, Decision Quality …). The debrief shows them as "INVESTIGATION PERFORMANCE". `js/record.js` turns them into **one 0–100 score per case** (mean of capped ratios) and stores it with errors, hints and time. It is **overwritten on every replay** (last attempt, not best).
3. **Badges.** 12 game badges (`BD`): 7 level badges (sharp, hunter, pattern, investigator, agent, specialist, master) and 5 skill badges (eye, pat, det, fast, conn). `js/record.js` adds 7 separate "commendations".

**Conclusion:** a valid, bounded scoring system does **not** exist yet. Section 3 of `IMPLEMENTATION_PLAN.md` proposes one built only from numbers the game already computes. It needs your approval before it is used.

## 6. Design system (to reuse)

* Palette (`css/premium.css` `:root`): cream `#FFF9EF`, ink `#25213B`, purple `#6C3FC5` (actions/progress), gold `#F2B84B` (achievements), emerald `#16A085` (confirmed), coral `#E85D75` (mistakes), orange `#F28C28` (warnings), periwinkle `#5964E0` (tools). No gradients; faint dot-grid background.
* Shapes: 2 px ink borders, flat offset shadow `0 3px 0 #25213B` (+ soft ambient), radius 12–16 px, pill chips.
* Type (self-hosted in `vendor/fonts/`): **Bebas Neue** (display), **Inter** (Latin UI), **Cairo** (Arabic), **Special Elite** (stamps/typewriter).
* Motion: GSAP with house easing `cubic-bezier(.2,.8,.2,1)`, Lottie (check, burst, magnifier), confetti only at milestones, full `prefers-reduced-motion` support.
* The sidebar is already styled as an **investigation map with a rail** (locked / available / solved / current nodes), and the progress journey should extend that look.
* The game uses emoji as icons throughout. That is existing content and stays; the **new** screens will use a small inline-SVG icon set as requested.

## 7. Baseline test (actually run, 2026-12-08)

Headless Chrome, the current `index.html` from disk, fresh profile. Script: a read-only CDP probe (kept outside the project).

| Check | Desktop 1366×900, EN | Mobile 390×844, AR |
|---|---|---|
| Page errors / console errors / warnings | none | none |
| Failed resource loads | none | none |
| Case entries in the sidebar | 10 | 10 |
| Unlock state on a fresh start | Case 01 open, 9 locked | same |
| `dir` / `lang` | ltr / en | rtl / ar |
| Horizontal overflow | no | no |
| Presentation layer (`DDFX`) loaded | yes | yes |

**Not yet tested:** full play-through of every level, the finale, replay and restart, and accessibility. These are part of Phase 5. `RESOURCES.md` describes an earlier 1,667-action differential test, but that harness is **not in the project**, so its result cannot be re-run here.

## 8. Findings (no fix applied, documentation only)

| # | Finding | Evidence | Impact | Proposed action |
|---|---|---|---|---|
| F1 | `index.html` begins with a stray second document: `<!doctype html><html><head>…<style>…body{font:14px -apple-system…;background:#fff}…</style></head><body>` before the real `<!DOCTYPE html>` (line 1). It looks like a "save page" wrapper. | `index.html:1` | Browsers merge it silently and the real styles override it; the baseline shows no visible problem. Invalid HTML, and the published copy has it too. | Leave it for now. Optional, separately approved clean-up later. |
| F2 | Hidden XP grows on every replay and is never shown. | `sub`, `sub6`, `report`; replay button | Cannot be used for ranking without abuse. | Do not use for ranking (see plan §3). Game code unchanged. |
| F3 | Per-case investigation score is overwritten by the latest replay. | `js/record.js` `R.c[n] = …` | Local record shows last, not best. | The server keeps the **best** score; the local record is unchanged. |
| F4 | `REVIEW_MODE=true`: the one-playthrough lock is bypassed ("temporary testing switch"). | `index.html` near line 3713 | Intentional per the comment. Restart is always allowed. | No change. Restart behaviour with the leaderboard is defined in the plan. |
| F5 | The game is entirely client-side: answers are checked in the browser. | whole game | Any score that is sent to a server **could** be forged by someone using developer tools. This is a structural limit. | Server-side limits (plan §5). The honest limits are documented. |
| F6 | The URL hash is used for language. | `onhashchange` → `lang()` | New views cannot use `#profile`-style routes. | In-game panels + separate `leaderboard.html` with `?query` parameters. |
| F7 | The creator's contact details (email, phone, WhatsApp) are hard-coded in the game and in `creator.js`. | `FC`, `js/creator.js` | Intentional, already public. | No change. Will **not** be copied into the database or logs. |

## 9. External services and credentials

* **None configured.** There is no Supabase project, URL, key, `.env`, or any backend code in the project.
* Tools on this machine: Node 24.18, npm 11.16, Chrome, Edge. **Not installed:** Supabase CLI, Docker, psql.
  Database tests can still run locally with PGlite (Postgres compiled to WebAssembly, an npm package, no Docker). See the plan.
