/**
 * Gym Bot – container-bound Apps Script for the "Workout Log" database.  v8
 *
 * v7 is an enhanced evolution of v6, NOT a rewrite: same sheet structure, same function
 * names and return shapes, same Shortcut actions / plain-text replies, same validation,
 * parsing, idempotency, locking and archive behaviour. What changed:
 *  - Per-execution memoization (see CACHE_ below): spreadsheet object, day-tab list, Lists
 *    rows / map / known exercises and Workout Log rows are read once per execution.
 *    The log-row cache is invalidated after every write in the same execution
 *    (appendEntries_ / appUndoSet / handleEdit), so a read after a write is never stale.
 *  - appendEntries_ builds its max-set + clientId indexes in ONE pass over one read of
 *    the log, instead of a full column scan per entry (same duplicate / set-number rules).
 *  - lastLogRow_ reads columns A:I in one getValues call instead of three column reads.
 *  - appInit and the sidebar share the single cached Lists read (identical return shapes).
 *  - Null/undefined guards at the API boundaries; error message texts are unchanged.
 *  - Comments corrected about deployment access (below). QuickEntry.html restyled to the
 *    dark-green theme. (v6 note, still true: showKey() prints the KEY + the EXEC_URL script
 *    property link, set once with setExecUrl('https://script.google.com/macros/s/…/exec'),
 *    never the /dev or a stale link.)
 *
 * Deployment access – two models; the code and the secret-key check are the same under both:
 *  - appsscript.json uses webapp access "ANYONE_ANONYMOUS" (executeAs USER_DEPLOYING) with secret key gate (executeAs USER_DEPLOYING):
 *    Google sign-in as the owner comes FIRST and the secret key is a second layer. The
 *    phone app in a signed-in browser and the sheet sidebar work this way, but the
 *    plain-text endpoint below cannot be reached by an unauthenticated Shortcut HTTP
 *    request – Google sign-in intercepts it before doGet/doPost ever runs.
 *  - If the deployment is changed to access "Anyone" (still executeAs USER_DEPLOYING),
 *    there is no Google sign-in and the secret key is the ONLY gate: that is what enables
 *    true Shortcut HTTP quick-logging, and it also means anyone holding a ?key=KEY link
 *    can read/write the log – keep the key secret and rotateKey() if it is ever shared.
 *
 * Features
 *  1. Custom menu  "Gym Bot"  →  Log today's workout / Quick entry form / setup
 *  2. "Log today's workout": reads the yellow log cells (I:K = Weight, Reps done, Notes)
 *     of today's day tab and appends ONE ROW PER SET to "Workout Log", then clears them.
 *     Reps like "10,10,8" and weights like "20,20,22" become 3 sets. One weight = same for all sets.
 *     Shorthand "10x3" = value 10, three times.
 *  3. Quick entry sidebar (QuickEntry.html) – exercise, weight(s), reps, RPE, notes.
 *  4. Auto-timestamp (installable onEdit): fills Timestamp, Date, Day, Set #, Entry ID
 *     whenever you type a set straight into "Workout Log".
 *  5. setup(): installs the edit trigger (idempotent) and checks the sheets.
 *  6. Phone web app (App.html): Workout / Plan / Stats (SVG charts). Every app page load
 *     and app server call needs the secret key from setup()/showKey() (see access note above).
 *  7. iPhone Shortcut endpoint (GET or POST /exec; needs access "Anyone" + key, see above):
 *       ?key=KEY&action=today                              -> today's exercises, one per line (plain text)
 *       ?key=KEY&exercise=Squat&weight=60&reps=10,10,8     -> appends 3 sets, answers "Squat 60×10,10,8 saved · 3 sets"
 *       optional &rpe=8  &rid=<unique per tap> (retries of the same rid never duplicate)
 *       ?key=KEY&action=quick&weight=60&reps=10            -> exercise picked automatically, answers "✅ Bench Press 60×10 · set 3"
 *     No key / wrong key -> nothing is read or written.
 *
 * Time zone: Asia/Kolkata (also set in appsscript.json / spreadsheet settings).
 */

var SPREADSHEET_ID = ''; // Leave blank when container-bound; or set Script Property 'SPREADSHEET_ID' for standalone use
var TZ = 'Asia/Kolkata';
var LOG_SHEET = 'Workout Log';
var ANALYTICS_SHEET = 'Analytics';
var ARCHIVE_SHEET = 'Monthly Archive';
var SUMMARY_SHEET = 'Monthly Summary';
var LISTS_SHEET = 'Lists';
var DAY_PREFIX = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
var DAY_NAME = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Day-tab layout (1-based columns). Exercises start on row 4.
var DAY_FIRST_ROW = 4;
var DAY_COL_EXERCISE = 2;  // B
var DAY_COL_SETS = 3;      // C (planned sets)
var DAY_COL_WEIGHT = 9;    // I (yellow)
var DAY_COL_REPS = 10;     // J (yellow)
var DAY_COL_NOTES = 11;    // K (yellow)

// Workout Log layout (1-based columns). C, E, J, N are formulas – never written by the script.
var LOG = { TS: 1, DATE: 2, WEEK: 3, DAY: 4, MUSCLE: 5, EXERCISE: 6, SET: 7, WEIGHT: 8, REPS: 9,
            VOLUME: 10, RPE: 11, NOTES: 12, ID: 13, WEEKSTART: 14 };
var LOG_FIRST_ROW = 2;
var MAX_SETS_PER_SAVE = 100;      // one save may hold up to 100 sets; sets per exercise / per day are unlimited
// Analytics / Monthly Summary formulas use open-ended ranges ('Workout Log'!B2:B), so the log can grow without limit.

// Checkbox "buttons". Ticking one fires the installable edit trigger, which runs the action and un-ticks the box.
var ANALYTICS_BUTTONS = { G5: 'logToday', G6: 'quickEntry', G7: 'archiveLastMonth' };
var DAY_BUTTON_A1 = 'I2';          // "Log this workout" checkbox on every day tab

// Monthly Archive layout (header on row 4, data from row 5)
var ARCHIVE_FIRST_ROW = 5;

// Phone app / Shortcut
var APP_TITLE = 'Gym Bot';
var KEY_PROP = 'GYM_KEY';            // secret key in Script Properties (setup / showKey / rotateKey)
var MUSCLE_TARGET_DAYS = 2;          // train every muscle 2x per week
var DAY_COL_CUE = 6;                 // F  form cue on day tabs
var DAY_COL_LINK = 7;                // G  =HYPERLINK(animation)
var DAY_COL_ALT = 8;                 // H  =HYPERLINK(backup demo)

/*  Per-execution memoization (v7)                                     */

/**
 * Apps Script gives every request/trigger a fresh global scope, so these caches live for
 * ONE execution only and can never go stale across requests. Within an execution:
 *  - ss / dayTabs / listsRows / lists / known: immutable-ish lookups. Nothing in this
 *    script renames tabs or edits the Lists tab; the only tabs ever created mid-execution
 *    are "Monthly Archive" / "Automation Log", which are not day tabs, so the day-tab
 *    list stays valid. Callers get copies (lists / known / dayTabs) so they cannot mutate
 *    the cached value.
 *  - logRows: the one cache that CAN go stale, because this execution may append/clear
 *    log rows. It is therefore invalidated in a finally block after every log write
 *    (appendEntries_, appUndoSet, handleEdit) – a read after a write always re-reads the
 *    sheet. appendEntries_ itself never trusts this cache: under the script lock it reads
 *    the log fresh, so a concurrent execution's rows are always seen. snapshotMonth_
 *    likewise reads the log fresh and does not populate this cache.
 * Cached log rows are shared: treat them as read-only (all current callers do).
 */
var CACHE_ = { ss: null, dayTabs: null, listsRows: null, lists: null, known: {}, logRows: null };

/** Drop the cached Workout Log rows after any write to the log in this execution. */
function invalidateLogCache_() { CACHE_.logRows = null; }

/*  Spreadsheet / UI helpers (work bound OR standalone)                */

/** The active spreadsheet when bound / opened from the sheet, else open it by ID (standalone project). Cached per execution. */
function getSS_() {
  if (CACHE_.ss) { return CACHE_.ss; }
  var ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) { ss = null; }
  if (!ss) {
    var propId = '';
    try { propId = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID') || ''; } catch (e) { propId = ''; }
    var targetId = propId || SPREADSHEET_ID;
    if (!targetId) {
      throw new Error('No active spreadsheet found. Bind this script to your Gym Workout Tracker Google Sheet (Extensions > Apps Script) or set SPREADSHEET_ID in Script Properties.');
    }
    ss = SpreadsheetApp.openById(targetId);
  }
  CACHE_.ss = ss;
  return CACHE_.ss;
}

/** SpreadsheetApp.getUi() only exists when running from the sheet (menu / trigger); null in the editor. */
function getUiSafe_() {
  try { return SpreadsheetApp.getUi(); } catch (e) { return null; }
}

/** Alert if a UI is available, otherwise log (so running a function from the editor never crashes). */
function alert_(title, msg) {
  var ui = getUiSafe_();
  if (ui) { ui.alert(title, msg || '', ui.ButtonSet.OK); }
  else { console.log('[Gym Bot] ' + title + (msg ? ': ' + msg : '')); }
}

/*  Menu                                                               */

/** Simple trigger – fires by itself only when the script is BOUND to the sheet. */
function onOpen() { buildMenu(); }

/** Builds the menu. Standalone projects get it through the installable open trigger created by setup(). */
function buildMenu() {
  var ui = getUiSafe_();
  if (!ui) { console.log('[Gym Bot] buildMenu needs the sheet UI – it runs automatically when the sheet opens.'); return; }
  ui
    .createMenu('Gym Bot')
    .addItem("Log today's workout", 'logTodaysWorkout')
    .addItem("Log THIS tab's workout", 'logActiveTabWorkout')
    .addItem('Quick entry form', 'showQuickEntry')
    .addSeparator()
    .addItem('Save last month to Monthly Archive', 'archiveLastMonth')
    .addItem('Save THIS month so far to Monthly Archive', 'archiveThisMonth')
    .addSeparator()
    .addItem('Open Workout Log', 'gotoLog')
    .addItem('Open Analytics', 'gotoAnalytics')
    .addSeparator()
    .addItem('Setup (install auto-timestamp trigger)', 'setup')
    .addToUi();
}

function gotoLog() { activate_(LOG_SHEET); }
function gotoAnalytics() { activate_(ANALYTICS_SHEET); }
function activate_(name) {
  var ss = getSS_();
  var sh = ss.getSheetByName(name);
  if (sh) { ss.setActiveSheet(sh); }
}

/*  Parsing (pure functions – unit tested in node)                     */

/**
 * "10,10,8" -> [10,10,8];  "20x3" -> [20,20,20];  "22.5 kg" -> [22.5];  "" -> []
 * Separators: comma, semicolon, slash, pipe, whitespace.
 */
function parseSeries_(raw) {
  if (raw === null || raw === undefined) { return []; }
  var s = String(raw).replace(/kg|reps?/gi, ' ').trim();
  if (!s) { return []; }
  var tokens = s.split(/[\s,;\/|]+/).filter(function (t) { return t !== ''; });
  var out = [];
  tokens.forEach(function (t) {
    var m = /^(\d+(?:\.\d+)?)[x\u00d7*](\d+)$/i.exec(t);
    if (m) {
      var n = parseInt(m[2], 10);
      if (n < 1 || n > MAX_SETS_PER_SAVE) { throw new Error('"' + t + '": set count must be 1-' + MAX_SETS_PER_SAVE); }
      for (var i = 0; i < n; i++) { out.push(parseFloat(m[1])); }
    } else if (/^\d+(?:\.\d+)?$/.test(t)) {
      out.push(parseFloat(t));
    } else {
      throw new Error('Cannot read "' + t + '"');
    }
  });
  if (out.length > MAX_SETS_PER_SAVE) { throw new Error('More than ' + MAX_SETS_PER_SAVE + ' sets in one entry'); }
  return out;
}

/**
 * Combine weights + reps into sets.
 *  reps "10,10,8" + weights "20,20,22" -> 3 sets
 *  reps "10,10,8" + weights "20"       -> 3 sets at 20
 *  reps "10,10,8" + weights ""         -> 3 bodyweight sets (weight null)
 * Returns [{weight: number|null, reps: number}]. Throws on mismatch.
 */
