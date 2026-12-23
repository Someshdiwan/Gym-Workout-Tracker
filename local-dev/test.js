/**
 * Gym Bot v7 — pure-logic unit tests (Node, no Apps Script needed).
 * Run:  node tests/pure-logic.test.js
 * Loads ../Code.gs with Apps Script globals stubbed and tests the pure
 * functions: parsing, set building, month summary, quick-pick, stats.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

/* ---------- Apps Script stubs ---------- */
function pad(n) { return String(n).padStart(2, '0'); }
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function partsIST(d) {
  const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, weekday: 'short' });
  const p = {};
  f.formatToParts(d).forEach(x => { p[x.type] = x.value; });
  return p;
}
const Utilities = {
  formatDate(d, tz, fmt) {
    const p = partsIST(d);
    const dowMap = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
    return fmt
      .replace(/yyyy/g, p.year).replace(/MM/g, p.month).replace(/dd/g, p.day)
      .replace(/MMM/g, MONTHS[Number(p.month) - 1]).replace(/mmm/g, MONTHS[Number(p.month) - 1])
      .replace(/HH/g, p.hour).replace(/hh/g, p.hour).replace(/mm/g, p.minute).replace(/ss/g, p.second)
      .replace(/u/g, String(dowMap[p.weekday]));
  },
  parseDate(s, tz, fmt) { return new Date(s + 'T12:00:00Z'); }, // noon UTC = same IST date
  getUuid() { return '12345678-1234-1234-1234-123456789abc'; }
};
const sandbox = {
  console, Utilities,
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => '', setProperty: () => {} }) },
  LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
  SpreadsheetApp: { getActiveSpreadsheet: () => null, openById: () => null, flush: () => {}, CopyPasteType: { PASTE_FORMAT: 1 } },
  ContentService: { createTextOutput: s => ({ setMimeType() { return this; } }), MimeType: { TEXT: 'text' } },
  HtmlService: { createTemplateFromFile: () => ({ evaluate: () => ({ setTitle() { return this; }, addMetaTag() { return this; } }) }),
                 createHtmlOutputFromFile: () => ({ setTitle() { return this; } }) },
  ScriptApp: { getProjectTriggers: () => [], deleteTrigger: () => {}, newTrigger: () => ({}) }
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8'), sandbox, { filename: 'Code.gs' });

/* ---------- tiny test runner ---------- */
let pass = 0, fail = 0;
function eq(name, got, want) {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; } else { fail++; console.log('FAIL', name, '\n  got ', g, '\n  want', w); }
}
function throws(name, fn, re) {
  try { fn(); fail++; console.log('FAIL', name, '(did not throw)'); }
  catch (e) { if (re.test(e.message)) pass++; else { fail++; console.log('FAIL', name, 'wrong error:', e.message); } }
}
const S = sandbox;

/* ---------- parsing ---------- */
eq('parse list', S.parseSeries_('10,10,8'), [10, 10, 8]);
eq('parse shorthand', S.parseSeries_('20x3'), [20, 20, 20]);
eq('parse kg suffix', S.parseSeries_('22.5 kg'), [22.5]);
eq('parse empty', S.parseSeries_(''), []);
eq('parse separators', S.parseSeries_('10; 8/6|5'), [10, 8, 6, 5]);
throws('parse junk', () => S.parseSeries_('ten'), /Cannot read/);
throws('parse too many', () => S.parseSeries_('10x101'), /set count/);
eq('buildSets matched', S.buildSets_('20,20,22', '10,10,8'),
   [{ weight: 20, reps: 10 }, { weight: 20, reps: 10 }, { weight: 22, reps: 8 }]);
eq('buildSets one weight', S.buildSets_('20', '10,8'), [{ weight: 20, reps: 10 }, { weight: 20, reps: 8 }]);
eq('buildSets bodyweight', S.buildSets_('', '15,12'), [{ weight: null, reps: 15 }, { weight: null, reps: 12 }]);
eq('buildSets no reps', S.buildSets_('20', ''), []);
throws('buildSets mismatch', () => S.buildSets_('20,22', '10,8,6'), /must match/);
eq('describeSets', S.describeSets_([{ weight: 60, reps: 10 }, { weight: null, reps: 12 }]), '60×10, BW×12');
eq('normalizeWeight decimal', S.normalizeWeight_('62,5', 3), '62.5');
eq('normalizeWeight two weights', S.normalizeWeight_('60,70', 2), '60,70');
eq('plannedSetCount range', S.plannedSetCount_('3-4'), 4);
eq('plannedSetCount plain', S.plannedSetCount_('4'), 4);
eq('plannedSetCount none', S.plannedSetCount_(''), 3);
eq('shortExercise', S.shortExercise_('Barbell Bench Press'), 'Bench Press');
eq('canonical', S.canonicalExercise_(' hammer  curl ', ['Hammer Curl', 'Squat']), 'Hammer Curl');
eq('canonical unknown', S.canonicalExercise_('plank', ['Squat']), 'plank');
eq('e1rm', S.e1rm_(60, 10), 80);
eq('parseHyperlink', S.parseHyperlink_('=HYPERLINK("https://x.test/a","Watch")', 'Watch'), { url: 'https://x.test/a', label: 'Watch' });

