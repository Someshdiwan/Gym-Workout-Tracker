# iOS Shortcut Setup Guide

Open your Gym Workout Tracker in 1 tap or log sets from your iPhone Home Screen, Lock Screen, or Siri using the plain-text Apps Script API.

> **Important:** Always **create and open a new blank shortcut first** before adding actions (or asking Siri to build it), so you never overwrite an existing shortcut.

---

## Prerequisites
- Your deployed Web App `/exec` URL (with **Who has access** set to **Anyone**)
- Your personal secret key from running `showKey()` in Apps Script

> **Privacy reminder:** Keep your `/exec?key=YOUR_SECRET_KEY` URL private on your own devices. Never commit it to GitHub or share screenshots that display your key.

---

## Shortcut 1 — Open Gym App (1-Tap Web App)
1. Open the **Shortcuts** app and tap **+** to create a **new blank shortcut**.
2. Name it **Gym Log**.
3. Add action: **URL** → `https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec?key=YOUR_SECRET_KEY`
4. Add action: **Open URLs**.
5. Tap **Share → Add to Home Screen** for a clean full-screen icon on your iPhone.

---

## Shortcut 2 — Quick Log Set (Plain-Text API)
1. Open **Shortcuts** and tap **+** to create a **new blank shortcut**.
2. Name it **Quick Gym Set**.
3. Add **Ask for Input** (Number) → Prompt: `Weight (kg)` → save as `Weight`.
4. Add **Ask for Input** (Text) → Prompt: `Reps (e.g. 10 or 10,10,8)` → save as `Reps`.
5. Add **URL**:
   ```text
   https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec?key=YOUR_SECRET_KEY&action=quick&weight=[Weight]&reps=[Reps]
   ```
6. Add **Get Contents of URL** (Method: `GET`).
7. Add **Show Notification** → Body: `Contents of URL`.

---

## Supported Plain-Text Endpoints

| Endpoint | Description |
| :--- | :--- |
| `?key=KEY&action=today` | Returns today's planned exercises (one per line) |
| `?key=KEY&action=plan` | Returns today's full workout plan (`sets × reps · rest`) |
| `?key=KEY&action=last&exercise=Bench+Press` | Returns your last logged session for that exercise |
| `?key=KEY&exercise=Bench+Press&weight=60&reps=10,10,8` | Appends 3 sets and replies with a plain-text confirmation |
| `?key=KEY&action=quick&weight=60&reps=10` | Auto-picks the next exercise in today's split |
| Optional `&rpe=8&rid=UNIQUE_ID` | Adds RPE and guarantees idempotent retries |

---

## Safari Lockdown Mode Note
If you use **Apple Lockdown Mode** on iPhone, external web fonts are blocked by Safari. Gym Workout Tracker's font stack automatically falls back to Apple's built-in **Chalkboard SE** on iOS while keeping **Comic Sans MS** on macOS and Windows — no extra configuration required.
