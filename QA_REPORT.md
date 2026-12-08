# Data Detective — QA Report

This report lists **only tests that were actually run**, with their real results. Anything not run is listed under "Not tested yet" and is **not** counted as passed.

---

## Run 2 — Player experience build (2026-12-08, branch `feature/player-experience`)

**Environment:** Windows 11, Node 24, installed Google Chrome (headless) driven through the DevTools protocol (`tests/support/cdp.mjs`).
**Important:** no real Supabase project exists yet. Every database result below comes from the **real migration** running on **PGlite** (Postgres compiled to WebAssembly), with a local stand-in for Supabase's `auth` schema, roles and default privileges. The browser tests talk to a local stand-in server (`tests/support/mock-supabase.mjs`) that executes the same migration. **This is not a claim that Supabase is connected or that the leaderboard is live.**

### Summary

| Suite | Command | Result |
|---|---|---|
| Unit (rules + cross-checks against the game's own code) | `npm run test:unit` | **9 / 9 passed** |
| Database and security (PGlite) | `npm run test:db` | **17 / 17 passed** |
| Browser end-to-end | `npm run test:e2e` | **14 / 14 passed** |
| Game regression, original vs new (random walks) | `npm run test:regression` | **28 / 28 passed** |
| Game regression, original vs new (completion sweeps) | same command | **4 / 4 passed** |
| Live security on the real Supabase project | `npm run test:live -- --yes` | **36 / 36 passed** (2026-12-08, owner-approved) |

### 1. Unit tests: `tests/unit/rules.test.mjs`
* The unlock chain equals the game's own `isL()`, evaluated from `index.html`, in every progress state the game can be in.
* The level grouping equals the game's level labels (`LB`). The badge ids are exactly the game's `BD` table.
* `record.js` still uses the Investigation Score formula that `rules.quality()` mirrors (the test fails if `record.js` changes).
* Scoring examples: 180, 580, quality capped at 100, null quality = 0, maximum 2,000.
* Level figures for fresh / mid / 9-of-10 / complete progress.
* Nicknames: valid Arabic and Latin names accepted as typed; every rejection reason; look-alike folding (أحمد = احمد, ليلى = ليلي, فاطمة = فاطمه, Najm 7 = Najm_7) while real differences stay distinct (Najm7 ≠ Najm_7, سؤال ≠ سءال).

### 2. Database and security: `tests/db/db.test.mjs` (17)
* Browser code (JS) and database (SQL) agree on about 60 shared nickname vectors.
* Visitors and players cannot select, insert, update or delete any table directly. Internal `dd_*` helpers cannot be called. A visitor cannot register or record cases.
* Registration, taken names (also folded), 24-hour rename rule.
* Scoring: 100 + best score; replay adds nothing; a better replay raises only the difference; impossible scores, bad case numbers and locked cases refused; same event counted once; 20-second rate limit; maximum 2,000.
* Badges only when their case is completed on the server.
* Two players cannot affect each other.
* Leaderboard: ranks and tie-breaks, search keeps the global rank, no ids returned, pagination over 62 players, `is_me` correct for visitors.
* `delete_my_data` removes the player and their rows.

### 3. Browser end-to-end: `tests/browser/e2e.test.mjs` (14)
1. **Leaderboard not configured:** the game runs as before; Journey and Profile work from local progress; the board says it is being set up; English and Arabic (RTL).
2. **Entry:** appears after the opening; live validation; privacy checkbox; join as a guest.
3. **Taken nickname** (also with folded letters): refused with free suggestions (Arabic, 390 px).
4. **Real play:** Case 02 solved through the game's own functions gives 100 + score; replaying adds nothing; the server records 2 completions.
5. **Offline:** a solve made without network waits in the outbox, survives a reload, and is sent when back online.
6. **Leaderboard:** podium, "your position", search keeps the global rank (#2), public profile, Escape closes, paging 22 / 47 / 58.
7. **Profile:** values match the server; rename refused when taken, accepted, then refused as "too soon".
8. **Session** survives a reload; the header menu works with the keyboard.
9. **Pre-join progress:** cases solved before joining stay solved, earn 0 points, are marked "Solved before you joined"; Level 02 stays locked on the server until Level 01 is replayed.
10. **Delete my data:** the player leaves the board; local game progress stays.
11. **Public page** `leaderboard.html`: Arabic by default, English; 1366 / 768 / 390 px; the game's panels at 390 and 768 px; no horizontal overflow.
12. **Secret key safety net:** an `sb_secret_…` key or a `service_role` JWT in `config.js` is refused (leaderboard off, game runs); a publishable key is accepted.
13. **Next day, Supabase unreachable:** expired session + unreachable server at page load → the player stays signed in and the waiting solve is kept, then recorded (190 + 100 + score) when the server is back. *This test failed against the previous code (it signed the player out and dropped the waiting solve). The bug was fixed (see §6).*
14. **Same case solved twice while unreachable:** one waiting completion with the better score; correct total afterwards.

No page errors in any test. Screenshots are in `tests/output/` and were reviewed visually.

### 4. Game regression: `tests/browser/regression.mjs`
The **original published game** (`data-detective-launch/game`, unchanged) and the **new build** are run side by side in two browsers. Both get the same seeded `Math.random`, and the same action is applied to both. After **every** step the following are compared: `S` and `C` (the whole game state), the main panel, the case list, the XP bar, the modal and feedback text, `rank()`, the saved progress (`dd_progress_v1`), the URL hash, title, language and direction, and the list of actions on offer.

**Random walks (28 runs × 120 actions = 3,360 compared steps, all identical):**
* Every level as the starting point (cases before it already solved), plus "everything solved": **English with the leaderboard off** (11 runs) and **Arabic as a joined player** (11 runs). A sample of English-joined and Arabic-off (6 runs).
* 70 % of moves are "guided" (the correct answer or the main button), 30 % random (any visible control, including wrong answers, the sidebar, language switch, the record, restart).
* A full page reload in the middle of every run.
* Joined runs: at the end, every queued event reached the database, the player kept their session, and the server figures were valid.
* **Honest limit:** the walks solved Cases 01–03 for real. From Level 02 on, each case is an interactive investigation (sorting, scouting, tools). The walks explored those screens and compared them step by step, but did not finish them. That is why the sweeps below exist.

**Completion sweeps (4 runs: EN/AR × leaderboard off/joined):** every case, Case 01 → MASTER, opened with `start(n)` + `next()` and closed with the game's own `report()`, identical after each case, up to the final "GAME COMPLETE · MASTER DATA DETECTIVE" screen. Closing a case needs these inputs, identical in both builds:
* **Case 01:** its clue lists are empty (normally they are filled by the clue hunt, which the walks play for real).
* **Case 09:** a decision in each sub-case through the game's own `l7y()`.
* **MASTER case:** the supported action with two valid pieces of evidence, through the game's own `l8dc()`.

In joined mode the server total equalled exactly Σ(100 + Investigation Score) over the 10 cases, with 8 levels complete.

**Two values are compared differently, on purpose:**
* Panel text is compared by **content** (`textContent`), because `fx.js` fades content in with GSAP and the two browsers are never at the same animation frame. The player layer adds no CSS to the game page (its styles live in Shadow DOM), so it cannot change visibility there.
* The **real seconds spent on a case** shown by `record.js` (wall clock) are masked. All other times, including the game's own clocks, are compared.

**Static checks:** `index.html` differs from the published file by **one line** (the added `<script>` tags). `js/fx.js`, `js/creator.js` and `js/record.js` are byte-identical to the published copies.

### 5. Other checks that ran
* **Live security script, dry run:** `tests/live/rls-live.mjs` was run against the local stand-in server: 36/36. This only proves the script works. The stand-in does not implement direct table URLs, so the "cannot read tables directly" lines are only meaningful against the real project.
* **Release staging:** `scripts/stage-release.mjs` built a release copy in a scratch folder. It refused to write into the published package, the project, or an existing folder. The staged game, `leaderboard.html` and the showcase opened from disk (`file://`) with no errors and no failed loads. The published package was not modified.

### 5b. Real Supabase project (2026-12-08)
* The owner created the project, enabled anonymous sign-ins and ran the migration once in the SQL editor. A second accidental run stopped at its first statement (`relation "players" already exists`) and changed nothing.
* A read-only check of the catalog matched the migration exactly: 3 tables, RLS on 3, 20 functions, 0 table rights for browser roles, 3 visitor functions, 11 player functions.
* The URL and the **publishable** key are in `js/player/config.js`. No secret key was used or requested.
* A read-only first contact as a visitor: the leaderboard was readable (empty), the nickname check worked, and a direct read of `players` was refused (`42501 permission denied`).
* **Live security check, 36 / 36:** visitors and players cannot read, insert, update or delete any table directly; internal helpers cannot be called; impossible scores, unknown cases and locked cases were refused; 100 + 80 = 180 points; the same event counted once; the 20-second limit held; badges without their case were ignored; the public profile shows no id; one player cannot affect another; search returns `is_me = false` for a visitor. Both throw-away players' data was deleted afterwards, and the public leaderboard was empty again. Their anonymous sign-ins remain in Authentication → Users, with no data.

### 6. Problems found by these tests and fixed
| Problem | Found by | Fix |
|---|---|---|
| Expired session + server unreachable at page load signed the player out and **deleted their waiting solves** | new e2e test 13 (failed against the old code) | "no session" (definitive) is now distinguished from "could not check" (error/timeout); only the first signs out |
| A stalled request could freeze the outbox | regression runs (joined) | every server call has a 15-second limit and is retried later; safe because each solve carries an event id |
| Replaying a case while offline queued one completion per replay (slow to sync, one per 20 s) | regression runs | waiting completions of the same case are merged, keeping the better score (never merged into an event already sent) |
| Duplicate "case opened" events | regression runs | at most one waiting per case |
| An empty red error box on the entry card | screenshot review | `[hidden]` now always hides inside the panels |
| Mobile header wrapped badly; brand text wrapped on the public page | screenshot review | two-row header on phones; brand text hidden under 460 px |
| Gold focus ring around the page title when a panel opens | screenshot review | removed for the programmatic title focus only |
| Closing a panel reset the page's scroll lock to empty instead of the previous value | code review | previous value restored |

### 7. Not tested yet
* **The game in a browser against the real project:** joining, solving a case and seeing it on the leaderboard has not been tried on the real project yet (only against the local stand-in). The site with this update is **not published**.
* **Real phones and tablets:** layouts were checked with Chrome's device emulation (390 / 768 / 1366 px), not on physical devices or Safari.
* **Screen readers:** keyboard navigation, focus and `aria-live` regions were tested; no screen reader (NVDA / VoiceOver) session was run.
* **CAPTCHA:** not supported by the code yet (`SUPABASE_SETUP.md` says not to enable it).
* **Load:** no load test (many simultaneous players).

---

## Run 1 — Baseline of the current game (2026-12-08, before any change)

**Build:** working copy `index.html` (SHA-256 `1c2cb510b38a…`, identical to the published `data-detective-launch/game/index.html`)
**Tool:** headless Google Chrome via the DevTools protocol, fresh browser profile, page opened from disk (`file://`).

| Check | Desktop 1366×900 · English | Mobile 390×844 · Arabic (`#ar`) |
|---|---|---|
| Page exceptions | 0 | 0 |
| Console errors / warnings | 0 | 0 |
| Failed resource loads (fonts, libraries, Lottie) | 0 | 0 |
| Sidebar case entries | 10 ✅ | 10 ✅ |
| Fresh unlock state | Case 01 open, others locked ✅ | same ✅ |
| Initial state | done = 0×10, xp 0, rank DATA ROOKIE ✅ | same ✅ |
| Document direction / language | ltr / en ✅ | rtl / ar ✅ |
| Title | DATA DETECTIVE | محقق البيانات ✅ |
| Horizontal overflow | none ✅ | none ✅ |
| Presentation layer (`DDFX`) | loaded ✅ | loaded ✅ |
| Local storage keys after start-up | `dd_progress_v1`, `dd_record_v1`, `dd_lang` | same |

**Result: PASS.**