function buildSets_(weightsRaw, repsRaw) {
  var reps = parseSeries_(repsRaw);
  if (reps.length === 0) { return []; }
  var weights = parseSeries_(weightsRaw);
  if (weights.length > 1 && weights.length !== reps.length) {
    throw new Error('weights (' + weights.length + ') and reps (' + reps.length + ') must match, or give one weight');
  }
  return reps.map(function (r, i) {
    var w = weights.length === 0 ? null : (weights.length === 1 ? weights[0] : weights[i]);
    return { weight: w, reps: r };
  });
}

function describeSets_(sets) {
  return sets.map(function (s) { return (s.weight === null ? 'BW' : s.weight) + '\u00d7' + s.reps; }).join(', ');
}

/*  Dates / ids                                                        */

function todayParts_() {
  var now = new Date();
  return {
    now: now,
    iso: Utilities.formatDate(now, TZ, 'yyyy-MM-dd'),
    dow: parseInt(Utilities.formatDate(now, TZ, 'u'), 10) % 7   // u: 1=Mon..7=Sun -> 0=Sun
  };
}

/** 'yyyy-MM-dd' -> Date at 00:00 in the script time zone (Asia/Kolkata). */
function dateFromIso_(iso) {
  return Utilities.parseDate(String(iso), TZ, 'yyyy-MM-dd');
}

function dayNameFromDate_(d) {
  return DAY_NAME[parseInt(Utilities.formatDate(d, TZ, 'u'), 10) % 7];
}

function newEntryId_(d) {
  return 'GB-' + Utilities.formatDate(d, TZ, 'yyyyMMdd') + '-' +
    Utilities.getUuid().replace(/-/g, '').substring(0, 5).toUpperCase();
}

function findDayTab_(dow) {
  var prefix = DAY_PREFIX[dow];
  var sheets = getSS_().getSheets();
  for (var i = 0; i < sheets.length; i++) {
    var n = sheets[i].getName();
    if (n.indexOf(prefix) === 0 && n !== LOG_SHEET) { return sheets[i]; }
  }
  return null;
}

function isDayTab_(sheet) {
  var n = sheet.getName();
  for (var i = 1; i < 7; i++) { if (n.indexOf(DAY_PREFIX[i] + ' ') === 0) { return true; } }
  return false;
}

/** Exercises of a day tab: [{row, name, plannedSets}] */
function readDayExercises_(sheet) {
  var last = sheet.getLastRow();
  if (last < DAY_FIRST_ROW) { return []; }
  var vals = sheet.getRange(DAY_FIRST_ROW, 1, last - DAY_FIRST_ROW + 1, DAY_COL_NOTES).getDisplayValues();
  var out = [];
  for (var i = 0; i < vals.length; i++) {
    var name = String(vals[i][DAY_COL_EXERCISE - 1]).trim();
    if (!name) { break; }
    out.push({ row: DAY_FIRST_ROW + i, name: name, plannedSets: vals[i][DAY_COL_SETS - 1],
               plannedReps: vals[i][3], rest: vals[i][4],
               weight: vals[i][DAY_COL_WEIGHT - 1], reps: vals[i][DAY_COL_REPS - 1], notes: vals[i][DAY_COL_NOTES - 1] });
  }
  return out;
}

/*  Workout Log access                                                 */

function getLogSheet_() {
  var sh = getSS_().getSheetByName(LOG_SHEET);
  if (!sh) { throw new Error('Tab "' + LOG_SHEET + '" not found.'); }
  return sh;
}

/** Last used row in the log, judged by Timestamp / Exercise / Reps (never the formula columns). One A:I read (v7). */
function lastLogRow_(log) {
  var max = log.getMaxRows();
  if (max < LOG_FIRST_ROW) { return LOG_FIRST_ROW - 1; }
  var n = max - LOG_FIRST_ROW + 1;
  var v = log.getRange(LOG_FIRST_ROW, 1, n, LOG.REPS).getValues();   // A:I in a single call
  for (var i = n - 1; i >= 0; i--) {
    if (v[i][LOG.TS - 1] !== '' || v[i][LOG.EXERCISE - 1] !== '' || v[i][LOG.REPS - 1] !== '') { return LOG_FIRST_ROW + i; }
  }
  return LOG_FIRST_ROW - 1;
}

/** Highest Set # already logged for this exercise on this date (0 if none). v7: appendEntries_ indexes this in one pass; kept for compatibility / tests. */
function maxSetFor_(log, lastRow, iso, exercise) {
  if (lastRow < LOG_FIRST_ROW) { return 0; }
  var n = lastRow - LOG_FIRST_ROW + 1;
  var dates = log.getRange(LOG_FIRST_ROW, LOG.DATE, n, 1).getValues();
  var exs = log.getRange(LOG_FIRST_ROW, LOG.EXERCISE, n, 1).getValues();
  var sets = log.getRange(LOG_FIRST_ROW, LOG.SET, n, 1).getValues();
  var best = 0;
  for (var i = 0; i < n; i++) {
    if (exs[i][0] === exercise && isDate_(dates[i][0]) &&
        Utilities.formatDate(dates[i][0], TZ, 'yyyy-MM-dd') === iso) {
      var s = Number(sets[i][0]);
      if (s > best) { best = s; }
    }
  }
  return best;
}

/**
 * Append set rows.  entries: [{iso, exercise, sets:[{weight,reps}], rpe, notes}]
 * Writes only A:B, D, F:I, K:M – the formula columns C, E, J, N are left alone.
 * Returns number of rows appended.
 */
function appendEntries_(entries) {
  entries = Array.isArray(entries) ? entries : [];
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var log = getLogSheet_();
    var last = lastLogRow_(log);
    // v7 single pass: ONE fresh read of the log (never the readLogRows_ cache – under the
    // lock this must see rows a concurrent execution just wrote) builds both indexes:
    //  - maxSetIndex: "yyyy-MM-dd|Exercise" -> highest Set # already logged that day
    //    (exact maxSetFor_ semantics: exact exercise match, real Date cells only)
    //  - idsByPrefix: "GB-<clientId>-" -> existing Entry IDs in row order, for the
    //    clientIds in THIS call only (exact findIdsByClient_ prefix semantics)
    var maxSetIndex = {}, idsByPrefix = {}, wantedPrefixes = [];
    entries.forEach(function (e) {
      if (e && e.clientId) {
        var p = 'GB-' + e.clientId + '-';
        if (!idsByPrefix.hasOwnProperty(p)) { idsByPrefix[p] = []; wantedPrefixes.push(p); }
      }
    });
    if (last >= LOG_FIRST_ROW) {
      var existingRows = log.getRange(LOG_FIRST_ROW, 1, last - LOG_FIRST_ROW + 1, LOG.ID).getValues();   // A:M
      existingRows.forEach(function (r) {
        var ex = r[LOG.EXERCISE - 1], d = r[LOG.DATE - 1];
        if (isDate_(d)) {
          var k = Utilities.formatDate(d, TZ, 'yyyy-MM-dd') + '|' + ex;
          var sn = Number(r[LOG.SET - 1]);
          if (sn > (maxSetIndex[k] || 0)) { maxSetIndex[k] = sn; }
        }
        if (wantedPrefixes.length) {
          var id = String(r[LOG.ID - 1]);
          wantedPrefixes.forEach(function (p) { if (id.indexOf(p) === 0) { idsByPrefix[p].push(id); } });
        }
      });
    }
    var rows = [];
    var now = new Date();
    entries.forEach(function (e) {
      // idempotent retries from the phone app: same clientId => already saved, return the old ids
      if (e.clientId) {
        var existing = idsByPrefix['GB-' + e.clientId + '-'] || [];
        if (existing.length) { e.duplicate = true; e.entryIds = existing; e.setNumbers = []; return; }
      }
      var d = dateFromIso_(e.iso);
      var day = dayNameFromDate_(d);
      // highest set so far for this exercise/date; the index is updated as sets are queued
      // below, so sets queued earlier in this same call continue the numbering (as in v6)
      var startSet = maxSetIndex[e.iso + '|' + e.exercise] || 0;
      e.entryIds = []; e.setNumbers = [];
      e.sets.forEach(function (s, i) {
        var id = e.clientId ? ('GB-' + e.clientId + '-' + (i + 1)) : newEntryId_(now);
        e.entryIds.push(id); e.setNumbers.push(startSet + i + 1);
        if (startSet + i + 1 > (maxSetIndex[e.iso + '|' + e.exercise] || 0)) {
          maxSetIndex[e.iso + '|' + e.exercise] = startSet + i + 1;   // same-call queue continuation
        }
        rows.push({
          iso: e.iso, exercise: e.exercise, set: startSet + i + 1,
          ts: now, date: d, day: day,
          weight: s.weight === null ? '' : s.weight, reps: s.reps,
          rpe: e.rpe === undefined || e.rpe === null ? '' : e.rpe,
          notes: i === 0 ? (e.notes || '') : '',
          id: id
        });
      });
    });
    if (rows.length === 0) { return 0; }
    var first = last + 1;
    var needed = first + rows.length - 1;
    var oldMax = log.getMaxRows();
    if (needed > oldMax) {
      log.insertRowsAfter(oldMax, needed - oldMax + 50);
      // new rows start unformatted – copy the last row's formats down so dates/numbers keep their look
      try { log.getRange(oldMax, 1, 1, LOG.WEEKSTART).copyTo(log.getRange(oldMax + 1, 1, log.getMaxRows() - oldMax, LOG.WEEKSTART), SpreadsheetApp.CopyPasteType.PASTE_FORMAT, false); } catch (e) {}
    }
    var n = rows.length;
    log.getRange(first, LOG.TS, n, 2).setValues(rows.map(function (r) { return [r.ts, r.date]; }));
    log.getRange(first, LOG.DAY, n, 1).setValues(rows.map(function (r) { return [r.day]; }));
    log.getRange(first, LOG.EXERCISE, n, 4).setValues(rows.map(function (r) { return [r.exercise, r.set, r.weight, r.reps]; }));
    log.getRange(first, LOG.RPE, n, 3).setValues(rows.map(function (r) { return [r.rpe, r.notes, r.id]; }));
    // always stamp the display formats, so a row can never show as a bare "11/28/2026"
    try {
      log.getRange(first, LOG.TS, n, 1).setNumberFormat('dd mmm yyyy hh:mm:ss');
      log.getRange(first, LOG.DATE, n, 1).setNumberFormat('ddd, dd mmm yyyy');
    } catch (e) {}
    SpreadsheetApp.flush();
    return n;
  } finally {
    invalidateLogCache_();   // this execution may have appended rows: later reads must re-read
    lock.releaseLock();
  }
}

/**
 * Entry IDs already saved for a phone-app clientId ('' => none).
 * v7: appendEntries_ builds this index in its single pass; kept for compatibility / tests.
 */
function findIdsByClient_(log, lastRow, clientId) {
  if (lastRow < LOG_FIRST_ROW) { return []; }
  var prefix = 'GB-' + clientId + '-';
  var ids = log.getRange(LOG_FIRST_ROW, LOG.ID, lastRow - LOG_FIRST_ROW + 1, 1).getValues();
  var out = [];
  for (var i = 0; i < ids.length; i++) {
    var v = String(ids[i][0]);
    if (v.indexOf(prefix) === 0) { out.push(v); }
  }
  return out;
}

/**
 * Write set rows to the Workout Log (Timestamp, Date, Day, Exercise, Set #, Weight, Reps, RPE, Notes, Entry ID).
 * The formula columns C, E, J, N are never touched. entries: [{iso, exercise, sets:[{weight,reps}], rpe, notes, clientId?}]
 * Returns {count, ids, setNumbers, duplicate}.
 */
function appendLogRows_(entries) {
  entries = Array.isArray(entries) ? entries : [];
  var n = appendEntries_(entries);
  var ids = [], nums = [], dup = false;
  entries.forEach(function (e) { ids = ids.concat(e.entryIds || []); nums = nums.concat(e.setNumbers || []); if (e.duplicate) { dup = true; } });
  return { count: n, ids: ids, setNumbers: nums, duplicate: dup };
}

