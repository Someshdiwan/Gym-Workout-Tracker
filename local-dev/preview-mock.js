
window.google = {
  script: {
    get run() { return _makeRun(); }
  }
};
var _makeRun = (function () {
      var MOCK_INIT = {
        iso: '2026-12-22',
        dayName: 'Monday',
        dow: 1,
        tabName: 'Mon Chest + Triceps',
        cards: [
          { name: 'Incline Dumbbell Press', plannedSets: '4', plannedReps: '10-12', rest: '90s' },
          { name: 'Flat Barbell Bench Press', plannedSets: '3', plannedReps: '8-10', rest: '120s' },
          { name: 'Triceps Rope Pushdown', plannedSets: '3', plannedReps: '12-15', rest: '60s' },
          { name: 'Cable Chest Fly', plannedSets: '3', plannedReps: '12-15', rest: '60s' }
        ],
        tabs: [
          { dow: 1, name: 'Mon Chest + Triceps', short: 'Mon' },
          { dow: 2, name: 'Tue Back + Biceps', short: 'Tue' },
          { dow: 3, name: 'Wed Shoulders + Core', short: 'Wed' },
          { dow: 4, name: 'Thu Legs + Glutes', short: 'Thu' },
          { dow: 5, name: 'Fri Push (Chest + Triceps)', short: 'Fri' },
          { dow: 6, name: 'Sat Pull (Back + Biceps)', short: 'Sat' }
        ],
        dayPlans: [
          {
            dow: 1, day: 'Monday', short: 'Mon', tab: 'Mon Chest + Triceps', title: 'Chest + Triceps',
            exercises: [
              { name: 'Incline Dumbbell Press', sets: '4', reps: '10-12', rest: '90s', cue: '30-deg bench, elbows 45 deg, controlled 2s lower.' },
              { name: 'Flat Barbell Bench Press', sets: '3', reps: '8-10', rest: '120s', cue: 'Retract shoulder blades, touch mid-chest.' },
              { name: 'Triceps Rope Pushdown', sets: '3', reps: '12-15', rest: '60s', cue: 'Pin elbows to ribs, spread rope at bottom.' },
              { name: 'Cable Chest Fly', sets: '3', reps: '12-15', rest: '60s', cue: 'Soft bend in elbows, squeeze across midline.' }
            ]
          },
          {
            dow: 2, day: 'Tuesday', short: 'Tue', tab: 'Tue Back + Biceps', title: 'Back + Biceps',
            exercises: [
              { name: 'Lat Pulldown', sets: '4', reps: '10-12', rest: '90s', cue: 'Pull to upper chest, drive elbows down.' },
              { name: 'Barbell Bent-Over Row', sets: '4', reps: '8-10', rest: '120s', cue: 'Flat back, pull to lower ribs.' },
              { name: 'Face Pull', sets: '3', reps: '15', rest: '60s', cue: 'Thumbs back, external rotation at top.' },
              { name: 'Cable Biceps Curl', sets: '3', reps: '12', rest: '60s', cue: 'Full stretch, no swinging.' }
            ]
          },
          {
            dow: 3, day: 'Wednesday', short: 'Wed', tab: 'Wed Shoulders + Core', title: 'Shoulders + Core',
            exercises: [
              { name: 'Shoulder Press (Dumbbell)', sets: '4', reps: '8-10', rest: '90s', cue: 'Ribs down, press smoothly overhead.' },
              { name: 'Lateral Raise (Dumbbell)', sets: '4', reps: '12-15', rest: '60s', cue: 'Lead with elbows, slight lean forward.' },
              { name: 'Face Pull', sets: '3', reps: '15', rest: '60s', cue: 'High pulley, pull toward forehead.' },
              { name: 'Plank', sets: '3', reps: '60', rest: '60s', cue: 'Brace core and glutes.' }
            ]
          },
          {
            dow: 4, day: 'Thursday', short: 'Thu', tab: 'Thu Legs + Glutes', title: 'Legs + Glutes',
            exercises: [
              { name: 'Barbell Squat', sets: '4', reps: '8-10', rest: '120s', cue: 'Brace core, knees track over toes.' },
              { name: 'Leg Press', sets: '3', reps: '12', rest: '90s', cue: 'Full depth without lower back rounding.' },
              { name: 'Leg Curl', sets: '3', reps: '12-15', rest: '60s', cue: 'Pause at peak contraction.' }
            ]
          },
          {
            dow: 5, day: 'Friday', short: 'Fri', tab: 'Fri Push (Chest + Triceps)', title: 'Push (Chest + Triceps)',
            exercises: [
              { name: 'Flat Barbell Bench Press', sets: '4', reps: '8-10', rest: '120s' },
              { name: 'Incline Dumbbell Press', sets: '3', reps: '10-12', rest: '90s' },
              { name: 'Overhead Triceps Extension', sets: '3', reps: '12', rest: '60s' }
            ]
          },
          {
            dow: 6, day: 'Saturday', short: 'Sat', tab: 'Sat Pull (Back + Biceps)', title: 'Pull (Back + Biceps)',
            exercises: [
              { name: 'Seated Cable Row', sets: '4', reps: '10-12', rest: '90s' },
              { name: 'Lat Pulldown', sets: '3', reps: '10-12', rest: '90s' },
              { name: 'Hammer Curl', sets: '3', reps: '12', rest: '60s' }
            ]
          }
        ],
        all: [
          { name: 'Incline Dumbbell Press', muscle: 'Chest', eq: 'Dumbbell' },
          { name: 'Flat Barbell Bench Press', muscle: 'Chest', eq: 'Barbell' },
          { name: 'Triceps Rope Pushdown', muscle: 'Triceps', eq: 'Cable' },
          { name: 'Cable Chest Fly', muscle: 'Chest', eq: 'Cable' },
          { name: 'Lat Pulldown', muscle: 'Back', eq: 'Cable' },
          { name: 'Barbell Bent-Over Row', muscle: 'Back', eq: 'Barbell' },
          { name: 'Face Pull', muscle: 'Shoulders', eq: 'Cable' },
          { name: 'Lateral Raise (Dumbbell)', muscle: 'Shoulders', eq: 'Dumbbell' },
          { name: 'Cable Biceps Curl', muscle: 'Biceps', eq: 'Cable' },
          { name: 'Barbell Squat', muscle: 'Legs', eq: 'Barbell' },
          { name: 'Plank', muscle: 'Core', eq: 'Bodyweight' }
        ],
        last: {
          'Incline Dumbbell Press': { iso: '2026-12-18', sets: [{ weight: 15, reps: 12 }, { weight: 17.5, reps: 10 }, { weight: 17.5, reps: 10 }, { weight: 20, reps: 8 }] },
          'Flat Barbell Bench Press': { iso: '2026-12-18', sets: [{ weight: 40, reps: 10 }, { weight: 45, reps: 8 }, { weight: 45, reps: 8 }] },
          'Triceps Rope Pushdown': { iso: '2026-12-18', sets: [{ weight: 15, reps: 15 }, { weight: 20, reps: 12 }, { weight: 20, reps: 12 }] },
          'Cable Chest Fly': { iso: '2026-12-18', sets: [{ weight: 10, reps: 15 }, { weight: 12.5, reps: 12 }, { weight: 12.5, reps: 12 }] }
        },
        logged: []
      };

      var MOCK_STATS = {
        totalWorkouts: 24, totalVolume: 74200,
        weekWorkouts: 4, weekSets: 48, weekVolume: 11840,
        monthWorkouts: 14, monthVolume: 41280,
        recent: [
          { iso: '2026-12-22', sets: 14, volume: 3420 },
          { iso: '2026-12-21', sets: 15, volume: 3680 },
          { iso: '2026-12-19', sets: 12, volume: 2940 },
          { iso: '2026-12-18', sets: 14, volume: 3180 }
        ],
        radar: {
          todayIso: '2026-12-22',
          axes: ['Back', 'Chest', 'Core', 'Shoulders', 'Arms', 'Legs'],
          days: {
            '2026-12-01': { sets: 14, volume: 3100 },
            '2026-12-03': { sets: 15, volume: 3450 },
            '2026-12-05': { sets: 12, volume: 2800 },
            '2026-12-07': { sets: 16, volume: 3920 },
            '2026-12-09': { sets: 14, volume: 3240 },
            '2026-12-11': { sets: 15, volume: 3560 },
            '2026-12-12': { sets: 13, volume: 2980 },
            '2026-12-14': { sets: 15, volume: 3620 },
            '2026-12-16': { sets: 14, volume: 3340 },
            '2026-12-18': { sets: 14, volume: 3180 },
            '2026-12-19': { sets: 12, volume: 2940 },
            '2026-12-21': { sets: 15, volume: 3680 },
            '2026-12-22': { sets: 14, volume: 3420 }
          },
          radar: {
            d30: {
              cur:  { Back: 38, Chest: 36, Core: 18, Shoulders: 28, Arms: 32, Legs: 26 },
              prev: { Back: 30, Chest: 28, Core: 14, Shoulders: 22, Arms: 25, Legs: 20 },
              workouts: 13, prevWorkouts: 11,
              sets: 178, prevSets: 142,
              volume: 43230, prevVolume: 36800,
              avgVol: 3325, prevAvgVol: 3345
            },
            d7: {
              cur:  { Back: 12, Chest: 13, Core: 6, Shoulders: 9, Arms: 11, Legs: 8 },
              prev: { Back: 10, Chest: 10, Core: 5, Shoulders: 8, Arms: 9, Legs: 7 },
              workouts: 4, prevWorkouts: 3,
              sets: 55, prevSets: 43,
              volume: 13220, prevVolume: 10450,
              avgVol: 3305, prevAvgVol: 3483
            },
            all: {
              cur:  { Back: 92, Chest: 88, Core: 42, Shoulders: 68, Arms: 76, Legs: 64 },
              prev: { Back: 0, Chest: 0, Core: 0, Shoulders: 0, Arms: 0, Legs: 0 },
              workouts: 24, prevWorkouts: 0,
              sets: 340, prevSets: 0,
              volume: 74200, prevVolume: 0,
              avgVol: 3092, prevAvgVol: 0
            }
          }
        }
      };

      var idSeq = 1;
      function makeApi() {
        var ok = function () {}, fail = function () {};
        var api = {
          withSuccessHandler: function (fn) { ok = fn; return api; },
          withFailureHandler: function (fn) { fail = fn; return api; },
          appInit: function () { setTimeout(function () { ok(MOCK_INIT); }, 5); },
          appStats: function () { setTimeout(function () { ok(MOCK_STATS); }, 5); },
          appPlan: function () { setTimeout(function () { ok({ days: MOCK_INIT.dayPlans, todayDow: 1, at: Date.now() }); }, 5); },
          appDayCards: function () { setTimeout(function () { ok(MOCK_INIT.cards); }, 5); },
          appLogSets: function () { setTimeout(function () { ok({ count: 1, ids: ['GB-mock-' + (idSeq++)], setNumbers: [1], duplicate: false }); }, 5); },
          appUndoSet: function () { setTimeout(function () { ok({ cleared: 1 }); }, 5); }
        };
        return api;
      }
      return makeApi;
    })();

