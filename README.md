# Gym Workout Tracker

A **local-first, zero-cost, open-source Gym Workout Tracker** powered by **Google Sheets + Google Apps Script**. Designed for fast gym-floor logging with a Light/Dark mobile web app, pre-filled editable set tables, 1-tap set completion, offline sync, a 6-day double-frequency training split, live weekly & monthly analytics, and iOS Shortcuts support.

> **100% private — your workout data stays in your own Google Drive.** No third-party servers, no accounts, no subscriptions, and no app-store lock-in.

---

## Live Google Sheets

- **Blank Zero-Data Template (Preview):** [Gym Workout Tracker — Google Sheets](https://docs.google.com/spreadsheets/d/18_oAk_XF00nvCQQC5Vmyp3tZCdFn1FRuotKjIRAE9Ug/edit?gid=799182431#gid=799182431) ([Make a Copy](https://docs.google.com/spreadsheets/d/18_oAk_XF00nvCQQC5Vmyp3tZCdFn1FRuotKjIRAE9Ug/copy))
- **Live Example Sheet (Populated):** [Two_Groups_Per_Day_Double_Frequency.xlsx — Google Sheets](https://docs.google.com/spreadsheets/d/1dz7TqBcpr3tLsGIJF2-4bLlBId4XAm-gV7uKge660BM/edit?gid=2002#gid=2002)

---

## Table of Contents

- [Live Google Sheets](#live-google-sheets)
- [Screenshots](#screenshots)
- [Key Features](#key-features)
- [Quick Start](#quick-start)
- [What Each File Does (Codebase Guide)](#what-each-file-does-codebase-guide)
- [How the System Works Together](#how-the-system-works-together)
- [15-Tab Spreadsheet Architecture](#15-tab-spreadsheet-architecture)
- [Local Testing & UI Preview](#local-testing--ui-preview)
- [Privacy & Security](#privacy--security)
- [Credits & License](#credits--license)

---

## Screenshots

Drop your screenshots into a `screenshots/` folder at the repo root using clean, space-free filenames:

| Log Workout (Light) | Log Workout (Dark) | Stats & Muscle Radar |
| :---: | :---: | :---: |
| ![Log Workout Light](screenshots/log-light.png) | ![Log Workout Dark](screenshots/log-dark.png) | ![Stats Radar](screenshots/stats-radar.png) |

| Routines & Active Bar | Apps Script Setup | iOS Shortcut Setup |
| :---: | :---: | :---: |
| ![Routines View](screenshots/routines.png) | ![Apps Script Files](screenshots/apps-script-setup.png) | ![iOS Shortcut Setup](screenshots/ios-shortcut-setup.png) |

---

## Key Features

### Gym-Floor Web App (`App.html`)
- **Routines (`Monday`–`Saturday`):** Collapsible day folders with split titles, exercise previews, 1-tap **Start Routine**, and a floating active-workout mini-bar when minimized.
- **Inline Set Table (`SET | PREVIOUS | KG | REPS | RPE | ✓`):** Every planned set renders immediately with **pre-filled editable default weight and reps** pulled set-by-set from your previous session (or your plan's target reps). Edit any cell anytime, tap **`✓`** once to log straight to `Workout Log`, or tap **`✓`** again to undo.
- **Live Session Header & Helpers:** Real-time `Duration`, `Volume (kg)`, and `Sets` counters, per-exercise `Rest` timer picker (`OFF`, `60s`, `90s`, `2m`, `3m`, `5m`), inline session notes, `Select RPE` bottom sheet (`6`–`10`), `+ Add Set`, `+ Add Exercise`, and a `Finish` summary sheet.
- **Offline-First Queue (`gb_queue`):** Weak gym Wi-Fi never blocks logging — sets queue locally in `localStorage` and sync automatically when back online using idempotent client IDs so retries never create duplicate rows.

### Analytics, Themes & Typography
- **Muscle Distribution Radar & Monthly Calendar:** Last 7 days strip, timeframe switcher (`Last 30 days` / `Last 7 days` / `All time`), 6-axis **Muscle Distribution Radar** (`Back`, `Chest`, `Core`, `Shoulders`, `Arms`, `Legs` — `Current` vs `Previous`), 2×2 KPI comparison cards, and an interactive **Monthly Calendar** highlighting trained days.
- **Light & Dark Mode:** Crisp Light (White) and Dark themes persisted in `localStorage` across both the mobile Web App (`App.html`) and the Google Sheets sidebar (`QuickEntry.html`).
- **Apple Lockdown Mode–Friendly Font Stack:** Uses `Comic Sans MS` on desktop and falls back cleanly to Apple's built-in `Chalkboard SE` on iPhone so typography stays consistent even with Safari Lockdown Mode enabled.

### Automation & Shortcuts
- **15-Tab Zero-Data Analytics Spreadsheet:** Live `This Week` checklist, 8 executive charts on `Analytics`, monthly summaries, and automated monthly archiving on the 1st of every month.
- **iOS Shortcuts & Siri Ready:** Plain-text HTTP endpoints (`?key=YOUR_KEY&action=...`) gated by a secret key stored only in Apps Script Properties.

---

## Quick Start

Both options below give you a clean, zero-data spreadsheet inside your own Google Drive in about 5 minutes:

### Option A — Copy the Blank Template (Fastest)
1. Click **[Copy Gym Workout Tracker Template](https://docs.google.com/spreadsheets/d/18_oAk_XF00nvCQQC5Vmyp3tZCdFn1FRuotKjIRAE9Ug/copy)** and choose **Make a copy**.
2. Open **Extensions → Apps Script** inside your new copy.
3. Open **Project Settings (gear icon)** and enable **Show `appsscript.json` manifest file in editor**.
4. Paste the 4 files from `apps-script/`:
   - `Code.gs`
   - `App.html`
   - `QuickEntry.html`
   - `appsscript.json`
5. Save, select `setup` in the function dropdown, and click **Run** once to generate your secret key and install triggers.
6. Click **Deploy → New deployment → Web app** (**Execute as: Me**, **Who has access: Anyone**).
7. Run `showKey` once from Apps Script to view your private `?key=...` Web App URL and bookmark it on your phone's Home Screen.

### Option B — Generate from Scratch with `SetupSheet.gs`
1. Open [sheets.new](https://sheets.new) to create a completely blank spreadsheet.
2. Open **Extensions → Apps Script**, create `SetupSheet.gs`, paste `apps-script/SetupSheet.gs`, and run `setupBlankGymSheet()`. All 15 tabs, formulas, dropdowns, checkboxes, and charts are generated automatically.
3. Follow steps 3–7 from Option A to add the 4 runtime files (`Code.gs`, `App.html`, `QuickEntry.html`, `appsscript.json`) and deploy.

For full step-by-step screenshots and troubleshooting, see **[docs/SETUP.md](docs/SETUP.md)**.

---

## What Each File Does (Codebase Guide)

```text
Gym-Workout-Tracker/
├── apps-script/
│   ├── Code.gs             # Backend API, sheet read/write engine, auth & triggers
│   ├── App.html            # Mobile-first Light/Dark workout web app
│   ├── QuickEntry.html     # Google Sheets sidebar quick-entry form
│   ├── SetupSheet.gs       # 1-click zero-data 15-tab spreadsheet generator
│   └── appsscript.json     # Apps Script manifest & Web App permissions
├── local-dev/
│   ├── preview.html        # Standalone browser preview harness for App.html
│   ├── preview-mock.js     # In-memory mock of google.script.run for offline UI testing
│   └── test.js             # 50-test Node.js unit test suite for core logic
├── docs/
│   ├── SETUP.md            # Detailed Google Sheet & Apps Script deployment guide
│   ├── IOS_SHORTCUT.md     # iPhone Shortcuts / Siri quick-logging setup
│   ├── ARCHITECTURE.md     # Data schema, concurrency locks & offline queue design
│   └── CHANGELOG.md        # Version history (v6 → v9.1)
├── screenshots/            # UI & setup screenshots for documentation
├── .gitignore              # Keeps local OS/IDE files (.DS_Store, .idea, etc.) out of Git
├── LICENSE                 # MIT License
└── README.md               # Project overview & documentation
```

### `apps-script/` — Google Apps Script Runtime & Setup

| File | Role | What it does in detail |
| :--- | :--- | :--- |
| **`Code.gs`** | **Backend & API Engine** | Serves `App.html` via `doGet`, handles iOS Shortcut `GET`/`POST` actions (`?action=today`, `plan`, `last`, `quick`, `log`), and exposes all `google.script.run` endpoints (`appInit`, `appDayCards`, `appLogSets`, `appUndoSet`, `appStats`, `appPlan`). Includes per-execution caching (`CACHE_`), `LockService` concurrency protection, idempotent `clientId` deduplication, muscle-bucket radar stats (`radarStats_`), custom Sheets menu (`onOpen`), auto-timestamping (`handleEdit`), and monthly archiving (`archiveMonth`). |
| **`App.html`** | **Mobile Web App UI** | Single-file HTML/CSS/JS mobile web app built for fast gym-floor logging. Renders the `Workout` (Mon–Sat `Routines`), active `Log Workout` inline set table (`SET \| PREVIOUS \| KG \| REPS \| RPE \| ✓`), `Select RPE` bottom sheet, rest countdown timer, `Stats` (7-day strip, 6-axis Muscle Distribution Radar SVG, 2×2 KPIs, Monthly Calendar), and `Plan` tabs. Manages `localStorage` caching (`gb_init_cache_v9`, `gb_plan_cache_v9`), offline queue (`gb_queue`), and Light/Dark theme (`gb_theme`). |
| **`QuickEntry.html`** | **Sheets Sidebar Form** | Lightweight quick-entry sidebar opened from the Google Sheets **Gym Bot** menu for logging sets directly on desktop without opening the phone web app. Shares the same Light/Dark theme, `Comic Sans MS` / `Chalkboard SE` typography, and pre-filled editable Weight/Reps defaults. |
| **`SetupSheet.gs`** | **Sheet Builder (Optional)** | One-time generator (`setupBlankGymSheet()`) for users starting from a blank Google Sheet (`sheets.new`). Programmatically builds all 15 tabs, array formulas, `Lists` dropdown validations, `Analytics` checkboxes, conditional formatting, and 10 `Comic Sans MS` charts. Not needed once your sheet is already created. |
| **`appsscript.json`** | **Apps Script Manifest** | Configures the V8 runtime, time zone (`Asia/Kolkata` by default — change to yours if needed), and Web App deployment access (`executeAs: USER_DEPLOYING`, `access: ANYONE_ANONYMOUS`) so iOS Shortcuts and mobile bookmarks work seamlessly behind the `GYM_KEY` secret gate. |

### `local-dev/` — Local Testing & Offline UI Preview

| File | Role | What it does in detail |
| :--- | :--- | :--- |
| **`test.js`** | **Unit Test Suite** | Runs **50 automated Node.js tests** covering rep/weight parsing, idempotent set numbering, volume & Epley e1RM math, streak calculations, muscle-group bucketing (`radarBucket_`), and 30-day/7-day radar aggregations (`radarStats_`) — no Google account required. |
| **`preview.html`** | **Local UI Harness** | Lets you open and test `App.html` directly in Chrome or Safari on your laptop (e.g., at 390×844 iPhone viewport) without redeploying to Google Apps Script on every CSS/JS edit. |
| **`preview-mock.js`** | **Mock Backend** | Simulates `google.script.run` (`appInit`, `appDayCards`, `appLogSets`, `appUndoSet`, `appStats`, `appPlan`) in browser memory with realistic sample exercises and history so every button, timer, RPE sheet, and radar chart works locally. |

### `docs/` — Guides & Technical Reference

| File | What it covers |
| :--- | :--- |
| **`SETUP.md`** | Step-by-step walkthrough for copying the template or running `SetupSheet.gs`, pasting Apps Script files, running `setup()`, and deploying the Web App. |
| **`IOS_SHORTCUT.md`** | How to wire an Apple Shortcut on iPhone to open your tracker or log sets via `?key=YOUR_KEY` endpoints. |
| **`ARCHITECTURE.md`** | Deep dive into the `Workout Log` column layout (`A–N`), `LockService` write safety, `CACHE_` memoization, and the `gb_queue` offline retry protocol. |
| **`CHANGELOG.md`** | Summary of changes across releases from v6 through v9.1. |

---

## How the System Works Together

1. **You open the Web App on your phone** (`?key=YOUR_KEY`) → `Code.gs` validates `GYM_KEY` from Script Properties and serves `App.html`.
2. **Instant boot:** `App.html` renders your cached `Monday`–`Saturday` routines immediately from `localStorage`, refreshes today's cards and last-session weights via `appInit`, and fetches full exercise previews lazily via `appPlan`.
3. **You tap `Start Routine` and tap `✓` on a set:**
   - The row turns green immediately and updates your live `Duration`, `Volume`, and `Sets` counters.
   - `App.html` sends `{ clientId, exercise, weight, reps, rpe, notes }` to `appLogSets` in `Code.gs` (or queues it in `gb_queue` if offline).
   - `Code.gs` acquires `LockService`, checks `clientId` to prevent duplicates, appends the row to `Workout Log`, and returns the saved row ID so 1-tap undo (`appUndoSet`) works cleanly.
4. **Live Analytics update automatically:** Every new row in `Workout Log` instantly feeds `This Week`, `Analytics`, `Monthly Summary`, and the mobile `Stats` radar & calendar — zero manual formulas to drag down.

---

## 15-Tab Spreadsheet Architecture

| Tab | Purpose |
| :--- | :--- |
| **`Weekly Overview`** | Clean 6-day double-frequency plan summary (Monday–Saturday) with quick navigation. |
| **`Analytics`** | Executive KPI dashboard with 8 charts and interactive filter checkboxes. |
| **`This Week`** | Live Mon–Sun completion checklist and double-frequency muscle-group set tracker. |
| **`Mon` – `Sat` (6 tabs)** | Daily workout plans (`Chest + Triceps`, `Back + Biceps`, `Legs + Abs`, `Chest + Shoulders`, `Back + Arms`, `Legs + Shoulders`) with planned sets, rep ranges, rest times, and form cues. |
| **`Tips`** | Progressive overload, warm-up, and form guidelines. |
| **`Workout Log`** | Master append-only log (`A–N`: Timestamp, Date, Day, Exercise, Muscle, Set #, Weight, Reps, Volume, e1RM, RPE, Notes, Request ID, Month) with row-2 array formulas. |
| **`Lists`** | Canonical exercise-to-muscle-group mapping powering dropdowns and muscle analytics. |
| **`Monthly Summary`** | Current-month volume, sessions, and muscle breakdown + summary chart. |
| **`Monthly Archive`** | Historical month-by-month snapshots appended automatically on the 1st of each month. |
| **`Automation Log`** | Audit trail of automated triggers and monthly archive runs. |

---

## Local Testing & UI Preview

No Google account or Apps Script deployment is required to run tests or preview UI changes locally:

```bash
# Run the 50 pure-logic unit tests
node local-dev/test.js

# Syntax-check Apps Script files
node --check < apps-script/Code.gs
node --check < apps-script/SetupSheet.gs
```

To test the mobile UI locally, open `local-dev/preview.html` in your browser and toggle DevTools mobile view (`390×844`).

---

## Privacy & Security

- **Zero hardcoded Sheet IDs or secrets:** `Code.gs` automatically binds to `SpreadsheetApp.getActiveSpreadsheet()` (with an optional `SPREADSHEET_ID` Script Property for standalone deployments).
- **Secret-key gate (`GYM_KEY`):** Every Web App and Shortcut request requires your personal key stored strictly in Apps Script Properties. View it anytime with `showKey()` and rotate it instantly with `rotateKey()`.
- **Idempotent writes:** Every logged set carries a unique `clientId` checked inside `LockService`, preventing duplicate rows on flaky gym networks.
- **Keep private links out of Git:** Never commit your deployed `/exec?key=...` URL, Shortcut screenshots containing your key, or personal `.idea/` IDE folders.

---

## Credits & License

**Designed & Developed by [Somesh Diwan](https://github.com/Someshdiwan) with the help of Grok Bot.**

Released under the [MIT License](LICENSE).