/*  Menu action: log the yellow cells of a day tab                     */
function logTodaysWorkout() {
  var t = todayParts_();
  var tab = findDayTab_(t.dow);
  if (!tab) {
    alert_('Rest day', 'No day tab for ' + DAY_NAME[t.dow] + ' \u2013 nothing to log. Use "Quick entry form" to log anything else.');
    return;
  }
  logDayTab_(tab, t.iso);
}

function logActiveTabWorkout() {
  var sh = getSS_().getActiveSheet();
  if (!isDayTab_(sh)) {
    alert_('Open a day tab first', 'Open a day tab (Mon \u2026 Sat), then run this again.');
    return;
  }
  logDayTab_(sh, todayParts_().iso);
}

/** Message to the user: toast (quiet) or dialog. Never throws when there is no UI. */
function notify_(title, msg, quiet) {
  if (quiet) { getSS_().toast(msg, title, 8); return; }
  alert_(title, msg);
}

/**
 * opts.confirm (default true): show a confirm dialog before writing.
 * opts.quiet: use toasts instead of dialogs (used by the checkbox buttons).
 */
function logDayTab_(tab, iso, opts) {
  opts = opts || {};
  var confirm = opts.confirm !== false;
  var ui = getUiSafe_();
  if (confirm && !ui) {
    console.log('[Gym Bot] "Log today\'s workout" must be run from the sheet menu (Gym Bot > Log today\'s workout).');
    return 0;
  }
  var exercises = readDayExercises_(tab);
  var entries = [], problems = [], toClear = [], summary = [];
  exercises.forEach(function (ex) {
    if (!String(ex.reps).trim() && !String(ex.weight).trim() && !String(ex.notes).trim()) { return; }
    if (!String(ex.reps).trim()) {
      problems.push(ex.name + ': Reps done is empty (notes/weight need reps to be logged)');
      return;
    }
    try {
      var sets = buildSets_(ex.weight, ex.reps);
      entries.push({ iso: iso, exercise: ex.name, sets: sets, rpe: null, notes: String(ex.notes).trim() });
      toClear.push(ex.row);
      summary.push(ex.name + ': ' + describeSets_(sets));
    } catch (err) {
      problems.push(ex.name + ': ' + err.message);
    }
  });
  if (entries.length === 0) {
    notify_('Nothing to log',
      (problems.length ? problems.join('\n') : 'Fill Weight (I) and Reps done (J) on ' + tab.getName() + ' first, e.g. weight 20,20,22 and reps 10,10,8.'),
      opts.quiet);
    return 0;
  }
  var totalSets = entries.reduce(function (a, e) { return a + e.sets.length; }, 0);
  if (confirm) {
    var ok = ui.alert('Log ' + totalSets + ' sets from ' + tab.getName() + '?',
      summary.join('\n') + (problems.length ? '\n\nSkipped:\n' + problems.join('\n') : ''), ui.ButtonSet.OK_CANCEL);
    if (ok !== ui.Button.OK) { return 0; }
  }
  var n = appendEntries_(entries);
  toClear.forEach(function (row) {
    tab.getRange(row, DAY_COL_WEIGHT, 1, 3).clearContent();
  });
  var msg = n + ' sets logged (' + entries.length + ' exercises).' +
    (problems.length ? ' Skipped: ' + problems.join('; ') : '') + ' See the Analytics tab.';
  getSS_().toast(msg, 'Gym Bot', 8);
  return n;
}

/*  Quick-entry sidebar                                                */
function showQuickEntry() {
  var ui = getUiSafe_();
  if (!ui) { console.log('[Gym Bot] Quick entry opens from the sheet menu (Gym Bot > Quick entry form).'); return; }
  ui.showSidebar(HtmlService.createHtmlOutputFromFile('QuickEntry').setTitle('Gym Bot \u2013 quick entry'));
}

/** Called by the sidebar on load. */
function getQuickEntryData() {
  var t = todayParts_();
  var tab = findDayTab_(t.dow);
  var today = tab ? readDayExercises_(tab).map(function (e) { return { name: e.name, plannedSets: e.plannedSets }; }) : [];
  return { iso: t.iso, dayName: DAY_NAME[t.dow], tabName: tab ? tab.getName() : '', today: today, all: listsAll_() };
}

/** "Last time" hint shown under the exercise dropdown. */
function getLastEntry(exercise) {
  if (!getSS_().getSheetByName(LOG_SHEET)) { return ''; }
  var v = readLogRows_();   // cached per execution, invalidated after writes (v7)
  if (!v.length) { return 'No history yet'; }
  var latestKey = null, picked = [];
  for (var i = v.length - 1; i >= 0; i--) {
    if (v[i][LOG.EXERCISE - 1] !== exercise || !isDate_(v[i][LOG.DATE - 1])) { continue; }
    var key = Utilities.formatDate(v[i][LOG.DATE - 1], TZ, 'yyyy-MM-dd');
    if (latestKey === null) { latestKey = key; }
    if (key !== latestKey) { break; }
    picked.unshift({ weight: v[i][LOG.WEIGHT - 1] === '' ? null : v[i][LOG.WEIGHT - 1], reps: v[i][LOG.REPS - 1] });
  }
  if (!picked.length) { return 'No history yet'; }
  return 'Last (' + Utilities.formatDate(dateFromIso_(latestKey), TZ, 'dd MMM') + '): ' + describeSets_(picked);
}

/** Called by the sidebar's Save button. p = {exercise, iso, weights, reps, rpe, notes} */
function submitQuickEntry(p) {
  if (!p || !String(p.exercise || '').trim()) { throw new Error('Pick an exercise'); }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.iso || '')) { throw new Error('Pick a date'); }
  var sets = buildSets_(p.weights, p.reps);
  if (!sets.length) { throw new Error('Enter reps, e.g. 10,10,8'); }
  var rpe = null;
  if (p.rpe !== undefined && p.rpe !== null && String(p.rpe).trim() !== '') {
    rpe = Number(p.rpe);
    if (!(rpe >= 1 && rpe <= 10)) { throw new Error('RPE must be 1-10'); }
  }
  var n = appendEntries_([{ iso: p.iso, exercise: p.exercise, sets: sets, rpe: rpe, notes: String(p.notes || '').trim() }]);
  return { count: n, summary: p.exercise + ': ' + describeSets_(sets) };
}

/*  Phone web app (Deploy > New deployment > Web app)                  */

/* ---------- secret key (second layer under access "MYSELF"; the ONLY gate under "Anyone" – see header) ---------- */

function props_() { return PropertiesService.getScriptProperties(); }
function getKey_() { return props_().getProperty(KEY_PROP) || ''; }

/** Constant-time compare so the key can't be guessed byte by byte. */
function keyOk_(given) {
  var k = getKey_();
  given = String(given === undefined || given === null ? '' : given);
  if (!k || given.length !== k.length) { return false; }
  var diff = 0;
  for (var i = 0; i < k.length; i++) { diff |= k.charCodeAt(i) ^ given.charCodeAt(i); }
  return diff === 0;
}
function requireKey_(given) { if (!keyOk_(given)) { throw new Error('Wrong or missing key'); } }

function rand_(n) { return Utilities.getUuid().replace(/-/g, '').slice(0, n).toUpperCase(); }

function ensureKey_() {
  var k = getKey_();
  if (!k) { k = rand_(16) + rand_(16); props_().setProperty(KEY_PROP, k); }
  return k;
}

var EXEC_URL_PROP = 'EXEC_URL';   // the live .../exec link, stored by setExecUrl() so showKey() prints correct links
var EXEC_URL_RE = /^https:\/\/script\.google\.com\/(?:a\/macros\/[^\/]+|macros)\/s\/[A-Za-z0-9_-]+\/exec$/;

/**
 * The live Web app link = the EXEC_URL script property (set once with setExecUrl). ScriptApp.getService().getUrl() is NOT used:
 * from the editor it returns the /dev test link and after a re-deploy it can be a stale deployment ID.
 */
function webAppUrl_() {
  var u = String(props_().getProperty(EXEC_URL_PROP) || '').trim();
  return EXEC_URL_RE.test(u) ? u : '';
}

/** Stores the live link: setExecUrl('https://script.google.com/macros/s/…/exec') = the "Web app URL" from Deploy > Manage deployments. */
function setExecUrl(url) {
  var u = String(url === undefined || url === null ? '' : url).trim();
  if (/\/dev$/.test(u)) { throw new Error('That is the /dev test link. Use the Web app URL from Deploy > Manage deployments (ends with /exec).'); }
  if (!EXEC_URL_RE.test(u)) { throw new Error('Not a Web app link. It must look like https://script.google.com/macros/s/…/exec'); }
  props_().setProperty(EXEC_URL_PROP, u);
  return showKey();
}

/** Logs the key, how to get the right Web app URL, and ready-made links (Run ▸ showKey, then read the Execution log). */
function showKey() {
  var k = ensureKey_(), url = webAppUrl_();
  var base = (url || '<WEB-APP-URL>') + '?key=' + k;
  var msg = 'KEY: ' + k +
    '\nWeb app URL: ' + (url || '(not set yet)') +
    '\nCopy the Web app URL from Deploy \u25B8 Manage deployments (it must end with /exec, NOT /dev) and run setExecUrl(\'<that URL>\') once so these links are always right. ' +
    'Apps Script cannot read its own live /exec link reliably.' +
    '\nApp (home screen): ' + base +
    '\nShortcut – exercises: ' + base + '&action=exercises' +
    '\nShortcut – last time: ' + base + '&action=last&field=weight&exercise=…' +
    '\nShortcut – today plan: ' + base + '&action=plan' +
    '\nShortcut – log: ' + base + '&exercise=…&weight=…&reps=…' +
    '\nShortcut – QUICK (exercise picked for you): ' + base + '&action=quick&weight=…&reps=…';
  console.log(msg);
  return msg;
}

/** Makes a NEW key. The old home-screen link and the Shortcut stop working until you paste the new key. */
function rotateKey() {
  props_().deleteProperty(KEY_PROP);
  return showKey();
}

/* ---------- web endpoints ---------- */

function text_(s) { return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.TEXT); }
function safeJson_(v) { return JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'); }

function lockedPage_() {
  var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="color-scheme" content="light dark"><style>' +
    ':root{--bg:#ffffff;--card:#f5f7fb;--text:#0f172a;--mute:#64748b;--accent:#4f46e5;--code-bg:#eef2ff}' +
    '@media (prefers-color-scheme: light){:root{--bg:#ffffff;--card:#f5f7fb;--text:#0f172a;--mute:#64748b;--accent:#4f46e5;--code-bg:#eef2ff}}' +
    '@media (prefers-color-scheme: dark){:root{--bg:#0a0f1c;--card:#121a2b;--text:#eef2ff;--mute:#94a3b8;--accent:#818cf8;--code-bg:#1e293b}}' +
    'html,body{margin:0;height:100%;background:var(--bg);color:var(--text);font-family:"Comic Sans MS","Comic Neue",cursive,sans-serif}' +
    '.w{min-height:100%;display:flex;align-items:center;justify-content:center;padding:calc(24px + env(safe-area-inset-top)) 24px calc(24px + env(safe-area-inset-bottom));box-sizing:border-box}' +
    '.c{max-width:360px;background:var(--card);border-radius:22px;padding:28px 22px;text-align:center;box-shadow:0 8px 28px rgba(0,0,0,.12)}' +
    'h1{font-size:22px;margin:8px 0 10px}p{color:var(--mute);font-size:15px;line-height:1.5;margin:8px 0}b{color:var(--accent)}' +
    'code{font-size:13px;color:var(--accent);background:var(--code-bg);padding:2px 6px;border-radius:6px}' +
    '</style></head><body><div class="w"><div class="c"><div style="font-size:44px">\uD83D\uDD12</div><h1>Locked</h1>' +
    '<p>This page needs your secret key.</p>' +
    '<p>In Apps Script pick <code>showKey</code> \u25B8 Run, then copy the <b>App (home screen)</b> line from the Execution log. It ends with <code>/exec?key=\u2026</code></p>' +
    '<p>Open that link in Safari \u2192 Share \u25B8 Add to Home Screen.</p>' +
    '<p>Use the /exec link, not /dev.</p></div></div></body></html>';
  return HtmlService.createHtmlOutput(html).setTitle(APP_TITLE);
}

/**
 * GET /exec
 *   ?key=KEY                                   -> the phone app
 *   ?key=KEY&action=today                      -> plain text, today's exercises one per line (Shortcut "Choose from List")
 *   ?key=KEY&action=plan                       -> plain text, today's plan with sets x reps and rest (Show Result)
 *   ?key=KEY&exercise=..&weight=..&reps=..     -> logs sets, plain-text reply (Shortcut)
 *   no / wrong key                             -> locked page / "Wrong key", nothing read or written
 * (Under access "MYSELF" Google sign-in happens before this runs; the plain-text actions
 *  need access "Anyone" + key to be reachable from a Shortcut HTTP request – see header.)
 */
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action !== undefined) { return text_(shortcutAction_(p)); }
  if (p.exercise !== undefined) { return text_(quickLog_(p)); }
  if (!keyOk_(p.key)) { return lockedPage_(); }
  var tpl = HtmlService.createTemplateFromFile('App');
  tpl.key = safeJson_(String(p.key));
  var out = tpl.evaluate().setTitle(APP_TITLE);
  // Only these three are allowed by HtmlService; anything else throws "meta tag not allowed".
  var tags = [
    ['viewport', 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover'],
    ['apple-mobile-web-app-capable', 'yes'],
    ['apple-mobile-web-app-title', APP_TITLE]
  ];
  tags.forEach(function (t) {
    try { out.addMetaTag(t[0], t[1]); } catch (err) { console.log('[Gym Bot] skipped meta tag ' + t[0]); }
  });
  return out;
}

