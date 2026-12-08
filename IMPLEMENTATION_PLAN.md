# Data Detective — Implementation Plan

Date: 2026-12-08 · Status: **proposal, waiting for the owner's approval** · Based on `PROJECT_AUDIT.md`

---

## 0. Decisions that need your approval

Each decision has a recommendation. Approving the plan means approving the recommendations, and you can change any single one.

| # | Decision | Recommendation | Alternative |
|---|---|---|---|
| D1 | **Scoring model** (§3) | **Detective Points**: each of the 10 case files gives 100 points when first solved, plus up to 100 for its best Investigation Score. Maximum 2,000. | Weight by level so each of the 8 levels is worth the same (Level 01's three cases share one level's points). |
| D2 | **Players who already played before this update** (their progress exists only in their browser) | Their local progress stays and the game continues normally. Cases solved **before** they join count on the journey but earn **no leaderboard points**, because no verified record of them exists. A short notice explains this, and replaying a case earns its points. | Import old local progress as points (not verifiable, so not recommended). |
| D3 | **Is a nickname mandatory to play?** | No. The entry screen offers **"Start investigating"** (with nickname) and a quiet **"Play without the leaderboard"** link. The game keeps working offline and from a downloaded copy. Players can join later from the header. | Mandatory nickname (breaks offline play and the downloadable copy). |
| D4 | **Duplicate nicknames** | **Unique** nicknames, case-insensitive, with Arabic look-alike letters normalised (أ/إ/آ→ا, ة→ه, ى→ي, no diacritics or tatweel), so nobody can pose as another player. A live check suggests free variants. | Allow duplicates with a visible tag such as `Sara #4821`. |
| D5 | **Reserved names** | Reserve the creator's name (Latin and Arabic spellings) and words such as admin / moderator / Data Detective, so that no player can impersonate them. | No reserved names. |
| D6 | **Where the new screens live** | Inside the game as full-screen panels (no page change, the current case is not lost), **plus** one standalone public page `leaderboard.html` that can be shared as a link. | Separate HTML pages for everything (leaving the game loses the case in progress). |
| D7 | **Restart** | "Restart game" still wipes progress on this device as today. Leaderboard points already earned **stay** (replays never add points twice). | Restart also deletes the leaderboard record. |

## 1. Working safely

1. **Production is never touched.** `data-detective-launch/` (the published package) and the three backup folders stay read-only. Nothing is pushed or deployed without your explicit approval.
2. This folder has no commits yet. With your approval I will:
   * make one **local** commit of the current, untouched state on `main` (the baseline, so every later change can be compared or undone), and
   * create the branch **`feature/player-experience`**. All work happens there.
   There is no remote, so nothing leaves your computer.
3. **Game code stays byte-identical.** As in Phases 2 and 3, `index.html` only gets new `<link>`/`<script>` tags at the end. The inline game `<style>` and `<script>` are not edited. If a real bug fix inside the game is ever needed, it is documented first and done as the smallest possible change.

## 2. Architecture overview

```
Browser (GitHub Pages, static)                       Supabase (hosted Postgres + Auth)
┌──────────────────────────────────────┐            ┌──────────────────────────────────────┐
│ index.html (game, unchanged)         │            │ Auth: anonymous sign-in              │
│   ├─ fx.js / creator.js / record.js  │            │ Tables (RLS on, no direct writes):   │
│   └─ NEW player layer                │  HTTPS     │   players · case_progress ·          │
│       js/player/*.js  css/player.css │ ─────────▶ │   player_badges                      │
│       observes start / report / SAVE │  RPC only  │ Functions (validate everything):     │
│       outbox queue (offline-safe)    │            │   register_player, record_case_start,│
│ leaderboard.html (public, read-only) │            │   record_case_complete, record_badge,│
└──────────────────────────────────────┘            │   get_leaderboard, get_profile …     │
                                                     └──────────────────────────────────────┘
```

* **Supabase** fits because the site is static: the browser talks to Supabase directly, and all rules run **inside the database** (Postgres functions + Row Level Security). No server of our own is needed.
* The browser only ever has the **public "publishable/anon" key**. That key is designed to be public, and the database rules decide what it may do. The service-role key is never used in the browser and never committed.
* **Library:** `@supabase/supabase-js` (pinned version) copied into `vendor/supabase/` by the existing `npm run vendor` script, the same way as GSAP. It is the only new runtime dependency.
* **Without configuration or network,** the new layer switches itself off and the game behaves exactly as today.

