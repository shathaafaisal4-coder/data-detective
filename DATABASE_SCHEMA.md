# Data Detective — Database Schema

Source of truth: `supabase/migrations/20261208000000_player_experience.sql` (Postgres 15+, Supabase).
Tests: `tests/db/db.test.mjs` (local, PGlite) and `tests/live/rls-live.mjs` (real project). This document describes the migration. If the two ever disagree, the migration wins.

---

## 1. Security model in one page

| Rule | How it is enforced |
|---|---|
| Browsers cannot read or write any table directly | RLS **enabled** on all three tables with **no policies**, and **all table privileges revoked** from `public`, `anon` and `authenticated`. |
| Browsers can only call a short list of functions | `revoke all on all functions … from public, anon, authenticated`, then `grant execute` on the 11 public functions only (§4). The `dd_*` helpers cannot be called from outside. |
| A player can only change their own record | Every writing function takes the player from the session (`auth.uid()`), **never from a parameter**. |
| Functions cannot be tricked through the search path | Every function is `SECURITY DEFINER` with `set search_path = ''`, and every name is schema-qualified. |
| Points cannot be invented | The browser never sends points. It sends *case index + Investigation Score + event id*. The database checks them and recomputes the total. |
| Rank cannot be set | Rank is **not stored**. It is computed with `rank()` on every read. |
| Ids never leak | Public reads (`get_leaderboard`, `get_public_profile`) return nicknames and figures only, never `id`. |
| No secret keys in the browser | The site uses only the **publishable** key. Nothing in the project uses the `service_role` / secret key. |

**Honest limit:** the game checks answers inside the browser. Moving that check to the server would mean rewriting the game, which the project rules forbid. Someone using developer tools could therefore call `record_case_complete` for a case they did not really solve. The database still guarantees that:
* the level order is respected;
* no case gives more than 200 points, and no player more than 2,000;
* no case gives its 100 completion points twice;
* at most one completion per 20 seconds;
* nobody can touch another player, and nobody can read ids or authentication data.

## 2. Tables

### `public.players`: one row per guest detective
| Column | Type | Rule |
|---|---|---|
| `id` | uuid PK | = `auth.users.id`; **on delete cascade** (removing the anonymous user removes everything) |
| `nickname` | text | as shown; 3–20 characters (check) |
| `nickname_key` | text | folded form for uniqueness; **unique** |
| `created_at` / `last_active_at` | timestamptz | server clock |
| `renamed_at` | timestamptz | last rename (24 h rule) |
| `points` | integer | 0–2000 (check); written **only** by `record_case_complete` |
| `cases_done` | smallint | 0–10 (check); same |
| `points_reached_at` | timestamptz | when the current total was reached (third tie-break) |
| `last_complete_at` | timestamptz | for the 20-second rate limit |

Index `players_board_idx (points desc, cases_done desc, points_reached_at asc) where cases_done > 0` serves the leaderboard.

### `public.case_progress`: one row per player per case file
| Column | Type | Rule |
|---|---|---|
| `player_id`, `case_index` | PK | `case_index` 0–9 (check); the primary key makes duplicate rows impossible |
| `started_at`, `last_started_at` | timestamptz | from `record_case_start` (activity only, no points) |
| `first_completed_at`, `last_completed_at` | timestamptz | |
| `best_quality` | smallint | 0–100 (check), **best** Investigation Score; null = none sent yet |
| `completions` | integer | ≥ 0 |
| `last_complete_event` | uuid | last event id, for idempotency |

Check `case_progress_completed_consistent`: `completions = 0` exactly when `first_completed_at` is null.

### `public.player_badges`
| Column | Rule |
|---|---|
| `player_id`, `badge_id` | PK (no duplicates); `badge_id` limited to the game's 12 ids: `sharp hunter pattern investigator agent specialist master eye pat det fast conn` |
| `earned_at` | server clock |

All child rows are removed with their player (`on delete cascade`).

## 3. Game rules mirrored in the database

**Levels:** Level 01 = cases 0, 1, 2; Level *k* (2–8) = case *k*+1.