/** Shortcut POST: JSON body {"key":"…","exercise":"…","weight":60,"reps":"10,10,8"} or form fields; ?key= in the URL works too. */
function doPost(e) {
  var q = {};
  var p = (e && e.parameter) || {};
  Object.keys(p).forEach(function (k) { q[k] = p[k]; });
  var body = e && e.postData && e.postData.contents;
  if (body) {
    try {
      var j = JSON.parse(body);
      if (j && typeof j === 'object') { Object.keys(j).forEach(function (k) { q[k] = j[k]; }); }
    } catch (err) { /* form-encoded bodies are already in e.parameter */ }
  }
  if (q.action !== undefined) { return text_(shortcutAction_(q)); }
  return text_(quickLog_(q));
}

/** Raw Lists rows [[name, muscle], ...] from row 2 – read once per execution and cached (v7). */
function listsRows_() {
  if (CACHE_.listsRows) { return CACHE_.listsRows; }
  var rows = [];
  var lists = getSS_().getSheetByName(LISTS_SHEET);
  if (lists && lists.getLastRow() > 1) {
    rows = lists.getRange(2, 1, lists.getLastRow() - 1, 2).getValues();
  }
  CACHE_.listsRows = rows;
  return rows;
}

/** [{name, muscle}] exactly as the sidebar / appInit catalogue has always returned it (from the cached Lists read). */
function listsAll_() {
  var all = [];
  listsRows_().forEach(function (r) {
    if (r[0]) { all.push({ name: String(r[0]), muscle: String(r[1]) }); }
  });
  return all;
}

/** {name: muscle} + ordered names from the Lists tab. Derived from the cached Lists read; callers get copies. */
function listsMap_() {
  if (!CACHE_.lists) {
    var out = { names: [], muscleOf: {} };
    listsRows_().forEach(function (r) {
      var n = String(r[0] || '').trim();
      if (n && !out.muscleOf.hasOwnProperty(n)) { out.names.push(n); out.muscleOf[n] = String(r[1] || 'Other'); }
    });
    CACHE_.lists = out;
  }
  var muscleOf = {};
  Object.keys(CACHE_.lists.muscleOf).forEach(function (k) { muscleOf[k] = CACHE_.lists.muscleOf[k]; });
  return { names: CACHE_.lists.names.slice(), muscleOf: muscleOf };
}

/** "squat" -> "Barbell Squats"-style exact name if it exists (case/space-insensitive), else the text as typed. */
function canonicalExercise_(name, known) {
  var k = String(name).toLowerCase().replace(/\s+/g, ' ').trim();
  for (var i = 0; i < known.length; i++) { if (known[i].toLowerCase().replace(/\s+/g, ' ').trim() === k) { return known[i]; } }
  return String(name).replace(/\s+/g, ' ').trim();
}

/** Every exercise name: today's plan first, then all day tabs, then Lists (no duplicates). Cached per execution by todayFirst (v7); callers get a copy. */
function knownExercises_(todayFirst) {
  var key = JSON.stringify(todayFirst || []);
  if (CACHE_.known.hasOwnProperty(key)) { return CACHE_.known[key].slice(); }
  var seen = {}, out = [];
  function add(n) { n = String(n || '').trim(); if (n && !seen[n.toLowerCase()]) { seen[n.toLowerCase()] = 1; out.push(n); } }
  (todayFirst || []).forEach(add);
  planFrom_().forEach(function (d) { d.exercises.forEach(function (x) { add(x.name); }); });
  listsMap_().names.forEach(add);
  CACHE_.known[key] = out;
  return out.slice();
}

/**
 * Shortcut ?action=exercises | today | last | plan | all | log. Plain text, no trailing newline.
 *   exercises (= today) -> today's exercise names, one per line (feeds "Choose from List"; rest day: every exercise)
 *   last  -> &exercise=X: last session "60×10,10,8"; &field=weight / reps for an Ask for Input default answer
 *   plan  -> today's plan to read: title, then "Exercise \u00B7 4 \u00D7 6-10 \u00B7 rest 120s" per line (Show Result)
 *   all   -> every known exercise name
 *   quick -> &weight=60&reps=10 (or just &reps=10): the exercise is picked automatically, see quickAuto_
 */
function shortcutAction_(q) {
  q = q || {};
  if (!getKey_()) { return '\u26A0\uFE0F Not set up \u2013 run setup() in Apps Script first'; }
  if (!keyOk_(q.key)) { return '\u26D4 Wrong key \u2013 check the key in your Shortcut'; }
  var action = String(q.action || '').toLowerCase();
  try {
    if (action === 'log' || action === 'add') { return quickLog_(q); }     // same as ?exercise=..&weight=..&reps=..
    if (action === 'quick') { return quickAuto_(q); }                      // ?action=quick&weight=60&reps=10 -> exercise picked for you
    if (action === 'last') { return lastText_(q.exercise, q.field); }
    if (action === 'today' || action === 'exercises') {
      var tab = findDayTab_(todayParts_().dow);
      var names = tab ? readDayExercises_(tab).map(function (x) { return x.name; }) : [];
      if (!names.length) { names = knownExercises_([]); }          // rest day: offer everything
      return names.join('\n');
    }
    if (action === 'plan') {
      var t = findDayTab_(todayParts_().dow);
      var ex = t ? readDayExercises_(t) : [];
      if (!ex.length) { return '\uD83D\uDECC Rest day \u2013 nothing planned today'; }
      var title = String(t.getRange(1, 1).getDisplayValues()[0][0] || '').trim() || t.getName();
      return title + '\n' + ex.map(function (x, i) {
        var sr = [String(x.plannedSets || '').trim(), String(x.plannedReps || '').trim()].filter(function (z) { return z; }).join(' \u00D7 ');
        var rest = String(x.rest || '').trim();
        return (i + 1) + '. ' + x.name + (sr ? ' \u00B7 ' + sr : '') + (rest ? ' \u00B7 rest ' + rest : '');
      }).join('\n');
    }
    if (action === 'all') { return knownExercises_([]).join('\n'); }
    return '\u26A0\uFE0F Unknown action "' + action + '" (use quick, exercises, last, plan, all or log)';
  } catch (e) {
    return '\u26A0\uFE0F ' + e.message;
  }
}

/**
 * ?action=last&exercise=X  -> "60\u00D710,10,8" (or "20\u00D710, 22\u00D78" when weights differ, "BW\u00D715,15" for bodyweight)
 *   &field=weight -> "60"  (Shortcut "Ask for Input" default answer; "0" = bodyweight; "" = never done)
 *   &field=reps   -> "10,10,8"
 * Last session = the most recent date the exercise was logged; sets in Set # order.
 */
function lastText_(exercise, field) {
  var name = String(exercise || '').replace(/\s+/g, ' ').trim();
  if (!name) { return field ? '' : '\u26A0\uFE0F Add &exercise=\u2026'; }
  name = canonicalExercise_(name, knownExercises_([]));
  var want = name.toLowerCase();
  var rows = readLogRows_(), best = null, sets = [];
  rows.forEach(function (r) {
    var d = r[LOG.DATE - 1], reps = Number(r[LOG.REPS - 1]);
    var ex = String(r[LOG.EXERCISE - 1]).replace(/\s+/g, ' ').trim();
    if (ex.toLowerCase() !== want || !isDate_(d) || !(reps > 0)) { return; }
    name = ex;
    var iso = isoOf_(d);
    var w = r[LOG.WEIGHT - 1] === '' ? null : Number(r[LOG.WEIGHT - 1]);
    if (best === null || iso > best) { best = iso; sets = []; }
    if (iso === best) { sets.push({ set: Number(r[LOG.SET - 1]) || 0, weight: w, reps: reps }); }
  });
  if (!sets.length) { return field ? '' : 'No history yet for ' + name; }
  sets.sort(function (a, b) { return a.set - b.set; });
  var f = String(field || '').toLowerCase();
  var top = sets.reduce(function (a, x) { return (x.weight || 0) > (a.weight || 0) ? x : a; }, sets[0]);
  if (f === 'weight') { return top.weight === null ? '0' : fmtNum_(top.weight); }
  if (f === 'reps') { return sets.map(function (x) { return x.reps; }).join(','); }
  var same = sets.every(function (x) { return x.weight === sets[0].weight; });
  return same ? (sets[0].weight === null ? 'BW' : fmtNum_(sets[0].weight)) + '\u00D7' + sets.map(function (x) { return x.reps; }).join(',')
              : describeSets_(sets);
}

/** "62,5" (comma decimal from an iPhone keypad) -> "62.5", unless it really is 2 weights for 2 sets. */
function normalizeWeight_(w, repsCount) {
  w = String(w === undefined || w === null ? '' : w).replace(/kg/gi, '').trim();
  // "62,5" / "62,25" are decimals; "60,70" is two weights (one per set)
  if (repsCount !== 2 && (/^\d+,\d$/.test(w) || /^\d+,(25|50|75)$/.test(w))) { w = w.replace(',', '.'); }
  return w;
}

function fmtNum_(n) { return String(Math.round(n * 100) / 100); }

/**
 * Shortcut quick-log. q = {key, exercise, weight?, reps, rpe?, rid?, notes?}. Never throws: always one line of text.
 * Appends through appendLogRows_ (formula columns C, E, J, N are never written).
 */