### New and changed files

| File | Purpose |
|---|---|
| `js/player/config.js` | Supabase project URL + publishable key (both public by design). Empty means the online features are off. |
| `js/player/core.js` | Supabase client, anonymous session, nickname validation, RPC calls, **outbox** (offline queue), bilingual strings, SVG icons |
| `js/player/hooks.js` | Observes the game: wraps `start`, `report`, `SAVE`, `lang` (as `record.js` does) and never changes game state |
| `js/player/views.js` | Entry screen, Journey, Leaderboard, Profile, rendered in Shadow DOM (protected from the game's translator, as `creator.js` is) |
| `css/player.css` | Styles for the header chip and sidebar links (outside the Shadow DOM) |
| `leaderboard.html` | Standalone public leaderboard and public profile (`?player=<nickname>`) |
| `supabase/migrations/0001_player_experience.sql` | Schema, constraints, indexes, RLS, functions |
| `tests/db/*.test.mjs` | Database and security tests (run locally on PGlite) |
| `tests/live/rls-live.mjs` | The same attacks against your real Supabase project, using only the public key |
| `tests/browser/*.mjs` | Browser tests with installed Chrome (`playwright-core`, no browser download) |
| `index.html` | **Only** new `<link>`/`<script>` tags at the end |
| `package.json` | Adds `@supabase/supabase-js`, plus dev-only `@electric-sql/pglite` and `playwright-core`; adds `test` scripts |

## 3. Scoring model: Detective Points (proposal, D1)

A valid leaderboard score does not exist yet (audit §5): hidden XP grows on every replay, and the per-case score is overwritten by the last attempt. The proposal uses **only numbers the game already computes**, and changes nothing in the game:

* **Completion: 100 points** the first time a case file is solved. Solving it again never adds completion points.
* **Quality: up to 100 points** = the **best** Investigation Score (0–100 %) recorded for that case, computed from the game's own skill measures (`C.dim`) with the same formula as `js/record.js`. Replaying can raise the best score, never lower it.
* **Maximum:** 10 case files × 200 = **2,000 points**.
* **Badges** are shown as achievements and **give no points**, because they are mostly decided by the browser and must not inflate the score.
* **Hidden XP** (`S.xp`) is not used.
* **No historical scores are invented.** Points start from the first case completed after the player joins (see D2).

**Ranking (computed only in the database):**
1. Higher total points
2. More completed case files
3. Earlier time at which the player reached that total (server clock)

Players with equal values on all three share the same rank. **Eligible for the leaderboard:** at least one case file completed with the player's nickname.

**Derived values used on the screens:**
* *Completed levels* = number of the 8 levels fully done (Level 01 counts when all three cases are done, the same rule as the game's `rank()`).
* *Current level* = the level of the first unsolved, unlocked case.
* *Highest level reached* = the highest level with at least one case solved.
* *Progress %* = case files solved ÷ 10.

## 4. Guest identity

**Flow:** open game → opening sequence (unchanged) → **entry card**: nickname field, live "available" check, one-line privacy notice with a checkbox, "Start investigating" → anonymous sign-in → tutorial (unchanged) → game.

* **No** email, password, phone or real name. Supabase Anonymous Sign-In creates an internal user id, and the player only ever sees their nickname.
* **Nickname rules:** 3–20 characters after trimming. Allowed: Arabic and Latin letters, digits, single spaces, `_ - .`. Unicode normalisation (NFKC). Invisible and direction-control characters, links and `@` are rejected. Checked in the browser for instant feedback and **again in the database**, which is the check that counts.
* **Uniqueness and impersonation:** D4 + D5. The internal id is never sent to other players: public screens use the nickname only.
* **Session:** kept by Supabase in this browser, so it survives reloads. "Restart game" does not sign out.
* **Honest limits (shown in the entry card and the profile):** "Your detective identity lives in this browser. If you clear browser data, use private mode, or switch device, it cannot be recovered."
* **Future upgrade path (not built now):** Supabase can later link an anonymous user to an email or Google sign-in while **keeping the same id and all progress**. The schema needs no change for this.
* **Rename:** possible from the profile, at most once per 24 hours, with the same rules.
* **Delete my data:** a button in the profile removes the player's nickname, progress and badges from the database (function `delete_my_data`).
* **Abuse protection:** Supabase rate-limits anonymous sign-ins per IP by default. CAPTCHA (Cloudflare Turnstile, free) is recommended before a public launch. It is an optional step that needs your own Turnstile account.

## 5. Database design (Supabase / Postgres)

### Tables
| Table | Key columns | Notes |
|---|---|---|
| `players` | `id` (= auth user id, PK, FK → `auth.users` on delete cascade), `nickname`, `nickname_key` (normalised, **unique**), `created_at`, `last_active_at`, `renamed_at`, `points`, `cases_done`, `points_reached_at` | `points`/`cases_done` are maintained **only by database functions** (never by the browser), so the leaderboard query is fast. Index on `(points desc, cases_done desc, points_reached_at asc)`. |
| `case_progress` | PK `(player_id, case_index)`, `case_index` 0–9 (check), `started_at`, `first_completed_at`, `best_quality` 0–100 (check), `completions`, `last_completed_at` | One row per player per case, which makes duplicates impossible. |
| `player_badges` | PK `(player_id, badge_id)`, `badge_id` limited to the game's 12 ids, `earned_at` | Duplicates are impossible. |

### Security model (non-negotiable)
* **RLS enabled on every table.** The browser roles (`anon`, `authenticated`) get **no** `INSERT`/`UPDATE`/`DELETE` rights on any table, and **no** direct `SELECT` on other players' rows.
* **All writes go through `SECURITY DEFINER` functions** that read the caller's id from the session (`auth.uid()`), never from a parameter. So a player can only ever write their own record. Each function has a fixed `search_path`.
* `record_case_complete(case_index, quality)` checks:
  * the case index is 0–9 and quality is an integer 0–100;
  * **the game's unlock rule:** every prerequisite case is already completed on the server (the same chain as `isL`);
  * a server-recorded start exists for that case;
  * **rate limit:** at most one completion per 30 seconds per player (server clock). The offline queue simply retries later;
  * completion points are given only once, and quality keeps the best value;
  * then it recomputes `points`, `cases_done` and `points_reached_at` in the same transaction.
* `record_badge(badge_id)`: valid id, and its related case already completed (for example `master` requires Level 08). Duplicates are ignored.
* **Rank is never stored.** It is calculated by `get_leaderboard` every time, so nobody can set it.
* Public read functions return **only** nickname, points, levels, cases and badge count: no ids and no timestamps beyond "last active".
* Nothing reads `auth.*` tables except through `auth.uid()`.

### Read functions
* `get_leaderboard(limit ≤ 50, offset, search)` → global rank, nickname, points, highest level, completed levels, badge count, `is_me`. Rank is computed **before** search filtering, so a searched player shows their true global rank.
* `get_my_standing()` → my rank and row (for "your position" even when you are on page 40).
* `get_public_profile(nickname)` / `get_my_profile()`.

### Honest limit of anti-cheat
The game checks answers inside the browser, and changing that would mean rewriting the game, which is not allowed. So a determined person using developer tools **could** send a "case solved" message for a case they did not really solve. What the database **does guarantee**:
* nobody can edit, rename or delete another player;
* nobody can exceed 200 points per case or 2,000 in total, skip the level order, get points twice, or set their own rank;
* nobody can read private or authentication data.
This limit will be written plainly in `DATABASE_SCHEMA.md`.

## 6. Game integration and syncing

* **Hooks (observe only):** `start(n)` → *case started*. `report()` → *case completed* + quality score from `C.dim`. `SAVE()` → new badges (compare before/after). `lang()` → re-render the new screens in the right language.
* **Source of truth for play:** the browser's saved progress, exactly as today, so gameplay never waits for the network. The database mirrors it for the leaderboard.
* **Outbox:** every event is first saved locally (`dd_sync_v1`) with a unique id, then sent in order. It is removed only after the database confirms. If the network fails, it retries with back-off and on the next visit. Nothing is silently lost, and repeated sending is harmless because the functions are idempotent.
* **Sync status** is visible on the Journey (for example "Saved to the leaderboard" or "Waiting to sync").
* **Navigation added:** a nickname chip in the header (opens a small menu: Profile · Journey · Leaderboard) and two new sidebar links under *Headquarters* (Journey, Leaderboard). Existing links (Badges, Case File, My Profile, Tutorial) all stay.

## 7. Screens and design

Visual language reused from the game (audit §6): cream paper, ink borders, flat offset shadows, purple for progress, gold for achievements, emerald for solved, Bebas Neue display type, Special Elite "stamp" details, Cairo for Arabic. No gradients, no glows. A small inline-SVG icon set replaces emoji on the new screens. **Arabic RTL first**, English LTR equal. A preview of all four screens is in `design/mockups.html`, which uses sample data clearly marked as **mockup only**.

1. **Entry (guest)**: a single "case file" card: stamp "NEW DETECTIVE", nickname field with live availability, a short privacy note (what is stored, that it stays anonymous, the device limit), the primary button, and the quiet "play without leaderboard" link. Loading, taken name, offline and error states.
2. **Journey (top priority)**: a vertical winding "evidence string" path down the case board. There are **8 level stations**, and Level 01 opens into its three cases. States: *solved* (emerald pin + stamp + points earned), *current* (purple, larger, pulsing ring respecting reduced motion, "Continue" button), *next* (outlined), *locked* (dashed, padlock, the game's own unlock hint). The rank title is earned at each station. The top shows a progress meter (x/10 cases, %), the current rank, and one short motivating line. Buttons: **Continue from Level N**, **Back to the game**.
3. **Leaderboard (top priority)**: podium for the top three (gold, silver, bronze tiers, with no gradients); a **"Your position"** strip that is always visible; the full ranked list (rank, nickname, points, highest level, completed levels, badges); search by nickname; **Load more** (25 per page); click a row to open the public profile. Loading skeleton, empty ("no detectives yet: be the first"), offline and error states. Mobile: rows collapse into two lines, and the podium becomes compact.
4. **Profile**: nickname, global rank, points, progress ring, completed / current / highest level, badges grid (earned vs locked), last activity, plus *rename*, *delete my data* and the identity notice. "Not available yet" is shown distinctly from **0**. The public version of a profile hides everything private.

Accessibility: keyboard order, visible focus rings, `aria-live` for status, real buttons and links, contrast ≥ 4.5:1, reduced motion respected.

## 8. Testing plan (results go to `QA_REPORT.md`, only what actually ran)

| Layer | How |
|---|---|
| Unit | Nickname normalisation and validation, points and level derivation, outbox (retry, idempotency). Node's built-in test runner. |
| Database + RLS | Migration applied to **PGlite** (real Postgres in WebAssembly, no Docker) with a stub of Supabase's `auth` schema. Tests act as two different users and as an anonymous visitor, and try to: update or delete another player, write points directly, complete a locked case, send quality 150, complete twice, set a rank, read another player's id, read `auth.users`, insert a badge without the case. |
| Live security | `tests/live/rls-live.mjs` repeats the attacks against your real project with **only the public key**, using two throw-away anonymous users, and removes their data afterwards. |
| Browser | Installed Chrome: entry flow, nickname errors, journey states for a range of progress, leaderboard paging/search/"me" highlight, profile, language switch, 390 / 768 / 1366 px, console errors, keyboard navigation. |
| Game regression | Differential test: the original game vs the new build with the same random seed and the same actions in all 10 cases, both languages. Game state (`S`, `C`), visible text, map, rank and saved progress must be **identical**. Also: finale, credential, replay, restart, reload. |

Leaderboard tests use a **separate test database** (PGlite, or a test Supabase project). **Production never receives fake players.**

## 9. Phases and what I will need from you

| Phase | Work | Needs from you |
|---|---|---|
| 2 Design | Mockups → real components, both languages | Your feedback on `design/mockups.html` |
| 3 Database | Migration, functions, RLS, PGlite tests | Nothing (runs locally) |
| 3b Connect | Create a Supabase project, enable anonymous sign-in, run the migration, put the URL and publishable key in `config.js`, run the live tests | A Supabase account. I will guide you **one step at a time** and tell you exactly which page to open. You never paste a secret key into a file. |
| 4 Build | Hooks, outbox, screens, `leaderboard.html` | — |
| 5 QA | All tests above, fixes, re-runs | — |
| 6 Handover | `DATABASE_SCHEMA.md`, `SUPABASE_SETUP.md`, `DEPLOYMENT_GUIDE.md`, final `QA_REPORT.md` | Approval before anything is published |

**Note on Supabase's free plan:** free projects are **paused after about a week without activity** and must be resumed from the dashboard. For a public game, either keep it active or consider the paid plan. When paused, the game still works and the leaderboard shows an "offline" state.
