# Data Detective — Implementation Plan

Date: 2026-12-08 · Status: **approved by the owner on 2026-12-08, built on branch `feature/player-experience`** · Based on `PROJECT_AUDIT.md`

This version records the decisions as approved, and describes what was actually built. The results of every test are in `QA_REPORT.md`.

---

## 0. Approved decisions

| # | Decision | Approved rule |
|---|---|---|
| D1 | **Scoring** | **Detective Points**: each of the 10 case files gives **100 points** the first time it is solved, plus its **best** Investigation Score (0–100). **Maximum 2,000.** Replays never add the 100 again. Exact calculation in §3. |
| D2 | **Progress from before this update** | Local progress is **kept** and the game continues as before. A case solved **before** the player joined counts on the leaderboard **only when it is solved again under the new system**. |
| D3 | **Is a nickname required?** | No. "Play without the leaderboard" stays available, and the game keeps working **locally and offline**. A player can join later from the header. |
| D4 | **Duplicate nicknames** | **Unique.** Look-alike spellings count as the same name, but the folding is kept narrow so valid Arabic names are never blocked (§4). |
| D5 | **Reserved names** | The creator's name (Latin and Arabic), the game's name, and staff words (admin, moderator, support…). Whole-name match only, so names that merely contain these words stay allowed. |
| D6 | **Where the new screens live** | Full-screen panels inside the game (the case in progress is not lost), plus the standalone public page `leaderboard.html`. |
| D7 | **Restart** | "Restart game" still wipes this device's progress. Leaderboard points already earned stay. |
| D8 | **Look and feel** | Professional journey and leaderboard (visual detail, animation, UX) in the Data Detective identity. Points, rank, level and achievements are clearly visible in the profile. |
| D9 | **Working safely** | A full local restore point first, and all work on a separate branch. Nothing is pushed or published without the owner's approval. |

## 1. Working safely (done)

1. **Restore point:** `../data-detective-BACKUP-before-player-experience-2026-12-08`, a complete copy of the project before any change.
2. **Git (local only, no remote):** baseline commit on `main`, then branch **`feature/player-experience`**. Nothing has been pushed anywhere.
3. **Production untouched:** `../data-detective-launch/` (the published package) has not been modified.
4. **Game code byte-identical:** in `index.html` only new `<script>` tags were added after `record.js`. The game's inline `<style>` and `<script>` are unchanged (checked byte for byte), and so are `fx.js`, `creator.js` and `record.js`. No question, answer, level or mechanic was changed.

## 2. Architecture

```
Browser (static site)                                Supabase (hosted Postgres + Auth)
┌──────────────────────────────────────┐            ┌──────────────────────────────────────┐
│ index.html (game, unchanged)         │            │ Auth: anonymous sign-in              │
│   ├─ fx.js / creator.js / record.js  │            │ Tables (RLS on, no table rights):    │
│   └─ NEW player layer                │  HTTPS     │   players · case_progress ·          │
│       js/player/*.js                 │ ─────────▶ │   player_badges                      │
│       css/player-ui.css              │  RPC only  │ Functions (validate everything):     │
│       observes start / report / SAVE │            │   register_player, record_case_*,    │
│       outbox queue (offline-safe)    │            │   record_badges, get_leaderboard,    │
│ leaderboard.html (public, read-only) │            │   get_*_profile, delete_my_data …    │
└──────────────────────────────────────┘            └──────────────────────────────────────┘
```

* The browser holds only the **publishable (public) key**. All rules run inside the database. No secret or service-role key is used anywhere in the project.
* **Library:** `@supabase/supabase-js` 2.120.0, copied to `vendor/supabase/` by `npm run vendor` (served from the site, not a CDN).
* **When not configured, or offline,** the player layer stays out of the way. The game plays exactly as before, and the Journey and Profile work from local progress.

### Files

| File | Purpose |
|---|---|
| `js/player/config.js` | Project URL + publishable key. Empty means the leaderboard is off. |
| `js/player/rules.js` | Pure rules shared by the browser and the tests: levels, unlock chain, points, Investigation Score, nickname validation and folding. |
| `js/player/isolate.js` | Keeps the Supabase library from consuming the game's random numbers (§6). |
| `js/player/core.js` | Supabase client, anonymous session, nickname check, join / rename / delete, **outbox**, leaderboard and profile reads. |
| `js/player/hooks.js` | Observes the game: wraps `start`, `report`, `SAVE`, `rstDo` the way `record.js` does. It never writes game state. |
| `js/player/views.js` | Entry, Journey, Leaderboard, Profile, public profile, rules dialog, toasts, header chip, sidebar links. Rendered in Shadow DOM. |
| `css/player-ui.css` | All styles for the new screens. |
| `leaderboard.html` | Public leaderboard page (Arabic by default); `?player=<nickname>` opens a public profile. |
| `supabase/migrations/20261208000000_player_experience.sql` | Schema, constraints, indexes, RLS, functions, privileges. |
| `tests/unit/`, `tests/db/`, `tests/browser/`, `tests/live/`, `tests/support/` | Tests (see `QA_REPORT.md`). |
| `index.html` | **Only** new `<script>` tags. |
| `package.json` | `@supabase/supabase-js` (runtime); `@electric-sql/pglite` (tests only); test scripts. |