function quickLog_(q) {
  q = q || {};
  if (!getKey_()) { return '\u26A0\uFE0F Not set up \u2013 run setup() in Apps Script first'; }
  if (!keyOk_(q.key)) { return '\u26D4 Wrong key \u2013 nothing saved'; }
  var ex = String(q.exercise || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!ex) { return '\u26A0\uFE0F Pick an exercise \u2013 nothing saved'; }
  var sets, rpe = null;
  try {
    var repsRaw = String(q.reps === undefined || q.reps === null ? '' : q.reps).trim();
    sets = buildSets_(normalizeWeight_(q.weight, parseSeries_(repsRaw).length), repsRaw);
    if (!sets.length) { throw new Error('Reps missing (e.g. 10,10,8)'); }
    // the Shortcut's number box can't be left empty: 0 kg on every set = bodyweight
    if (sets.every(function (s) { return s.weight === 0; })) { sets.forEach(function (s) { s.weight = null; }); }
    if (sets.length > MAX_SETS_PER_SAVE) { throw new Error('1-' + MAX_SETS_PER_SAVE + ' sets per save'); }
    sets.forEach(function (s) {
      if (!(s.reps >= 1 && s.reps <= 500) || Math.floor(s.reps) !== s.reps) { throw new Error('Reps must be whole numbers'); }
      if (s.weight !== null && !(s.weight >= 0 && s.weight <= 1000)) { throw new Error('Weight must be 0-1000 kg'); }
    });
    if (q.rpe !== undefined && q.rpe !== null && String(q.rpe).trim() !== '') {
      rpe = Number(String(q.rpe).replace(',', '.'));
      if (!(rpe >= 1 && rpe <= 10)) { throw new Error('RPE must be 1-10'); }
    }
  } catch (e) {
    return '\u26A0\uFE0F ' + e.message + ' \u2013 nothing saved';
  }
  var clientId = '';
  if (q.rid !== undefined && q.rid !== null) {
    var rid = String(q.rid).replace(/[^A-Za-z0-9]/g, '').slice(0, 23);
    if (rid.length >= 4) { clientId = 'S' + rid; }
  }
  try {
    var t = todayParts_();
    var logged = {};
    readLogRows_().forEach(function (r) { var n = String(r[LOG.EXERCISE - 1] || '').trim(); if (n) { logged[n] = 1; } });
    ex = canonicalExercise_(ex, knownExercises_([]).concat(Object.keys(logged)));   // "hammer curl" -> "Hammer Curl" 
    var entry = { iso: t.iso, exercise: ex, sets: sets, rpe: rpe, notes: String(q.notes || '').trim().slice(0, 300) };
    if (clientId) { entry.clientId = clientId; }
    var res = appendLogRows_([entry]);
    var today = loggedOn_(readLogRows_(), t.iso).length;
    var same = sets.every(function (s) { return s.weight === sets[0].weight; });
    var what = same ? (sets[0].weight === null ? 'BW' : fmtNum_(sets[0].weight)) + '\u00D7' + sets.map(function (s) { return s.reps; }).join(',')
                    : describeSets_(sets);
    var n = sets.length + (sets.length === 1 ? ' set' : ' sets');
    if (res.duplicate) { return 'Already saved \u00B7 ' + ex + ' ' + what + ' \u00B7 today ' + today + ' sets'; }
    return ex + ' ' + what + ' saved \u00B7 ' + n + ' \u00B7 today ' + today + ' sets';
  } catch (e) {
    console.log('[Gym Bot] quickLog failed: ' + e);
    return '\u26A0\uFE0F Could not save (' + e.message + ') \u2013 try again';
  }
}

/* ---------- extreme-fast quick log: action=quick ---------- */

var QUICK_WINDOW_MIN = 90;   // "the exercise I just did" = last set logged within 90 minutes
var QUICK_EQUIPMENT = /^(barbell|dumbbells?|machine|cable|smith|ez[- ]?bar|seated|standing|lever|weighted)\s+/i;

/** "Barbell Bench Press" -> "Bench Press", "Incline Dumbbell Press" stays (max 2 words) – keeps the reply tiny. */
function shortExercise_(name) {
  var n = String(name || '').replace(/\s+/g, ' ').trim();
  var guard = 0; while (QUICK_EQUIPMENT.test(n) && n.split(' ').length > 1 && guard++ < 3) { n = n.replace(QUICK_EQUIPMENT, ''); }
  return n.split(' ').slice(0, 2).join(' ');
}

/** Planned number of sets from "4", "3-4" (upper bound), "4 sets"; 3 when the plan has no number. */
function plannedSetCount_(v) {
  var m = String(v === undefined || v === null ? '' : v).match(/\d+/g);
  if (!m) { return 3; }
  return Math.max.apply(null, m.map(Number)) || 3;
}

/** Weight of the most recent logged set of this exercise: number (kg), null = bodyweight, undefined = never logged. */
function lastWeightFor_(rows, ex) {
  var want = String(ex).replace(/\s+/g, ' ').trim().toLowerCase(), best = null, bestKey = '';
  rows.forEach(function (r) {
    var d = r[LOG.DATE - 1], reps = Number(r[LOG.REPS - 1]);
    if (!isDate_(d) || !(reps > 0) || String(r[LOG.EXERCISE - 1]).replace(/\s+/g, ' ').trim().toLowerCase() !== want) { return; }
    var key = isoOf_(d) + ('000' + (Number(r[LOG.SET - 1]) || 0)).slice(-4);
    if (key >= bestKey) { bestKey = key; best = r[LOG.WEIGHT - 1] === '' ? null : Number(r[LOG.WEIGHT - 1]); }
  });
  return bestKey ? best : undefined;
}

/**
 * Which exercise does a quick set belong to?  (pure given the rows – unit tested)
 *   1. the last exercise logged within 90 minutes, if it is in today's plan and still has sets to go
 *   2. otherwise the first exercise of today's plan with fewer logged sets than planned
 *   3. otherwise (rest day / plan finished) the last exercise logged within 90 minutes, extra sets
 * Returns {name, reason} or null.
 */
function pickQuickExercise_(plan, rows, todayIso, now) {
  var done = {};
  loggedOn_(rows, todayIso).forEach(function (x) { var k = x.exercise.toLowerCase(); done[k] = (done[k] || 0) + 1; });
  var recent = null, bestTs = 0;
  rows.forEach(function (r) {
    var ts = r[LOG.TS - 1], ex = String(r[LOG.EXERCISE - 1] || '').trim();
    if (!ex || !isDate_(ts) || !(Number(r[LOG.REPS - 1]) > 0)) { return; }
    var age = (now.getTime() - ts.getTime()) / 60000;
    if (age >= -5 && age <= QUICK_WINDOW_MIN && ts.getTime() >= bestTs) { bestTs = ts.getTime(); recent = ex; }
  });
  var open = function (x) { return (done[x.name.toLowerCase()] || 0) < plannedSetCount_(x.plannedSets); };
  if (recent) {
    var inPlan = plan.filter(function (x) { return x.name.toLowerCase() === recent.toLowerCase(); })[0];
    if (inPlan && open(inPlan)) { return { name: inPlan.name, reason: 'recent' }; }
  }
  var next = plan.filter(open)[0];
  if (next) { return { name: next.name, reason: 'plan' }; }
  if (recent) { return { name: recent, reason: 'extra' }; }
  return null;
}

/**
 * ?action=quick&weight=60&reps=10   (also  &reps=10  alone, or &reps=10,8  for 2 sets)
 * The exercise is picked for you (see pickQuickExercise_), weight defaults to that exercise's last weight,
 * date/time are now (IST). &exercise=X overrides the pick; &rid=… makes a retried tap idempotent.
 * Reply (tiny): "\u2705 Bench Press 60\u00D710 \u00B7 set 3". Never throws.
 */
function quickAuto_(q) {
  q = q || {};
  if (!getKey_()) { return '\u26A0\uFE0F Not set up \u2013 run setup() in Apps Script first'; }
  if (!keyOk_(q.key)) { return '\u26D4 Wrong key \u2013 nothing saved'; }
  var repsRaw = String(q.reps === undefined || q.reps === null ? '' : q.reps).trim();
  if (!repsRaw) { return '\u26A0\uFE0F Reps missing \u2013 nothing saved'; }
  try {
    var t = todayParts_(), rows = readLogRows_();
    var tab = findDayTab_(t.dow), plan = tab ? readDayExercises_(tab) : [];
    var ex = String(q.exercise || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (ex) {
      var seenNames = {}; rows.forEach(function (r) { var n = String(r[LOG.EXERCISE - 1] || '').trim(); if (n) { seenNames[n] = 1; } });
      ex = canonicalExercise_(ex, knownExercises_([]).concat(Object.keys(seenNames)));   // "plank" -> "Plank"
    } else {
      var pick = pickQuickExercise_(plan, rows, t.iso, t.now);
      if (!pick) { return '\u26A0\uFE0F No exercise for today \u2013 add &exercise=\u2026 (nothing saved)'; }
      ex = pick.name;
    }
    var wRaw = String(q.weight === undefined || q.weight === null ? '' : q.weight).trim();
    if (wRaw === '') {                                   // reps only -> that exercise's last weight (bodyweight if never weighted)
      var lw = lastWeightFor_(rows, ex);
      wRaw = (lw === undefined || lw === null) ? '' : fmtNum_(lw);
    }
    var sets = buildSets_(normalizeWeight_(wRaw, parseSeries_(repsRaw).length), repsRaw);
    if (!sets.length) { throw new Error('Reps missing'); }
    if (sets.every(function (s) { return s.weight === 0; })) { sets.forEach(function (s) { s.weight = null; }); }
    if (sets.length > MAX_SETS_PER_SAVE) { throw new Error('1-' + MAX_SETS_PER_SAVE + ' sets per save'); }
    sets.forEach(function (s) {
      if (!(s.reps >= 1 && s.reps <= 500) || Math.floor(s.reps) !== s.reps) { throw new Error('Reps must be whole numbers'); }
      if (s.weight !== null && !(s.weight >= 0 && s.weight <= 1000)) { throw new Error('Weight must be 0-1000 kg'); }
    });
    var entry = { iso: t.iso, exercise: ex, sets: sets, rpe: null, notes: String(q.notes || '').trim().slice(0, 300) };
    if (q.rid !== undefined && q.rid !== null) {
      var rid = String(q.rid).replace(/[^A-Za-z0-9]/g, '').slice(0, 23);
      if (rid.length >= 4) { entry.clientId = 'S' + rid; }
    }
    var res = appendLogRows_([entry]);
    if (res.duplicate) { return '\u2705 already saved'; }
    var same = sets.every(function (s) { return s.weight === sets[0].weight; });
    var what = same ? (sets[0].weight === null ? 'BW' : fmtNum_(sets[0].weight)) + '\u00D7' + sets.map(function (s) { return s.reps; }).join(',') : describeSets_(sets);
    var nums = res.setNumbers.length ? res.setNumbers : [1];
    var label = nums.length > 1 ? 'sets ' + nums[0] + '\u2013' + nums[nums.length - 1] : 'set ' + nums[0];
    return '\u2705 ' + shortExercise_(ex) + ' ' + what + ' \u00B7 ' + label;
  } catch (e) {
    console.log('[Gym Bot] quick failed: ' + e);
    return '\u26A0\uFE0F ' + e.message + ' \u2013 nothing saved';
  }
}

/* ---------- plan (day tabs) ---------- */

/** =HYPERLINK("url","label") -> {url, label}; plain URL text works too. */
function parseHyperlink_(formula, display) {
  var f = String(formula || ''), d = String(display || '').trim();
  var m = /HYPERLINK\(\s*"([^"]+)"\s*(?:[,;]\s*"([^"]*)")?/i.exec(f);
  if (m) { return { url: m[1], label: m[2] || d || 'Open' }; }
  if (/^https?:\/\//i.test(d)) { return { url: d, label: 'Open' }; }
  return { url: '', label: d };
}

/** One day tab -> {dow, short, tab, title, sub, tip, exercises:[{n,name,sets,reps,rest,cue,link,linkLabel,alt,altLabel}]} */
function planDay_(sh, dow) {
  var day = { dow: dow, short: DAY_PREFIX[dow], day: DAY_NAME[dow], tab: sh.getName(), title: '', tip: '', exercises: [] };
  day.title = String(sh.getRange(1, 1).getDisplayValues()[0][0] || '').trim() || sh.getName();
  var last = sh.getLastRow();
  if (last < DAY_FIRST_ROW) { return day; }
  var n = last - DAY_FIRST_ROW + 1;
  var rng = sh.getRange(DAY_FIRST_ROW, 1, n, DAY_COL_ALT);
  var disp = rng.getDisplayValues();
  var form = rng.getFormulas();
  for (var i = 0; i < n; i++) {
    var name = String(disp[i][DAY_COL_EXERCISE - 1]).trim();
    if (!name) {
      for (var j = i + 1; j < n; j++) {
        var t = String(disp[j][0]).trim();
        if (t) { if (t.indexOf('\uD83D\uDE80') !== 0) { day.tip = t; } break; }
      }
      break;
    }
    var a = parseHyperlink_(form[i][DAY_COL_LINK - 1], disp[i][DAY_COL_LINK - 1]);
    var b = parseHyperlink_(form[i][DAY_COL_ALT - 1], disp[i][DAY_COL_ALT - 1]);
    day.exercises.push({ n: day.exercises.length + 1, name: name, sets: disp[i][DAY_COL_SETS - 1], reps: disp[i][3], rest: disp[i][4],
                         cue: disp[i][DAY_COL_CUE - 1], link: a.url, linkLabel: a.label, alt: b.url, altLabel: b.label });
  }
  return day;
}

/** Every day tab, Monday..Saturday. */
function planFrom_() {
  var out = [];
  dayTabsList_().forEach(function (t) {
    var sh = getSS_().getSheetByName(t.name);
    if (sh) { out.push(planDay_(sh, t.dow)); }
  });
  return out;
}

/** Planned working sets per muscle per week, from the plan. {Chest: 17, ...} */
function plannedByMuscle_(plan, muscleOf) {
  var out = {};
  (plan || []).forEach(function (d) {
    d.exercises.forEach(function (x) {
      var m = muscleOf[x.name] || 'Other';
      var n = parseInt(x.sets, 10);
      if (n > 0) { out[m] = (out[m] || 0) + n; }
    });
  });
  return out;
}

/* ---------- chart data (Stats screen) ---------- */

function e1rm_(w, reps) { return w > 0 && reps > 0 ? Math.round(w * (1 + reps / 30) * 10) / 10 : 0; }   // Epley

function addDaysIso_(iso, n) { return isoOf_(new Date(dateFromIso_(iso).getTime() + n * 86400000 + 3 * 3600000)); }

/**
 * Series for the app charts. Only days with logged sets count.
 *  volume:   last 20 workouts [{iso, v}]
 *  week:     {labels Mon..Sun, thisWeek[7] (null = still to come), lastWeek[7]}
 *  e1rm:     {names (most logged weighted lifts first), byEx {name: [{iso, v}] last 30 workouts}}
 *  muscles:  this week [{m, sets, days, planned, target}]  (target = MUSCLE_TARGET_DAYS sessions)
 *  weekday:  all-time volume + workouts per weekday (Mon..Sun)
 *  split:    sets per muscle, last 28 days [{m, sets}]
 */
function chartData_(rows, todayIso, muscleOf, planned) {
  muscleOf = muscleOf || {}; planned = planned || {};
  var d0 = dateFromIso_(todayIso);
  var dow = (parseInt(Utilities.formatDate(d0, TZ, 'u'), 10) + 6) % 7;     // Monday = 0
  var weekStart = addDaysIso_(todayIso, -dow), lastStart = addDaysIso_(weekStart, -7), since28 = addDaysIso_(todayIso, -27);
  var thisIso = [], lastIso = [];
  for (var i = 0; i < 7; i++) { thisIso.push(addDaysIso_(weekStart, i)); lastIso.push(addDaysIso_(lastStart, i)); }
  var days = {}, ex = {}, exCount = {}, mus = {}, split = {};
  rows.forEach(function (r) {
    var d = r[LOG.DATE - 1], reps = Number(r[LOG.REPS - 1]);
    if (!isDate_(d) || !(reps > 0)) { return; }
    var iso = isoOf_(d);
    var name = String(r[LOG.EXERCISE - 1] || '');
    var w = r[LOG.WEIGHT - 1] === '' ? 0 : Number(r[LOG.WEIGHT - 1]) || 0;
    var m = String(r[LOG.MUSCLE - 1] || '') || muscleOf[name] || 'Other';
    days[iso] = (days[iso] || 0) + w * reps;
    if (w > 0 && name) {
      var e = e1rm_(w, reps);
      ex[name] = ex[name] || {};
      if (!(ex[name][iso] >= e)) { ex[name][iso] = e; }
      exCount[name] = (exCount[name] || 0) + 1;
    }
    if (iso >= weekStart && iso <= thisIso[6]) {
      mus[m] = mus[m] || { sets: 0, days: {} };
      mus[m].sets += 1; mus[m].days[iso] = 1;
    }
    if (iso >= since28 && iso <= todayIso) { split[m] = (split[m] || 0) + 1; }
  });
  var list = Object.keys(days).sort();
  var R = function (v) { return Math.round(v); };
  var out = {};
  out.volume = list.slice(-20).map(function (k) { return { iso: k, v: R(days[k]) }; });
  out.week = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], weekStart: weekStart, lastStart: lastStart,
    thisWeek: thisIso.map(function (k, i) { return i > dow ? null : R(days[k] || 0); }),
    lastWeek: lastIso.map(function (k) { return R(days[k] || 0); })
  };
  out.week.thisTotal = out.week.thisWeek.reduce(function (a, b) { return a + (b || 0); }, 0);
  out.week.lastTotal = out.week.lastWeek.reduce(function (a, b) { return a + b; }, 0);
  // same days of last week (Mon..today) – a fair comparison mid-week
  out.week.lastToDate = out.week.lastWeek.slice(0, dow + 1).reduce(function (a, b) { return a + b; }, 0);
  var names = Object.keys(ex).sort(function (a, b) { return (exCount[b] - exCount[a]) || (a < b ? -1 : 1); });
  var byEx = {};
  names.forEach(function (n) {
    byEx[n] = Object.keys(ex[n]).sort().slice(-30).map(function (k) { return { iso: k, v: ex[n][k] }; });
  });
  out.e1rm = { names: names, byEx: byEx };
  var ms = {};
  Object.keys(planned).forEach(function (m) { ms[m] = 1; });
  Object.keys(mus).forEach(function (m) { ms[m] = 1; });
  out.muscles = Object.keys(ms).map(function (m) {
    var x = mus[m] || { sets: 0, days: {} };
    return { m: m, sets: x.sets, days: Object.keys(x.days).length, planned: planned[m] || 0, target: MUSCLE_TARGET_DAYS };
  }).sort(function (a, b) { return (b.planned - a.planned) || (b.sets - a.sets) || (a.m < b.m ? -1 : 1); });
  var wv = [0, 0, 0, 0, 0, 0, 0], wn = [0, 0, 0, 0, 0, 0, 0];
  list.forEach(function (k) {
    var i = (parseInt(Utilities.formatDate(dateFromIso_(k), TZ, 'u'), 10) + 6) % 7;
    wv[i] += days[k]; wn[i] += 1;
  });
  out.weekday = { labels: out.week.labels, volume: wv.map(R), workouts: wn };
  out.split = Object.keys(split).map(function (m) { return { m: m, sets: split[m] }; }).sort(function (a, b) { return b.sets - a.sets; });
  out.todayIdx = dow;
  return out;
}

