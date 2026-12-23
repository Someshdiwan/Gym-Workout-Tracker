# Setup & Deployment Guide

Follow these steps to set up your own private **Gym Workout Tracker** in about 5 minutes.

---

## Step 1 — Create Your Zero-Data Spreadsheet

### Option A: Copy the Blank Template (Fastest)
Open the **[Gym Workout Tracker Blank Template](https://docs.google.com/spreadsheets/d/18_oAk_XF00nvCQQC5Vmyp3tZCdFn1FRuotKjIRAE9Ug/copy)** and click **Make a copy**.

### Option B: Generate from Scratch with `SetupSheet.gs`
1. Go to **[sheets.new](https://sheets.new)** to create a blank spreadsheet.
2. Open **Extensions → Apps Script**.
3. Create a script file named `SetupSheet.gs`, paste `apps-script/SetupSheet.gs`, and click **Save**.
4. Select `setupBlankGymSheet` in the function dropdown and click **Run**.
5. Approve Google's authorization prompt. All 15 tabs, formulas, dropdowns, checkboxes, and 10 charts will be created automatically.

---

## Step 2 — Add the Apps Script Files

In your spreadsheet's Apps Script editor (**Extensions → Apps Script**):

1. Open **Project Settings (gear icon)** and check **Show `appsscript.json` manifest file in editor**.
2. Replace **`Code.gs`** with `apps-script/Code.gs`.
3. Create HTML file **`App`** (`App.html`) and paste `apps-script/App.html`.
4. Create HTML file **`QuickEntry`** (`QuickEntry.html`) and paste `apps-script/QuickEntry.html`.
5. Replace **`appsscript.json`** with `apps-script/appsscript.json`.
6. Press **Save** (`Cmd+S` / `Ctrl+S`).

![Apps Script Files Setup](../screenshots/apps-script-setup.png)

*(Note: Once your 15-tab sheet exists, you do **not** need `SetupSheet.gs` in Apps Script for daily use.)*

---

## Step 3 — Initialize Triggers & Secret Key

1. In the toolbar, select **`setup`** and click **Run**.
2. Authorize the script when prompted. This installs:
   - On-edit trigger (auto-timestamps manual rows and handles checkbox actions on `Analytics` and Day tabs)
   - On-open trigger (adds the **Gym Bot** menu in Google Sheets)
   - Monthly archive trigger (1st of each month ~6:00 AM)
   - A random secret key (`GYM_KEY`) stored privately in Script Properties
3. Run **`showKey`** to view your generated secret key in the Execution Log.

---

## Step 4 — Deploy as a Web App

1. Click **Deploy → New deployment**.
2. Select type: **Web app**.
3. Configure:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Click **Deploy** and copy the **Web app URL** (`https://script.google.com/macros/s/.../exec`).
5. Run `setExecUrl('YOUR_WEB_APP_URL')` once (or save `EXEC_URL` in Script Properties) so `showKey()` prints your ready-to-open phone URL:
   ```text
   https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec?key=YOUR_SECRET_KEY
   ```

---

## Updating Later & Troubleshooting

- **Always update the existing deployment:** Go to **Deploy → Manage deployments → Edit (pencil icon) → Version: New version → Deploy**. This keeps your `/exec` URL and iPhone Shortcuts working with zero changes.
- **Rotating your secret key:** Run `rotateKey()` in Apps Script if you ever accidentally share your URL, then update your bookmark/Shortcut with the new key from `showKey()`.
- **Time zone:** `appsscript.json` defaults to `Asia/Kolkata`. Change `"timeZone"` in `appsscript.json` and `TZ` in `Code.gs` if you live in another time zone.