window.addEventListener('load', function () {
  var q = new URLSearchParams(location.search);
  var mode = q.get('mode') || 'routines';
  var theme = q.get('theme') || 'light';
  setTimeout(function () {
    var api = window.__gymV9;
    if (!api) return;
    api.applyTheme(theme);
    if (mode === 'log') {
      api.startRoutine('Mon Chest + Triceps', 1);
      api.state.workout.startedAt = Date.now() - (12 * 60 + 34) * 1000;
      setTimeout(function () {
        api.state.workout.exercises[0].sets[0].rpe = 7.5;
        api.state.workout.exercises[0].sets[1].rpe = 8;
        api.toggleSetDone(0, 0);
        api.toggleSetDone(0, 1);
        document.getElementById('restToast').classList.remove('show');
      }, 30);
    } else if (mode === 'rpe') {
      api.startRoutine('Mon Chest + Triceps', 1);
      api.state.workout.startedAt = Date.now() - (14 * 60 + 10) * 1000;
      setTimeout(function () {
        api.toggleSetDone(0, 0);
        document.getElementById('restToast').classList.remove('show');
        api.openRpeSheet(0, 1);
        var btn85 = document.querySelector('[data-rpe-pick="8.5"]');
        if (btn85) btn85.click();
      }, 30);
    } else if (mode === 'routines') {
      api.startRoutine('Mon Chest + Triceps', 1);
      api.state.workout.startedAt = Date.now() - (18 * 60 + 22) * 1000;
      api.showTab('workout');
    } else if (mode === 'stats') {
      api.showTab('stats');
    }
  }, 60);
});