## 3. Scoring: Detective Points (exact calculation)

### 3.1 Investigation Score of one play (0–100)
The game already measures skills inside every case: `C.dim` holds, for each skill, **points gained** `g` and **points possible** `m`. The score is the same formula `js/record.js` already shows the player:

> **Investigation Score = round( average over the case's skills of min(1, g ÷ m) × 100 )**

* Each skill counts equally. A skill can count at most 100 %.
* Skills with `m = 0` are ignored. If a case has no skill measures, its score is empty and counts as 0 quality points.
* Example: three skills at 2/2, 1/2, 0/1 → (1 + 0.5 + 0) ÷ 3 = 0.5 → **50**.

### 3.2 Points of one case file
> **case points = 100 (completion) + best Investigation Score of that case**

* **Completion (100)** is given once, the first time the case is solved after joining.
* **Quality (0–100)** is the **best** score ever sent for that case, **not the last one**. The database keeps `best_quality = greatest(old best, new score)`, so a weaker replay never lowers it and a stronger replay raises it.
* A replay therefore adds **0** points unless it beats the best score, and then it adds only the difference.

### 3.3 Total
> **points = Σ over the solved case files (100 + best score)** · maximum 10 × 200 = **2,000**

| Example | Points |
|---|---|
| Case 01 solved with score 80 | 100 + 80 = **180** |
| + Case 02 with 100 and Case 03 with 100 | 180 + 200 + 200 = **580** |
| Case 01 replayed with 70 | still **580** (best stays 80) |
| Case 01 replayed with 95 | **595** (+15) |
| All 10 cases with 100 | **2,000** |

* **Badges** are shown as achievements and give **no points**. Hidden XP (`S.xp`) is not used.
* The total is recomputed **by the database** from `case_progress` on every completion. The browser never sends points.

### 3.4 Ranking (computed by the database on every read, never stored)
1. more points; 2. more case files solved; 3. **earlier** time the player reached that total (server clock).

Players equal on all three share the same rank. A player appears on the board after their first case solved with a nickname.

### 3.5 Progress from before joining (D2)
Cases solved before joining stay solved in the game and on the Journey, marked "Solved before you joined". They give **no points** until they are solved again with the nickname. Because the database checks the game's unlock order against **its own** records, points are earned in level order: a player who joined with Cases 01–05 solved replays Case 01 first, then Case 02, and so on. The Journey explains this on each case.

### 3.6 Level figures on the screens
* *Completed levels* = levels whose cases are all solved (Level 01 = Cases 01–03; Levels 02–08 = one case each), out of 8.
* *Current level* = level of the first unsolved case that is unlocked.
* *Highest level reached* = highest level with at least one solved case.
* *Progress %* = cases solved ÷ 10.

## 4. Guest identity

**Flow:** open the game → opening sequence (unchanged) → **entry card** (nickname, live availability check, privacy checkbox, "Start investigating", quiet "Play without the leaderboard") → anonymous sign-in → the game, unchanged.

* **No** email, password, phone or real name. The internal id is never shown or sent to other players.
* **Nickname rules (same code path in browser and database, tested on the same vectors):** Unicode NFKC, spaces tidied; 3–20 characters; Arabic or Latin letters, digits (Arabic or Western), single separators (space `_` `.` `-`), not at the start or end; at least one letter.
* **Uniqueness folds only look-alikes:** upper/lower case; Arabic diacritics and tatweel; أ إ آ ٱ → ا; ى → ي; ة → ه; Persian ی/ک; Arabic digits → Western digits; the four separators count as one. Everything else stays distinct (ؤ and ئ, different letters, `Najm7` vs `Najm_7`). If a name is taken, free variants are suggested.
* **Rename:** from the profile, at most once per 24 hours. **Delete my data:** removes nickname, progress and badges from the database. The game's local progress stays.
* **Honest limit, shown on the entry card and the profile:** the identity lives in this browser. Clearing browser data or changing device loses it. A later upgrade (linking an email or Google account to the same anonymous user) needs no schema change.
* **Abuse protection:** Supabase rate-limits anonymous sign-ins per IP. CAPTCHA (Cloudflare Turnstile) is an optional step before a large public launch (`SUPABASE_SETUP.md`).

## 5. Database (summary; full reference in `DATABASE_SCHEMA.md`)

* Three tables: `players`, `case_progress`, `player_badges`. **RLS enabled, no policies, and every table privilege revoked** from `anon` and `authenticated`, so browsers cannot read or write any table directly.
* Every action goes through `SECURITY DEFINER` functions with an empty `search_path`. They take the player from the session (`auth.uid()`), never from a parameter.
* `record_case_complete(case, quality, event_id)` checks: case 0–9; quality 0–100 or empty; the game's **unlock order** against the server's own records; **one completion per 20 seconds** per player; the **same event sent twice counts once**. Then it recomputes points in the same transaction.
* `record_badges` accepts a badge only when its related case is solved on the server.
* **Rank is never stored.** Public reads return nickname, points, levels, cases and badges, never ids.
* **Honest limit of anti-cheat:** answers are checked inside the browser (changing that would mean rewriting the game, which is not allowed). A determined person with developer tools could report a case as solved without solving it. The database still guarantees the order of levels, at most 200 points per case and 2,000 in total, no double points, no editing of other players, and no access to private data.

## 6. Game integration

* **Hooks (observe only):** `start(n)` → case started. `report()` → case completed + Investigation Score (once per play). `SAVE()` → new badges. `rstDo()` → resets the badge counter only.
* **Order:** the case is always sent before the badges it unlocked.
* **Outbox (`dd_sync_v1`):** each event is saved locally with a unique id, sent in order, and removed only after the database confirms. If offline, it is sent when the network returns or on the next visit. Sending twice is harmless.
  * Every server call has a 15-second limit; a stalled connection becomes a retry, never a frozen queue.
  * A case solved again while an earlier solve of it is still waiting is merged into one event with the better score (never into an event already sent once).
  * An expired session that cannot be checked (offline, server unreachable) never signs the player out; only a definite "no session" does.
* **Random numbers:** the game uses `Math.random` for its own sequences. The Supabase library also calls it while loading, which would shift the game's sequence. `isolate.js` gives the library its own generator during loading and `core.js` restores the game's, so the game sees exactly the same numbers as before. The differential regression test proves this (QA report).
* **Navigation added:** a nickname chip in the header (Journey · Leaderboard · Profile) and links in the sidebar. All existing links stay.

## 7. Screens

Visual language from the game: cream paper, ink borders, flat offset shadows, purple for progress, gold for achievements, emerald for solved, Bebas Neue / Cairo type, "stamp" details, inline SVG icons. Arabic RTL first, English equal. Animations respect "reduce motion".

1. **Entry:** case-file card, live nickname check with reasons and suggestions, privacy checkbox, loading / taken / offline / error states.
2. **Journey:** progress ring, rank, points and levels; a winding evidence-string path through 8 level stations (solved / current / next / locked); each case row shows its points or why it is pending; "Continue" / "Replay" open the case in the game.
3. **Leaderboard:** podium for the top three, "your position" strip, the full ranked list with **Load more** (25 per page), search that keeps the global rank, public profile on click, rules dialog explaining the calculation, loading / empty / offline / error states.
4. **Profile:** nickname, global rank of N, points of 2,000, completed / current / highest level, progress, badges (earned and locked), best score per case, last activity, rename, delete, identity notice.

Accessibility: keyboard navigation (including the header menu with arrow keys and Escape), visible focus, `aria-live` status messages, the game behind the panel is made `inert`, layouts checked at 390 / 768 / 1366 px.

## 8. Testing (results in `QA_REPORT.md`, only what actually ran)

| Layer | How |
|---|---|
| Unit | `tests/unit/rules.test.mjs`: rules, plus cross-checks against the game's own `isL`, level labels, badge table and `record.js` formula. |
| Database + security | `tests/db/db.test.mjs`: the real migration on **PGlite** (Postgres in WebAssembly) with a stand-in for Supabase's `auth` schema and default privileges. |
| Browser end-to-end | `tests/browser/e2e.test.mjs`: installed Chrome via the DevTools protocol, against a local stand-in for Supabase that runs the real migration. |
| Game regression | `tests/browser/regression.mjs`: original published game vs new build, same seed, same actions, full state compared after every action. |
| Live security | `tests/live/rls-live.mjs`: attacks on the **real** project with only the public key. Runs after the project exists, with the owner's approval. |

**Production never receives test players** except the two throw-away players of the live check, whose data is deleted at the end.

## 9. Remaining steps

| Step | Needs from the owner |
|---|---|
| Create the Supabase project, enable anonymous sign-in, run the migration, put the URL + publishable key in `config.js` (`SUPABASE_SETUP.md`) | A Supabase account. Guided one step at a time. No secret key is ever pasted into a file. |
| Run the live security check | Approval to run it |
| Publish | Explicit approval (`DEPLOYMENT_GUIDE.md`) |

**Supabase free plan:** projects pause after about a week without activity and are resumed from the dashboard. While paused, the game still works and the leaderboard shows an offline state.
