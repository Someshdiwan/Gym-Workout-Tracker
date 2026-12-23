# Changelog

All notable changes to **Gym Workout Tracker** are documented here.

---

## v9.1.0 — Fast Boot, Routines Streamline & Clean Release
- **Instant Routine Loading:** Removed synchronous 6-tab plan reads from `appInit()` so cold boot returns immediately; full exercise previews hydrate quietly in the background via `appPlan()`, backed by `localStorage` caching (`gb_init_cache_v9`, `gb_plan_cache_v9`) and an inline **Retry** state on network errors.
- **Cleaner Workout Home:** Removed the extra `Start Empty Workout` button so the `Workout` tab opens directly into your `Monday`–`Saturday` routines with clean split titles.
- **Expanded Test Suite:** Verified **50/50** pure-logic unit tests (`local-dev/test.js`) covering muscle-group bucketing (`radarBucket_`) and 7-day / 30-day / all-time radar stats (`radarStats_`).
- **Open-Source Polish:** Updated `README.md`, `docs/`, and `.gitignore` with zero hardcoded personal IDs or secrets.

## v9.0.0 — Inline Set Table, RPE Sheet & Muscle Radar UI
- **Tabular Gym-Floor Logging (`SET | PREVIOUS | KG | REPS | RPE | ✓`):** Every planned set renders immediately as a clean inline row with **pre-filled editable default weight and reps** from your previous session or plan targets.
- **1-Tap Checkmark Logging & Undo:** Tapping `✓` turns the row green, logs straight to `Workout Log` (or queues offline in `gb_queue`), updates live `Duration`, `Volume`, and `Sets`, and starts the rest countdown timer. Tapping `✓` again undoes the set.
- **Interactive Helpers:** Added `Select RPE` bottom sheet (`6`–`10`), per-exercise `Rest` picker (`OFF`, `60s`, `90s`, `2m`, `3m`, `5m`), inline session notes, `+ Add Set`, `+ Add Exercise`, floating active-workout mini-bar, and `Finish` summary sheet.
- **Stats & Calendar Upgrade:** Added Last 7 days activity strip, 6-axis **Muscle Distribution Radar** (`Back`, `Chest`, `Core`, `Shoulders`, `Arms`, `Legs` — `Current` vs `Previous`), 2×2 comparison KPI cards, and an interactive **Monthly Calendar** highlighting trained days.

## v8.0.0 — Dark/Light Theme, Lockdown Mode Fonts & Zero-Data Template
- Added proper Light (White) and Dark mode toggle across `App.html` and `QuickEntry.html`.
- Unified `Comic Sans MS` + `Chalkboard SE` font stack (clean rendering on macOS and iPhone Safari Lockdown Mode) and replaced decorative emojis with inline SVG icons.
- Added dedicated `This Week` tab (daily split checklist + 2×/week muscle progress + chart) and redesigned all 10 spreadsheet charts with zero formula errors on blank sheets.
- Added `SetupSheet.gs` one-click zero-data generator and container-bound `SpreadsheetApp.getActiveSpreadsheet()` binding.

## v7.0.0 — Performance & Memoization
- Added per-execution memoization (`CACHE_`) for spreadsheet, day tabs, `Lists`, and `Workout Log` reads.
- Single-pass set-number and duplicate ID indexing in `appendEntries_`.
- Added 41 pure-logic unit tests runnable locally in Node.js.

## v6.1.0 — Core Mobile Web App & Offline Queue
- Initial mobile web app with offline `gb_queue` sync, iOS Shortcut plain-text endpoints, and automated monthly archiving.