/** Map any sheet muscle label into one of Modern's 6 radar axes. */
function radarBucket_(muscle) {
  var s = String(muscle || '').toLowerCase();
  if (/back|lat|trap|rhomboid|pull/.test(s)) { return 'Back'; }
  if (/chest|pec/.test(s)) { return 'Chest'; }
  if (/core|abs|abdom|oblique|plank/.test(s)) { return 'Core'; }
  if (/shoulder|delt/.test(s)) { return 'Shoulders'; }
  if (/arm|bicep|tricep|forearm|curl|pushdown|extension/.test(s)) { return 'Arms'; }
  if (/leg|quad|ham|glute|calf|calves|squat|lunge|deadlift/.test(s)) { return 'Legs'; }
  return 'Core';
}

/**
 * stats bundle: per-day calendar map + 6-axis muscle radar & period
 * comparisons for Last 7 days, Last 30 days, and All time.
 */
function radarStats_(rows, todayIso, muscleOf) {
  muscleOf = muscleOf || {};
  var AXES = ['Back', 'Chest', 'Core', 'Shoulders', 'Arms', 'Legs'];
  function blankAxes() {
    var o = {}; AXES.forEach(function (a) { o[a] = 0; }); return o;
  }
  function emptyWin() {
    return { cur: blankAxes(), prev: blankAxes(),
             curDays: {}, prevDays: {},
             sets: 0, prevSets: 0, volume: 0, prevVolume: 0 };
  }
  var d7Start = addDaysIso_(todayIso, -6), d7Prev = addDaysIso_(todayIso, -13);
  var d30Start = addDaysIso_(todayIso, -29), d30Prev = addDaysIso_(todayIso, -59);
  var wins = { d7: emptyWin(), d30: emptyWin(), all: emptyWin() };
  var days = {};

  rows.forEach(function (r) {
    var d = r[LOG.DATE - 1], reps = Number(r[LOG.REPS - 1]);
    if (!isDate_(d) || !(reps > 0)) { return; }
    var iso = isoOf_(d);
    var name = String(r[LOG.EXERCISE - 1] || '');
    var w = r[LOG.WEIGHT - 1] === '' ? 0 : Number(r[LOG.WEIGHT - 1]) || 0;
    var vol = w * reps;
    var m = String(r[LOG.MUSCLE - 1] || '') || muscleOf[name] || '';
    var axis = radarBucket_(m || name);

    days[iso] = days[iso] || { sets: 0, volume: 0 };
    days[iso].sets += 1;
    days[iso].volume += vol;

    // All time
    wins.all.cur[axis] += 1;
    wins.all.curDays[iso] = 1;
    wins.all.sets += 1;
    wins.all.volume += vol;

    // 7 days
    if (iso >= d7Start && iso <= todayIso) {
      wins.d7.cur[axis] += 1; wins.d7.curDays[iso] = 1; wins.d7.sets += 1; wins.d7.volume += vol;
    } else if (iso >= d7Prev && iso < d7Start) {
      wins.d7.prev[axis] += 1; wins.d7.prevDays[iso] = 1; wins.d7.prevSets += 1; wins.d7.prevVolume += vol;
    }

    // 30 days
    if (iso >= d30Start && iso <= todayIso) {
      wins.d30.cur[axis] += 1; wins.d30.curDays[iso] = 1; wins.d30.sets += 1; wins.d30.volume += vol;
    } else if (iso >= d30Prev && iso < d30Start) {
      wins.d30.prev[axis] += 1; wins.d30.prevDays[iso] = 1; wins.d30.prevSets += 1; wins.d30.prevVolume += vol;
    }
  });

  Object.keys(days).forEach(function (k) { days[k].volume = Math.round(days[k].volume); });

  function finish(x) {
    var cw = Object.keys(x.curDays).length, pw = Object.keys(x.prevDays).length;
    var cv = Math.round(x.volume), pv = Math.round(x.prevVolume);
    return {
      cur: x.cur, prev: x.prev,
      workouts: cw, prevWorkouts: pw,
      sets: x.sets, prevSets: x.prevSets,
      volume: cv, prevVolume: pv,
      avgVol: cw ? Math.round(cv / cw) : 0,
      prevAvgVol: pw ? Math.round(pv / pw) : 0
    };
  }
  return {
    todayIso: todayIso,
    axes: AXES,
    days: days,
    radar: { d7: finish(wins.d7), d30: finish(wins.d30), all: finish(wins.all) }
  };
}


/**
 * All rows of the Workout Log (columns A..M) as arrays. Cached per execution (v7) and
 * invalidated after every log write in the same execution (see CACHE_); treat as read-only.
 */
function readLogRows_() {
  if (CACHE_.logRows) { return CACHE_.logRows; }
  var log = getLogSheet_();
  var last = lastLogRow_(log);
  CACHE_.logRows = last < LOG_FIRST_ROW ? [] : log.getRange(LOG_FIRST_ROW, 1, last - LOG_FIRST_ROW + 1, LOG.ID).getValues();
  return CACHE_.logRows;
}

function isoOf_(d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }
function isDate_(d) { return !!d && typeof d.getTime === 'function'; }

/** exercise -> {iso, sets:[{weight,reps}]} for the most recent day each exercise was logged. */
function lastSessionByExercise_(rows) {
  var map = {};
  rows.forEach(function (r) {
    var d = r[LOG.DATE - 1], ex = String(r[LOG.EXERCISE - 1] || '');
    var reps = Number(r[LOG.REPS - 1]);
    if (!ex || !isDate_(d) || !(reps > 0)) { return; }
    var iso = isoOf_(d);
    var w = r[LOG.WEIGHT - 1] === '' ? null : Number(r[LOG.WEIGHT - 1]);
    var cur = map[ex];
    if (!cur || iso > cur.iso) { map[ex] = { iso: iso, sets: [{ weight: w, reps: reps }] }; }
    else if (iso === cur.iso) { cur.sets.push({ weight: w, reps: reps }); }
  });
  return map;
}

/** Sets logged on a given day: [{exercise,set,weight,reps,id}] */
function loggedOn_(rows, iso) {
  var out = [];
  rows.forEach(function (r) {
    var d = r[LOG.DATE - 1];
    if (isDate_(d) && isoOf_(d) === iso && Number(r[LOG.REPS - 1]) > 0) {
      out.push({ exercise: String(r[LOG.EXERCISE - 1]), set: Number(r[LOG.SET - 1]) || 0,
                 weight: r[LOG.WEIGHT - 1] === '' ? null : Number(r[LOG.WEIGHT - 1]),
                 reps: Number(r[LOG.REPS - 1]), id: String(r[LOG.ID - 1] || '') });
    }
  });
  return out;
}