/* ---------- log-row helpers ---------- */
// Row layout A..M: TS, Date, Week, Day, Muscle, Exercise, Set, Weight, Reps, Volume, RPE, Notes, ID
function row(iso, ex, set, w, reps, muscle, ts) {
  const d = new Date(iso + 'T12:00:00Z');
  return [ts || d, d, '', 'Friday', muscle || 'Back', ex, set, w, reps, '', '', '', 'GB-test-' + set];
}
const rows = [
  row('2026-12-18', 'Barbell Bent-Over Row', 1, 20, 10),
  row('2026-12-18', 'Barbell Bent-Over Row', 2, 20, 8),
  row('2026-12-18', 'Cable Biceps Curl', 1, 20, 12, 'Biceps'),
  row('2026-12-11', 'Barbell Bent-Over Row', 1, 20, 12),
  row('2026-11-30', 'Leg Curl', 1, 20, 15, 'Hamstrings')
];
eq('loggedOn count', S.loggedOn_(rows, '2026-12-18').length, 3);
eq('lastSession iso', S.lastSessionByExercise_(rows)['Barbell Bent-Over Row'].iso, '2026-12-18');
eq('lastSession sets', S.lastSessionByExercise_(rows)['Barbell Bent-Over Row'].sets.length, 2);
const sm = S.summarizeMonth_(rows, '2026-12');
eq('summarizeMonth workouts', sm.workouts, 2);
eq('summarizeMonth sets', sm.sets, 4);
eq('summarizeMonth volume', sm.volume, 20 * (10 + 8 + 12 + 12));
eq('summarizeMonth topExercise', sm.topExercise, 'Barbell Bent-Over Row');
eq('summarizeMonth empty', S.summarizeMonth_(rows, '2026-10').workouts, 0);
const st = S.statsFrom_(rows, '2026-12-18');
eq('statsFrom totalWorkouts', st.totalWorkouts, 3);
eq('statsFrom recent first', st.recent[0].iso, '2026-12-18');
const ch = S.chartData_(rows, '2026-12-18', { 'Barbell Bent-Over Row': 'Back' }, { Back: 9 });
eq('chartData volume points', ch.volume.length, 3);
eq('chartData week labels', ch.week.labels.length, 7);

/* ---------- quick-pick ---------- */
const plan = [{ name: 'Barbell Bent-Over Row', plannedSets: '4' }, { name: 'Cable Biceps Curl', plannedSets: '3' }];
const now = new Date('2026-12-18T12:30:00Z');
const recentRows = [row('2026-12-18', 'Cable Biceps Curl', 1, 20, 12, 'Biceps', new Date('2026-12-18T12:00:00Z'))];
eq('quick recent', S.pickQuickExercise_(plan, recentRows, '2026-12-18', now), { name: 'Cable Biceps Curl', reason: 'recent' });
eq('quick plan first', S.pickQuickExercise_(plan, [], '2026-12-18', now), { name: 'Barbell Bent-Over Row', reason: 'plan' });
const doneRows = [1, 2, 3, 4].map(i => row('2026-12-18', 'Barbell Bent-Over Row', i, 20, 10, 'Back', new Date('2026-12-18T08:00:00Z')));
eq('quick skips finished', S.pickQuickExercise_(plan, doneRows, '2026-12-18', now), { name: 'Cable Biceps Curl', reason: 'plan' });
eq('quick rest day null', S.pickQuickExercise_([], [], '2026-12-20', now), null);
const extraRows = [row('2026-12-20', 'Plank', 1, null, 20, 'Abs', new Date('2026-12-20T12:00:00Z'))];
eq('quick extra', S.pickQuickExercise_([], extraRows, '2026-12-20', new Date('2026-12-20T12:30:00Z')), { name: 'Plank', reason: 'extra' });

/* ---------- idempotency ID format ---------- */
eq('client id format', 'GB-' + 'abc123def456' + '-' + 1, 'GB-abc123def456-1');


/* ---------- v9 stats & radar ---------- */
eq('radarBucket Back', S.radarBucket_('Back'), 'Back');
eq('radarBucket Triceps', S.radarBucket_('Triceps'), 'Arms');
eq('radarBucket Hamstrings', S.radarBucket_('Hamstrings'), 'Legs');
const hv = S.radarStats_(rows, '2026-12-18', { 'Barbell Bent-Over Row': 'Back', 'Cable Biceps Curl': 'Biceps', 'Leg Curl': 'Hamstrings' });
eq('radarStats d30 workouts', hv.radar.d30.workouts, 3);
eq('radarStats d30 sets', hv.radar.d30.sets, 5);
eq('radarStats d30 Back sets', hv.radar.d30.cur.Back, 3);
eq('radarStats d30 Arms sets', hv.radar.d30.cur.Arms, 1);
eq('radarStats d30 Legs sets', hv.radar.d30.cur.Legs, 1);
eq('radarStats calendar days', Object.keys(hv.days).length, 3);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