**Unlock order** (`dd_prereq`, identical to the game's `isL()`; the unit test checks it against the game's own code):

| Case | Needs |
|---|---|
| 0 | — |
| 1 | 0 |
| 2 | 1 |
| 3 | 0, 1, 2 |
| 4–9 | the case before it |

Prerequisites are checked against the server's own `case_progress` records, not against anything the browser claims.

**Points** = Σ over completed cases of (100 + `best_quality`, null counted as 0). Maximum 2,000. See `IMPLEMENTATION_PLAN.md` §3 for the full explanation with examples.

**Ranking:** `rank() over (order by points desc, cases_done desc, points_reached_at asc)` over players with `cases_done > 0`. Equal players share a rank.

**Nicknames:** `dd_nick_clean` (NFKC, collapse whitespace, trim), `dd_nick_problem` (reasons `empty long chars letter sep short reserved`), `dd_nick_key` (folding). These match `js/player/rules.js` exactly, and `tests/db/db.test.mjs` runs about 60 shared vectors through both.
Folding: lower case; Arabic diacritics and tatweel removed; أ إ آ ٱ → ا; ى ی → ي; ة → ه; ک → ك; Arabic digits → 0–9; space `_` `.` `-` → `_`.

## 4. Functions the browser may call

Errors are raised as `dd:<code>` (for example `dd:nickname_taken`). Expected refusals inside normal play return `{ "ok": false, "reason": … }` instead.

| Function | Who | Does | Refusals |
|---|---|---|---|
| `check_nickname(p_nickname)` | visitor, player | Validates; if taken, suggests up to 3 free variants | reasons as above, `taken` |
| `register_player(p_nickname)` | signed-in | Creates the caller's row; returns `get_my_profile()` | `nickname_<reason>`, `nickname_taken`, `already_registered`, `not_signed_in` |
| `rename_player(p_nickname)` | player | New nickname, once per 24 h | `nickname_*`, `nickname_taken`, `rename_too_soon`, `not_registered` |
| `record_case_start(p_case integer)` | player | Activity only, never points | `bad_case`; `{ok:false, reason:'locked'}` |
| `record_case_complete(p_case, p_quality, p_event uuid)` | player | Records a solve, keeps the best score, recomputes points; returns `{ok, duplicate, first, points, cases_done, best_quality, gained}` | `bad_case`, `bad_quality`, `bad_event`; `{ok:false, reason:'locked' \| 'rate_limited'}` |
| `record_badges(p_badges text[])` | player | Stores badges whose related case is completed on the server; others are ignored; returns all stored ids | `bad_badges` (null or more than 12) |
| `get_leaderboard(p_limit ≤ 50, p_offset, p_search)` | visitor, player | Ranked rows `rank, nickname, points, cases_done, levels_done, highest_level, badges, is_me, total`. Rank is global, computed **before** the search filter. | — |
| `get_my_standing()` | player | `{rank, total}` (rank null until the first solve) | `not_registered` |
| `get_my_profile()` | player | Own figures, per-case best scores, badges, dates | `not_registered` |
| `get_public_profile(p_nickname)` | visitor, player | Public figures; last activity as a date only; no ids | returns null if unknown |
| `delete_my_data()` | signed-in | Deletes the caller's player row (cascades) | `not_signed_in` |

**Badge requirements** (server side): `eye`, `conn` → case 0; `pat` → case 0 or 1; `sharp` → 3; `hunter` → 4; `pattern` → 5; `investigator` → 6; `agent` → 7; `specialist` → 8; `master` → 9; `det` → 2 cases; `fast` → 1 case.

## 5. What is stored about a player

Nickname, its folded key, the dates above, points and solved cases, per-case best score and number of completions, badges. **No** email, password, real name, IP address or device data is stored by these tables. Supabase Auth keeps its own record of the anonymous sign-in. The owner can remove those from *Authentication → Users*, and removing one also removes the player row.

## 6. Changing the schema later

Add a **new** migration file with a later timestamp. Do not edit this one after it has been run on the real project. Re-run `npm run test:db` and `npm run test:live -- --yes` afterwards.