/** Stats screen numbers. Only days with logged sets count. */
function statsFrom_(rows, todayIso) {
  var d0 = dateFromIso_(todayIso);
  var dow = (parseInt(Utilities.formatDate(d0, TZ, 'u'), 10) + 6) % 7;      // Monday = 0
  var weekStart = isoOf_(new Date(d0.getTime() - dow * 86400000));
  var month = todayIso.substring(0, 7);
  var days = {}, entries = [];
  rows.forEach(function (r, idx) {
    var d = r[LOG.DATE - 1], reps = Number(r[LOG.REPS - 1]);
    if (!isDate_(d) || !(reps > 0)) { return; }
    var iso = isoOf_(d);
    var w = r[LOG.WEIGHT - 1] === '' ? 0 : Number(r[LOG.WEIGHT - 1]) || 0;
    days[iso] = days[iso] || { iso: iso, sets: 0, volume: 0 };
    days[iso].sets += 1; days[iso].volume += w * reps;
    entries.push({ iso: iso, idx: idx, ex: String(r[LOG.EXERCISE - 1]), w: w });
  });
  var st = { weekWorkouts: 0, weekSets: 0, weekVolume: 0, monthWorkouts: 0, monthVolume: 0, totalWorkouts: 0, totalVolume: 0 };
  var list = Object.keys(days).sort();
  list.forEach(function (k) {
    var x = days[k];
    st.totalWorkouts += 1; st.totalVolume += x.volume;
    if (k >= weekStart) { st.weekWorkouts += 1; st.weekSets += x.sets; st.weekVolume += x.volume; }
    if (k.substring(0, 7) === month) { st.monthWorkouts += 1; st.monthVolume += x.volume; }
  });
  // PRs: a set heavier than anything lifted earlier for that exercise (first-ever lifts are not PRs)
  entries.sort(function (a, b) { return a.iso < b.iso ? -1 : a.iso > b.iso ? 1 : a.idx - b.idx; });
  var maxBy = {}, prs = {};
  entries.forEach(function (e) {
    if (!(e.w > 0)) { return; }
    var prev = maxBy[e.ex];
    if (prev !== undefined && e.w > prev && e.iso >= weekStart) {
      if (!prs[e.ex] || e.w > prs[e.ex].weight) { prs[e.ex] = { exercise: e.ex, weight: e.w, iso: e.iso }; }
    }
    if (prev === undefined || e.w > prev) { maxBy[e.ex] = e.w; }
  });
  st.prsWeek = Object.keys(prs).map(function (k) { return prs[k]; });
  st.recent = list.slice(-5).reverse().map(function (k) { return { iso: k, sets: days[k].sets, volume: Math.round(days[k].volume) }; });
  st.weekStart = weekStart;
  st.weekVolume = Math.round(st.weekVolume); st.monthVolume = Math.round(st.monthVolume); st.totalVolume = Math.round(st.totalVolume);
  return st;
}

/** [{name, plannedSets, plannedReps, rest}] for a day tab (any day). */
function exerciseCards_(tab) {
  return readDayExercises_(tab).map(function (e) {
    return { name: e.name, plannedSets: e.plannedSets, plannedReps: e.plannedReps, rest: e.rest };
  });
}

/** Day tabs Mon..Sat [{dow, name, short}]. Cached per execution (v7); callers get copies. */
function dayTabsList_() {
  if (!CACHE_.dayTabs) {
    var out = [];
    getSS_().getSheets().forEach(function (sh) {
      for (var d = 1; d <= 6; d++) {
        if (sh.getName().indexOf(DAY_PREFIX[d] + ' ') === 0) { out.push({ dow: d, name: sh.getName(), short: DAY_PREFIX[d] }); }
      }
    });
    out.sort(function (a, b) { return a.dow - b.dow; });
    CACHE_.dayTabs = out;
  }
  return CACHE_.dayTabs.map(function (t) { return { dow: t.dow, name: t.name, short: t.short }; });
}

/** First call of the phone app: today's plan, history for prefill, what is already logged today. */
function appInit(key) {
  requireKey_(key);
  var t = todayParts_();
  var tab = findDayTab_(t.dow);
  var rows = readLogRows_();
  return {
    iso: t.iso, dayName: DAY_NAME[t.dow], dow: t.dow,
    tabName: tab ? tab.getName() : '',
    cards: tab ? exerciseCards_(tab) : [],
    tabs: dayTabsList_(),
    all: listsAll_(),   // same shape/values as v6, from the single cached Lists read (v7)
    last: lastSessionByExercise_(rows),
    logged: loggedOn_(rows, t.iso)
  };
}

/** Exercises of another day's tab. */
function appDayCards(tabName, key) {
  requireKey_(key);
  var sh = getSS_().getSheetByName(String(tabName === undefined || tabName === null ? '' : tabName));
  if (!sh || !isDayTab_(sh)) { throw new Error('Unknown day tab'); }
  return exerciseCards_(sh);
}

/**
 * Save sets from the phone app.
 * p = {key, clientId, exercise, iso?, sets:[{weight|null, reps}], rpe?, notes?}
 * Safe to retry: the same clientId is never written twice.
 */
function appLogSets(p) {
  requireKey_(p && p.key);
  if (!p || !String(p.exercise || '').trim()) { throw new Error('Pick an exercise'); }
  if (!p.clientId || !/^[A-Za-z0-9]{6,24}$/.test(String(p.clientId))) { throw new Error('Missing client id'); }
  var sets = (Array.isArray(p.sets) ? p.sets : []).map(function (s) {
    s = s || {};
    var reps = Number(s.reps);
    var w = (s.weight === null || s.weight === undefined || s.weight === '') ? null : Number(s.weight);
    if (!(reps >= 1 && reps <= 500) || Math.floor(reps) !== reps) { throw new Error('Reps must be a whole number'); }
    if (w !== null && !(w >= 0 && w <= 1000)) { throw new Error('Weight must be 0-1000 kg'); }
    return { weight: w, reps: reps };
  });
  if (sets.length < 1 || sets.length > MAX_SETS_PER_SAVE) { throw new Error('1-' + MAX_SETS_PER_SAVE + ' sets per save'); }
  var iso = p.iso || todayParts_().iso;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) { throw new Error('Bad date'); }
  var rpe = null;
  if (p.rpe !== undefined && p.rpe !== null && String(p.rpe) !== '') {
    rpe = Number(p.rpe);
    if (!(rpe >= 1 && rpe <= 10)) { throw new Error('RPE must be 1-10'); }
  }
  var res = appendLogRows_([{ clientId: String(p.clientId), iso: iso, exercise: String(p.exercise), sets: sets, rpe: rpe,
                              notes: String(p.notes || '').substring(0, 500).trim() }]);
  return { count: res.count, ids: res.ids, setNumbers: res.setNumbers, duplicate: res.duplicate };
}

/** Undo: clears the input cells of the rows with these Entry IDs (formulas stay intact). */
function appUndoSet(ids, key) {
  requireKey_(key);
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var log = getLogSheet_();
    var last = lastLogRow_(log);
    if (last < LOG_FIRST_ROW) { return { cleared: 0 }; }
    var vals = log.getRange(LOG_FIRST_ROW, LOG.ID, last - LOG_FIRST_ROW + 1, 1).getValues();
    var want = {};
    (Array.isArray(ids) ? ids : []).forEach(function (i) { want[String(i)] = 1; });
    var cleared = 0;
    for (var i = 0; i < vals.length; i++) {
      if (want[String(vals[i][0])]) {
        var r = LOG_FIRST_ROW + i;
        log.getRange(r, LOG.TS, 1, 2).clearContent();
        log.getRange(r, LOG.DAY, 1, 1).clearContent();
        log.getRange(r, LOG.EXERCISE, 1, 4).clearContent();
        log.getRange(r, LOG.RPE, 1, 3).clearContent();
        cleared++;
      }
    }
    SpreadsheetApp.flush();
    return { cleared: cleared };
  } finally {
    invalidateLogCache_();   // rows may have been cleared: later reads must re-read
    lock.releaseLock();
  }
}

/** Stats screen: numbers + chart series. */
function appStats(key) {
  requireKey_(key);
  var rows = readLogRows_();
  var iso = todayParts_().iso;
  var st = statsFrom_(rows, iso);
  var map = listsMap_();
  st.charts = chartData_(rows, iso, map.muscleOf, plannedByMuscle_(planFrom_(), map.muscleOf));
  st.radar = radarStats_(rows, iso, map.muscleOf);
  return st;
}

/** Plan screen: every day tab (exercise, sets x reps, rest, form cue, form links). Cached on the phone. */
function appPlan(key) {
  requireKey_(key);
  return { days: planFrom_(), todayDow: todayParts_().dow, at: new Date().getTime() };
}

/*  Auto-timestamp for rows typed directly into "Workout Log"          */

/** Installable edit trigger (created by setup()). */
function handleEdit(e) {
  if (!e || !e.range) { return; }
  var sh = e.range.getSheet();
  if (sh.getName() === ANALYTICS_SHEET || isDayTab_(sh)) { handleButton_(e, sh); return; }
  if (sh.getName() !== LOG_SHEET) { return; }
  var r0 = e.range.getRow();
  var r1 = Math.min(r0 + e.range.getNumRows() - 1, sh.getMaxRows());
  if (r1 < LOG_FIRST_ROW) { return; }
  r0 = Math.max(r0, LOG_FIRST_ROW);
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) { return; }
  try {
    var n = r1 - r0 + 1;
    var v = sh.getRange(r0, 1, n, LOG.ID).getValues();
    var now = new Date();
    var today = dateFromIso_(Utilities.formatDate(now, TZ, 'yyyy-MM-dd'));
    for (var i = 0; i < n; i++) {
      var row = v[i], r = r0 + i;
      var hasData = row[LOG.EXERCISE - 1] !== '' || row[LOG.WEIGHT - 1] !== '' || row[LOG.REPS - 1] !== '';
      if (!hasData) { continue; }
      if (row[LOG.TS - 1] === '') { sh.getRange(r, LOG.TS).setValue(now); }
      var d = row[LOG.DATE - 1];
      if (d === '') { sh.getRange(r, LOG.DATE).setValue(today); d = today; }
      if (row[LOG.DAY - 1] === '' && isDate_(d)) { sh.getRange(r, LOG.DAY).setValue(dayNameFromDate_(d)); }
      if (row[LOG.SET - 1] === '' && row[LOG.REPS - 1] !== '' && row[LOG.EXERCISE - 1] !== '' && isDate_(d)) {
        var iso = Utilities.formatDate(d, TZ, 'yyyy-MM-dd');
        var ex = row[LOG.EXERCISE - 1];
        // count earlier rows with same date + exercise
        var cnt = 0;
        if (r > LOG_FIRST_ROW) {
          var prev = sh.getRange(LOG_FIRST_ROW, LOG.DATE, r - LOG_FIRST_ROW, 1).getValues();
          var prevEx = sh.getRange(LOG_FIRST_ROW, LOG.EXERCISE, r - LOG_FIRST_ROW, 1).getValues();
          for (var k = 0; k < prev.length; k++) {
            if (prevEx[k][0] === ex && isDate_(prev[k][0]) &&
                Utilities.formatDate(prev[k][0], TZ, 'yyyy-MM-dd') === iso) { cnt++; }
          }
        }
        sh.getRange(r, LOG.SET).setValue(cnt + 1);
      }
      if (row[LOG.ID - 1] === '') { sh.getRange(r, LOG.ID).setValue(newEntryId_(now)); }
    }
  } finally {
    invalidateLogCache_();   // auto-filled cells changed the log: later reads must re-read
    lock.releaseLock();
  }
}

/*  Checkbox buttons                                                   */

/**
 * Called by handleEdit for the Analytics tab and the day tabs. A tick on a button checkbox runs its action;
 * the box is un-ticked first so it is ready for the next tap.
 */
