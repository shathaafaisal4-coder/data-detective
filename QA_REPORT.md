# Data Detective — QA Report

This report lists **only tests that were actually run**, with their real results. Planned tests are listed separately and are **not** counted as passed.

---

## Run 1 — Baseline of the current game (2026-12-08, before any change)

**Build:** working copy `index.html` (SHA-256 `1c2cb510b38a…`, identical to the published `data-detective-launch/game/index.html`)
**Tool:** headless Google Chrome via the DevTools protocol, fresh browser profile, page opened from disk (`file://`).
**What it does:** loads the game, waits for start-up, reads the game's state, and collects every page exception, console error or warning, and failed network load.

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

**Result: PASS. The current game starts cleanly in both languages and sizes.**

### Not covered by Run 1 (planned for Phase 5)
- Playing through each of the 10 case files and the finale
- Replay, restart, reload with saved progress
- Keyboard-only navigation and screen-reader labels
- Tablet width (768 px)
- Differential regression test (original vs new build)
- All new features, and the database and security tests (none exist yet)
