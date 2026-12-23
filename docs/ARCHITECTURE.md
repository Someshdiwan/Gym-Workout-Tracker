# Architecture & Sheet Schema

This document explains how the 15-tab Google Sheet, the Google Apps Script backend (`Code.gs`), and the mobile web app (`App.html`) work together.

---

## 15-Tab Spreadsheet Architecture

| # | Tab | Role |
| :---: | :--- | :--- |
| 1 | `Weekly Overview` | Static 6-day double-frequency training plan + quick navigation |
| 2 | `Analytics` | Executive KPI dashboard, checkbox action triggers (`G5:G7`), helper tables, and 8 charts |
| 3 | `This Week` | Live Monday–Sunday daily split checklist + 2×/week muscle progress + chart |
| 4–9 | `Mon` – `Sat` Day Tabs | Planned exercises, target sets × reps, rest times, form cues, demo links, and quick-log inputs |
| 10 | `Tips` | Progressive overload, warm-up, rest, and recovery guidelines |
| 11 | `Workout Log` | Append-only database (Cols `A–N`); Row 2 open-ended `ARRAYFORMULA`s in `C`, `E`, `J`, `N` |
| 12 | `Lists` | Canonical exercise → muscle group mapping, days, and validation dropdowns |
| 13 | `Monthly Summary` | Live per-month rollup formulas + Monthly Training Volume chart |
| 14 | `Monthly Archive` | Frozen month-end snapshots written automatically on the 1st of each month |
| 15 | `Automation Log` | Audit trail of trigger runs, monthly archives, and setup events |

---

## `Workout Log` Column Contract (`A–N`)

- **Written by Apps Script:**
  - `A` Timestamp
  - `B` Date (`yyyy-MM-dd`)
  - `D` Day (`Monday`–`Sunday`)
  - `F` Exercise
  - `G` Set #
  - `H` Weight (kg)
  - `I` Reps
  - `K` RPE (`6`–`10`, optional)
  - `L` Notes (optional)
  - `M` Entry ID (`clientId` / `rid` for idempotent retries & 1-tap undo)
- **Formula-driven (Row 2 `ARRAYFORMULA`, never overwritten by script):**
  - `C` Week # (`ISOWEEKNUM`)
  - `E` Muscle Group (`VLOOKUP` against `Lists!A2:B100`)
  - `J` Volume (kg) (`Weight × Reps`)
  - `N` Week Start (Monday date)

---

## Web App ↔ Apps Script API Contract

| Server Function (`Code.gs`) | Called By | Purpose |
| :--- | :--- | :--- |
| `appInit(key)` | `App.html` on boot | Fast boot payload: today's date/day, today's cards, `Mon`–`Sat` tab list, exercise catalog (`Lists`), last-session sets per exercise, and sets already logged today |
| `appPlan(key)` | `App.html` (background & `Plan` tab) | Full 6-day exercise plans, cues, and form links to hydrate routine previews without slowing initial boot |
| `appDayCards(tabName, key)` | `App.html` on **Start Routine** | Loads exercise cards for any selected day tab |
| `appLogSets(payload)` | `App.html` on 1-tap `✓` | Appends 1 or more sets under `LockService`, deduplicated by `clientId` |
| `appUndoSet(id, key)` | `App.html` on unchecking `✓` | Removes the matching `Workout Log` row by Entry ID |
| `appStats(key)` | `App.html` on `Stats` tab | Returns weekly/monthly/all-time KPIs, PRs, 6-axis muscle radar (`radarStats_` + `radarBucket_`), and trained calendar dates |

---

## Performance, Caching & Offline Sync

- **Per-execution memoization (`CACHE_` in `Code.gs`):** Spreadsheet reference, day tabs, `Lists`, and `Workout Log` rows are read once per execution and invalidated immediately after any write.
- **Single-pass indexing (`appendEntries_`):** Computes next set numbers and checks existing Entry IDs in one pass under `LockService.getScriptLock()`.
- **Instant cold boot (`App.html`):** Caches the last `appInit` and `appPlan` responses in `localStorage` (`gb_init_cache_v9`, `gb_plan_cache_v9`) so `Monday`–`Saturday` routines render immediately on open while live data refreshes in the background.
- **Offline Queue (`gb_queue`):** Unsynced sets are saved in `localStorage` with unique `clientId` tokens and flushed automatically once connectivity returns — retries never create duplicate rows.
- **Theme Persistence (`gb_theme`):** Light/Dark mode choice is stored locally and shared cleanly across sessions.