function handleButton_(e, sh) {
  if (e.range.getNumRows() !== 1 || e.range.getNumColumns() !== 1) { return; }
  var a1 = e.range.getA1Notation();
  var action = null;
  if (sh.getName() === ANALYTICS_SHEET) { action = ANALYTICS_BUTTONS[a1] || null; }
  else if (a1 === DAY_BUTTON_A1) { action = 'logTab'; }
  if (!action) { return; }
  if (String(e.value).toUpperCase() !== 'TRUE') { return; }
  e.range.setValue(false);
  SpreadsheetApp.flush();
  try {
    runButtonAction_(action, sh);
  } catch (err) {
    console.log('[Gym Bot] button error: ' + (err && err.stack ? err.stack : err));
    notify_('Gym Bot', 'Something went wrong: ' + err.message, true);
  }
}

function runButtonAction_(action, sh) {
  var t = todayParts_();
  if (action === 'logTab') { logDayTab_(sh, t.iso, { confirm: false, quiet: true }); }
  else if (action === 'logToday') {
    var tab = findDayTab_(t.dow);
    if (!tab) { notify_('Rest day', 'No day tab for ' + DAY_NAME[t.dow] + ' \u2013 use the quick-entry form to log anything else.', true); return; }
    logDayTab_(tab, t.iso, { confirm: false, quiet: true });
  }
  else if (action === 'quickEntry') { showQuickEntry(); }
  else if (action === 'archiveLastMonth') { archiveLastMonth(true); }
}

/*  Monthly archive                                                    */

/** 'yyyy-MM' of the month before today (India time). */
function previousMonthKey_() {
  var y = parseInt(Utilities.formatDate(new Date(), TZ, 'yyyy'), 10);
  var m = parseInt(Utilities.formatDate(new Date(), TZ, 'MM'), 10) - 1;
  if (m === 0) { m = 12; y -= 1; }
  return y + '-' + (m < 10 ? '0' + m : m);
}

function currentMonthKey_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM'); }

/** Totals for a month, straight from the Workout Log rows (pure given the rows – unit tested). */
function summarizeMonth_(rows, key) {
  var dates = {}, sets = 0, reps = 0, volume = 0, byEx = {}, byMuscle = {};
  rows.forEach(function (r) {
    var d = r[LOG.DATE - 1];
    if (!d || typeof d.getTime !== 'function') { return; }
    if (Utilities.formatDate(d, TZ, 'yyyy-MM') !== key) { return; }
    var rp = Number(r[LOG.REPS - 1]);
    if (!(rp > 0)) { return; }
    dates[Utilities.formatDate(d, TZ, 'yyyy-MM-dd')] = 1;
    sets += 1; reps += rp;
    var w = Number(r[LOG.WEIGHT - 1]);
    if (w > 0) { volume += w * rp; }
    var ex = String(r[LOG.EXERCISE - 1]);
    byEx[ex] = (byEx[ex] || 0) + 1;
    var mu = String(r[LOG.MUSCLE - 1] || 'Other');
    byMuscle[mu] = (byMuscle[mu] || 0) + 1;
  });
  function top(o) {
    var best = '', n = 0;
    Object.keys(o).forEach(function (k) { if (o[k] > n) { n = o[k]; best = k; } });
    return best;
  }
  var workouts = Object.keys(dates).length;
  return { key: key, workouts: workouts, sets: sets, reps: reps, volume: volume,
           avgVolume: workouts ? Math.round(volume / workouts) : 0,
           avgSets: workouts ? Math.round(sets / workouts * 10) / 10 : 0,
           topExercise: top(byEx), topMuscle: top(byMuscle) };
}

function getArchiveSheet_() {
  var ss = getSS_();
  var sh = ss.getSheetByName(ARCHIVE_SHEET);
  if (!sh) {
    sh = ss.insertSheet(ARCHIVE_SHEET);
    sh.getRange(ARCHIVE_FIRST_ROW - 1, 1, 1, 10).setValues([['Month', 'Saved on', 'Workouts', 'Sets', 'Reps', 'Volume (kg)',
      'Volume / workout (kg)', 'Sets / workout', 'Top exercise', 'Top muscle group']]);
  }
  return sh;
}

/**
 * Write (or overwrite) one month's frozen totals into "Monthly Archive".
 * Returns the summary, or null if that month has no workouts.
 */
function snapshotMonth_(key) {
  var log = getLogSheet_();
  var last = lastLogRow_(log);
  if (last < LOG_FIRST_ROW) { return null; }
  // Deliberately a fresh read, not the readLogRows_ cache: the frozen archive must see the
  // log exactly as it is now, even if this execution already read (or wrote) it earlier.
  var rows = log.getRange(LOG_FIRST_ROW, 1, last - LOG_FIRST_ROW + 1, LOG.NOTES).getValues();
  var s = summarizeMonth_(rows, key);
  if (s.workouts === 0) { return null; }
  var arc = getArchiveSheet_();
  var lastArc = Math.max(arc.getLastRow(), ARCHIVE_FIRST_ROW - 1);
  var target = lastArc + 1;
  if (lastArc >= ARCHIVE_FIRST_ROW) {
    var months = arc.getRange(ARCHIVE_FIRST_ROW, 1, lastArc - ARCHIVE_FIRST_ROW + 1, 1).getValues();
    for (var i = 0; i < months.length; i++) {
      var m = months[i][0];
      if (m && typeof m.getTime === 'function' && Utilities.formatDate(m, TZ, 'yyyy-MM') === key) { target = ARCHIVE_FIRST_ROW + i; break; }
    }
  }
  if (target > arc.getMaxRows()) { arc.insertRowsAfter(arc.getMaxRows(), 12); }
  arc.getRange(target, 1, 1, 10).setValues([[dateFromIso_(key + '-01'), new Date(), s.workouts, s.sets, s.reps,
    s.volume, s.avgVolume, s.avgSets, s.topExercise, s.topMuscle]]);
  return s;
}

/** Menu / checkbox / time-trigger entry point for "last month". quiet = toast instead of dialog. */
function archiveLastMonth(quiet) {
  var key = previousMonthKey_();
  var s = snapshotMonth_(key);
  var msg = s ? ('Saved ' + key + ': ' + s.workouts + ' workouts, ' + s.sets + ' sets, ' + Math.round(s.volume) + ' kg.')
              : ('No workouts logged in ' + key + ' \u2013 nothing to save.');
  if (quiet === true || !getUiSafe_()) { try { getSS_().toast(msg, 'Monthly Archive', 8); } catch (e) {} console.log('[Gym Bot] ' + msg); }
  else { alert_('Monthly Archive', msg); }
  return s;
}

function archiveThisMonth() {
  var key = currentMonthKey_();
  var s = snapshotMonth_(key);
  alert_('Monthly Archive', s ? ('Saved ' + key + ' so far: ' + s.workouts + ' workouts, ' + s.sets + ' sets, ' + Math.round(s.volume) + ' kg. (Re-saved automatically on the 1st.)')
                             : 'No workouts logged this month yet.');
}

/** Months (yyyy-MM) that have logged sets, before the current month, and are not in "Monthly Archive" yet. */
function missingArchiveMonths_() {
  var rows = readLogRows_(), cur = currentMonthKey_(), have = {}, months = {};
  rows.forEach(function (r) {
    var d = r[LOG.DATE - 1];
    if (isDate_(d) && Number(r[LOG.REPS - 1]) > 0) { var k = Utilities.formatDate(d, TZ, 'yyyy-MM'); if (k < cur) { months[k] = 1; } }
  });
  var arc = getSS_().getSheetByName(ARCHIVE_SHEET);
  if (arc && arc.getLastRow() >= ARCHIVE_FIRST_ROW) {
    arc.getRange(ARCHIVE_FIRST_ROW, 1, arc.getLastRow() - ARCHIVE_FIRST_ROW + 1, 1).getValues().forEach(function (r) {
      if (isDate_(r[0])) { have[Utilities.formatDate(r[0], TZ, 'yyyy-MM')] = 1; }
    });
  }
  return Object.keys(months).sort().filter(function (k) { return !have[k]; });
}

var AUTOLOG_SHEET = 'Automation Log', AUTOLOG_KEEP = 800;

/** One line (run time IST, job, result) in the "Automation Log" tab. Never throws into the caller. */
function logRun_(job, result) {
  try {
    var ss = getSS_(), sh = ss.getSheetByName(AUTOLOG_SHEET);
    if (!sh) {
      sh = ss.insertSheet(AUTOLOG_SHEET);
      sh.getRange(1, 1).setValue('\uD83E\uDD16 Automation log \u00B7 one line per automatic run (newest at the bottom)');
      sh.getRange(3, 1, 1, 3).setValues([['When (IST)', 'Job', 'Result']]);
    }
    var last = Math.max(sh.getLastRow(), 3);
    if (last - 3 > AUTOLOG_KEEP && typeof sh.deleteRows === 'function') { sh.deleteRows(4, 50); last = Math.max(sh.getLastRow(), 3); }
    if (last + 1 > sh.getMaxRows()) { sh.insertRowsAfter(sh.getMaxRows(), 100); }
    sh.getRange(last + 1, 1, 1, 3).setValues([[Utilities.formatDate(new Date(), TZ, 'dd MMM yyyy HH:mm:ss'), job, String(result).slice(0, 900)]]);
  } catch (e) { console.log('[Gym Bot] log failed: ' + e); }
}

/**
 * Time-driven trigger target (1st of every month ~6 am IST). Saves the month that just ended into "Monthly Archive"
 * (the monthly snapshot: workouts, sets, reps, volume, top exercise / muscle) and also catches up any earlier month
 * that was missed. Idempotent: a month already archived is never duplicated. Never deletes from "Workout Log".
 */
function monthlyArchive() {
  var msg;
  try {
    var prev = previousMonthKey_(), s = archiveLastMonth(true), done = s ? [prev] : [];
    missingArchiveMonths_().forEach(function (k) { if (k !== prev && snapshotMonth_(k)) { done.push(k); } });
    msg = done.length ? 'archived ' + done.sort().join(', ') : 'no workouts to archive for ' + prev;
  } catch (e) { msg = 'ERROR ' + e.message; console.log('[Gym Bot] monthlyArchive failed: ' + e); }
  logRun_('monthlyArchive', msg);
  return msg;
}

/** Manual: Run \u25B8 runArchiveNow in the editor. Saves last month and any missed month right now (safe to repeat). */
function runArchiveNow() {
  var msg = monthlyArchive();
  console.log('[Gym Bot] ' + msg);
  return msg;
}

/*  Setup – run once                                                   */

function setup() {
  var ss = getSS_();
  ss.setSpreadsheetTimeZone(TZ);
  // remove old copies so setup() can be re-run safely
  ScriptApp.getProjectTriggers().forEach(function (t) {
    var h = t.getHandlerFunction();
    if (h === 'handleEdit' || h === 'buildMenu' || h === 'monthlyArchive') { ScriptApp.deleteTrigger(t); }
  });
  // installable triggers attached to the spreadsheet by ID – work for bound AND standalone projects
  ScriptApp.newTrigger('handleEdit').forSpreadsheet(SPREADSHEET_ID).onEdit().create();
  ScriptApp.newTrigger('buildMenu').forSpreadsheet(SPREADSHEET_ID).onOpen().create();
  // 1st of every month, around 6 am India time: freeze last month's totals into "Monthly Archive"
  ScriptApp.newTrigger('monthlyArchive').timeBased().onMonthDay(1).atHour(6).inTimezone(TZ).create();
  ensureKey_();   // phone app + Shortcut key – created once, re-running setup keeps it
  var missing = [LOG_SHEET, ANALYTICS_SHEET, LISTS_SHEET, SUMMARY_SHEET, ARCHIVE_SHEET].filter(function (n) { return !ss.getSheetByName(n); });
  try { logRun_('setup', 'triggers installed (on-edit, on-open, monthly archive 1st ~6am IST)'); } catch (e) { /* log tab is optional */ }
  var msg = 'Installed: on-edit (auto-timestamp + checkbox buttons), on-open (Gym Bot menu) and a monthly archive trigger (1st of month, ~6 am; also catches up missed months). Time zone set to ' + TZ + '. Quick log: ?action=quick&weight=60&reps=10.\n\n' +
    'Reload the sheet, then use the Gym Bot menu: "Log today\'s workout" or "Quick entry form".\n\n' + showKey();
  if (missing.length) { msg += '\n\nWARNING: missing tab(s): ' + missing.join(', '); }
  alert_('Gym Bot is ready', msg);
  return msg;
}
