/**
 * Gym Workout Tracker — One-Click Zero-Data Google Sheet Generator (v8)
 *
 * Builds a brand-new, completely blank 15-tab "Gym Workout Tracker" spreadsheet
 * with zero personal data, unified Deep Slate + Emerald styling, Comic Sans MS
 * across all cells and charts, live formulas (0 errors when empty), dropdowns,
 * checkboxes, and executive charts.
 *
 * How to use:
 *   1. Open a blank Google Sheet (or standalone Apps Script project).
 *   2. Go to Extensions > Apps Script, create a file named SetupSheet.gs, paste this code.
 *   3. Select setupBlankGymSheet from the toolbar and click Run.
 *   4. Authorize when prompted. All 15 tabs will be built automatically!
 */

var SETUP_FONT = 'Comic Sans MS';
var SETUP_TZ = 'Asia/Kolkata';

var THEME = {
  SLATE_DARK: '#0F172A',
  SLATE_MID: '#1E293B',
  SLATE_MUTED: '#64748B',
  SLATE_LIGHT: '#F8FAFC',
  BORDER: '#CBD5E1',
  EMERALD: '#059669',
  EMERALD_SOFT: '#ECFDF5',
  AMBER: '#D97706',
  INDIGO: '#4F46E5',
  TEAL: '#0D9488',
  YELLOW_INPUT: '#FEF9C3',
  WHITE: '#FFFFFF'
};

var DAY_PLANS_ = [
  {
    "tabTitle": "Mon - Chest + Triceps",
    "title": "MONDAY  ·  CHEST + TRICEPS",
    "subtitle": "=\"🏋  \"&COUNTA(B4:B8)&\" exercises   ·   \"&SUM(C4:C8)&\" working sets   ·   compound first, then isolation   ·   log your lifts in the yellow columns →\"",
    "exercises": [
      [
        1,
        "Barbell Bench Press",
        4,
        "6-10",
        "120s",
        "Control the bar, full ROM",
        "=HYPERLINK(\"https://musclewiki.com/exercise/barbell-bench-press\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Barbell_Bench_Press_-_Medium_Grip\",\"📷 Frames\")"
      ],
      [
        2,
        "Incline Dumbbell Press",
        3,
        "8-12",
        "90s",
        "Upper chest focus",
        "=HYPERLINK(\"https://musclewiki.com/exercise/dumbbell-incline-bench-press\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Incline_Dumbbell_Press\",\"📷 Frames\")"
      ],
      [
        3,
        "Pec Deck / Cable Fly",
        3,
        "10-15",
        "60s",
        "Squeeze at the peak",
        "=HYPERLINK(\"https://musclewiki.com/exercise/machine-pec-fly\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Butterfly\",\"📷 Frames\")"
      ],
      [
        4,
        "Triceps Pushdown (Cable)",
        3,
        "10-12",
        "60s",
        "Elbows fixed at sides",
        "=HYPERLINK(\"https://musclewiki.com/exercise/cable-bar-pushdown\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Triceps_Pushdown\",\"📷 Frames\")"
      ],
      [
        5,
        "Overhead Triceps Extension",
        3,
        "10-12",
        "60s",
        "Long head stretch",
        "=HYPERLINK(\"https://musclewiki.com/exercise/cable-rope-overhead-tricep-extension\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Cable_Rope_Overhead_Triceps_Extension\",\"📷 Frames\")"
      ]
    ]
  },
  {
    "tabTitle": "Tue - Back + Biceps",
    "title": "TUESDAY  ·  BACK + BICEPS",
    "subtitle": "=\"🏋  \"&COUNTA(B4:B9)&\" exercises   ·   \"&SUM(C4:C9)&\" working sets   ·   compound first, then isolation   ·   log your lifts in the yellow columns →\"",
    "exercises": [
      [
        1,
        "Lat Pulldown",
        4,
        "8-12",
        "90s",
        "Pull to chest, squeeze lats",
        "=HYPERLINK(\"https://musclewiki.com/exercise/machine-pulldown\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Full_Range-Of-Motion_Lat_Pulldown\",\"📷 Frames\")"
      ],
      [
        2,
        "Seated Cable Row",
        3,
        "8-12",
        "75s",
        "Full stretch and squeeze",
        "=HYPERLINK(\"https://musclewiki.com/exercise/machine-seated-cable-row\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Seated_Cable_Rows\",\"📷 Frames\")"
      ],
      [
        3,
        "Single Arm Dumbbell Row",
        3,
        "8-12",
        "75s",
        "Keep back flat",
        "=HYPERLINK(\"https://musclewiki.com/exercise/dumbbell-single-arm-row\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/One-Arm_Dumbbell_Row\",\"📷 Frames\")"
      ],
      [
        4,
        "Face Pull",
        3,
        "12-15",
        "60s",
        "External rotation",
        "=HYPERLINK(\"https://musclewiki.com/exercise/cable-seated-rope-face-pull\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Face_Pull\",\"📷 Frames\")"
      ],
      [
        5,
        "Dumbbell Biceps Curl",
        3,
        "8-12",
        "60s",
        "No swinging",
        "=HYPERLINK(\"https://musclewiki.com/exercise/dumbbell-curl\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Dumbbell_Bicep_Curl\",\"📷 Frames\")"
      ],
      [
        6,
        "Hammer Curl",
        3,
        "10-12",
        "60s",
        "Neutral grip",
        "=HYPERLINK(\"https://musclewiki.com/exercise/dumbbell-hammer-curl\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Hammer_Curls\",\"📷 Frames\")"
      ]
    ]
  },
  {
    "tabTitle": "Wed - Legs + Abs",
    "title": "WEDNESDAY  ·  LEGS + ABS",
    "subtitle": "=\"🏋  \"&COUNTA(B4:B10)&\" exercises   ·   \"&SUM(C4:C10)&\" working sets   ·   compound first, then isolation   ·   log your lifts in the yellow columns →\"",
    "exercises": [
      [
        1,
        "Barbell Squats",
        4,
        "6-10",
        "120s",
        "Depth and form first",
        "=HYPERLINK(\"https://musclewiki.com/exercise/barbell-squat\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Barbell_Squat\",\"📷 Frames\")"
      ],
      [
        2,
        "Leg Press",
        3,
        "10-12",
        "90s",
        "Full range of motion",
        "=HYPERLINK(\"https://musclewiki.com/exercise/machine-leg-press\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Leg_Press\",\"📷 Frames\")"
      ],
      [
        3,
        "Leg Extension",
        3,
        "10-15",
        "60s",
        "Controlled squeeze",
        "=HYPERLINK(\"https://musclewiki.com/exercise/machine-leg-extension\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Leg_Extensions\",\"📷 Frames\")"
      ],
      [
        4,
        "Lying Leg Curl",
        3,
        "10-12",
        "60s",
        "Full stretch",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Lying_Leg_Curls\",\"📷 View\")",
        "=HYPERLINK(\"https://www.youtube.com/results?search_query=lying+leg+curl+form\",\"▶ YouTube\")"
      ],
      [
        5,
        "Seated Calf Raise",
        3,
        "10-15",
        "60s",
        "Pause at the top",
        "=HYPERLINK(\"https://musclewiki.com/exercise/machine-seated-calf-raises\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Seated_Calf_Raise\",\"📷 Frames\")"
      ],
      [
        6,
        "Hanging Leg Raise",
        3,
        "8-15",
        "60s",
        "Control the swing",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Hanging_Leg_Raise\",\"📷 View\")",
        "=HYPERLINK(\"https://www.youtube.com/results?search_query=hanging+leg+raise+form\",\"▶ YouTube\")"
      ],
      [
        7,
        "Cable Crunch",
        3,
        "10-15",
        "60s",
        "Round the spine",
        "=HYPERLINK(\"https://musclewiki.com/exercise/cable-rope-kneeling-crunch\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Cable_Crunch\",\"📷 Frames\")"
      ]
    ]
  },
  {
    "tabTitle": "Thu - Chest + Shoulders",
    "title": "THURSDAY  ·  CHEST + SHOULDERS",
    "subtitle": "=\"🏋  \"&COUNTA(B4:B8)&\" exercises   ·   \"&SUM(C4:C8)&\" working sets   ·   compound first, then isolation   ·   log your lifts in the yellow columns →\"",
    "exercises": [
      [
        1,
        "Incline Dumbbell Press",
        4,
        "8-12",
        "90s",
        "Upper chest, different angle from Monday",
        "=HYPERLINK(\"https://musclewiki.com/exercise/dumbbell-incline-bench-press\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Incline_Dumbbell_Press\",\"📷 Frames\")"
      ],
      [
        2,
        "Low-to-High Cable Fly",
        3,
        "10-15",
        "60s",
        "Upper chest squeeze",
        "=HYPERLINK(\"https://musclewiki.com/exercise/cable-standing-incline-chest-fly\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Low_Cable_Crossover\",\"📷 Frames\")"
      ],
      [
        3,
        "Dumbbell Shoulder Press",
        3,
        "8-12",
        "90s",
        "Stable core, full lockout",
        "=HYPERLINK(\"https://musclewiki.com/exercise/dumbbell-seated-overhead-press\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Dumbbell_Shoulder_Press\",\"📷 Frames\")"
      ],
      [
        4,
        "Dumbbell Lateral Raise",
        3,
        "12-15",
        "60s",
        "Lead with elbows",
        "=HYPERLINK(\"https://musclewiki.com/exercise/dumbbell-lateral-raise\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Side_Lateral_Raise\",\"📷 Frames\")"
      ],
      [
        5,
        "Reverse Pec Deck / Rear Delt Fly",
        3,
        "12-15",
        "60s",
        "Squeeze rear delts",
        "=HYPERLINK(\"https://musclewiki.com/exercise/machine-reverse-fly\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Reverse_Machine_Flyes\",\"📷 Frames\")"
      ]
    ]
  },
  {
    "tabTitle": "Fri - Back + Arms",
    "title": "FRIDAY  ·  BACK + ARMS",
    "subtitle": "=\"🏋  \"&COUNTA(B4:B10)&\" exercises   ·   \"&SUM(C4:C10)&\" working sets   ·   compound first, then isolation   ·   log your lifts in the yellow columns →\"",
    "exercises": [
      [
        1,
        "Barbell Bent-Over Row",
        4,
        "6-10",
        "90s",
        "Flat back, pull to hip",
        "=HYPERLINK(\"https://musclewiki.com/exercise/barbell-bent-over-row\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Bent_Over_Barbell_Row\",\"📷 Frames\")"
      ],
      [
        2,
        "Wide Grip Lat Pulldown",
        3,
        "8-12",
        "75s",
        "Width focus",
        "=HYPERLINK(\"https://musclewiki.com/exercise/machine-pulldown\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Wide-Grip_Lat_Pulldown\",\"📷 Frames\")"
      ],
      [
        3,
        "Straight-Arm Pulldown",
        3,
        "10-15",
        "60s",
        "Arms straight, squeeze lats",
        "=HYPERLINK(\"https://musclewiki.com/exercise/cable-straight-arm-pull-in\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Straight-Arm_Pulldown\",\"📷 Frames\")"
      ],
      [
        4,
        "Cable Biceps Curl",
        3,
        "8-12",
        "60s",
        "Constant tension",
        "=HYPERLINK(\"https://musclewiki.com/exercise/cable-bar-curl\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Standing_Biceps_Cable_Curl\",\"📷 Frames\")"
      ],
      [
        5,
        "Preacher Curl",
        3,
        "8-12",
        "60s",
        "Full stretch at bottom",
        "=HYPERLINK(\"https://musclewiki.com/exercise/ez-bar-preacher-curl\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Preacher_Curl\",\"📷 Frames\")"
      ],
      [
        6,
        "EZ-Bar Skull Crusher",
        3,
        "8-12",
        "60s",
        "Elbows stay put, lower to forehead",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/EZ-Bar_Skullcrusher\",\"📷 View\")",
        "=HYPERLINK(\"https://musclewiki.com/exercise/barbell-skullcrusher\",\"▶ Similar\")"
      ],
      [
        7,
        "Rope Triceps Pushdown",
        3,
        "10-15",
        "60s",
        "Split the rope at the bottom",
        "=HYPERLINK(\"https://musclewiki.com/exercise/cable-rope-pushdown\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Triceps_Pushdown_-_Rope_Attachment\",\"📷 Frames\")"
      ]
    ]
  },
  {
    "tabTitle": "Sat - Legs + Shoulders",
    "title": "SATURDAY  ·  LEGS + SHOULDERS  (+ ABS FINISHER)",
    "subtitle": "=\"🏋  \"&COUNTA(B4:B11)&\" exercises   ·   \"&SUM(C4:C11)&\" working sets   ·   compound first, then isolation   ·   log your lifts in the yellow columns →\"",
    "exercises": [
      [
        1,
        "Romanian Deadlift",
        4,
        "8-12",
        "90s",
        "Flat back, hinge at hips",
        "=HYPERLINK(\"https://musclewiki.com/exercise/barbell-romanian-deadlift\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Romanian_Deadlift\",\"📷 Frames\")"
      ],
      [
        2,
        "Dumbbell Walking Lunges",
        3,
        "8-12/leg",
        "75s",
        "Controlled step, upright torso",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Dumbbell_Lunges\",\"📷 View\")",
        "=HYPERLINK(\"https://musclewiki.com/exercise/dumbbell-forward-lunge\",\"▶ Similar\")"
      ],
      [
        3,
        "Leg Curl",
        3,
        "10-15",
        "60s",
        "Hamstrings focus",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Lying_Leg_Curls\",\"📷 View\")",
        "=HYPERLINK(\"https://www.youtube.com/results?search_query=leg+curl+form\",\"▶ YouTube\")"
      ],
      [
        4,
        "Standing Calf Raise",
        4,
        "10-15",
        "60s",
        "Full range, pause at top",
        "=HYPERLINK(\"https://musclewiki.com/exercise/machine-standing-calf-raises\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Standing_Calf_Raises\",\"📷 Frames\")"
      ],
      [
        5,
        "Cable Lateral Raise",
        3,
        "12-15",
        "60s",
        "Constant tension, no swing",
        "=HYPERLINK(\"https://musclewiki.com/exercise/cable-low-single-arm-lateral-raise\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Cable_Seated_Lateral_Raise\",\"📷 Frames\")"
      ],
      [
        6,
        "Face Pull",
        3,
        "12-15",
        "60s",
        "External rotation, rear delts",
        "=HYPERLINK(\"https://musclewiki.com/exercise/cable-seated-rope-face-pull\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Face_Pull\",\"📷 Frames\")"
      ],
      [
        7,
        "Decline Sit-up",
        3,
        "10-15",
        "60s",
        "Controlled, don't yank neck",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Decline_Crunch\",\"📷 View\")",
        "=HYPERLINK(\"https://musclewiki.com/exercise/bodyweight-situp\",\"▶ Similar\")"
      ],
      [
        8,
        "Bicycle Crunches",
        3,
        "12-20/side",
        "60s",
        "Slow and controlled",
        "=HYPERLINK(\"https://musclewiki.com/exercise/bicycle-crunch\",\"▶ Watch\")",
        "=HYPERLINK(\"https://github.com/yuhonas/free-exercise-db/tree/main/exercises/Air_Bike\",\"📷 Frames\")"
      ]
    ]
  }
];

var LISTS_DATA_ = [
  [
    "Barbell Bench Press",
    "Chest",
    "Mon",
    "",
    "Monday",
    "Chest"
  ],
  [
    "Incline Dumbbell Press",
    "Chest",
    "Mon, Thu",
    "",
    "Tuesday",
    "Back"
  ],
  [
    "Low-to-High Cable Fly",
    "Chest",
    "Thu",
    "",
    "Wednesday",
    "Shoulders"
  ],
  [
    "Pec Deck / Cable Fly",
    "Chest",
    "Mon",
    "",
    "Thursday",
    "Biceps"
  ],
  [
    "Barbell Bent-Over Row",
    "Back",
    "Fri",
    "",
    "Friday",
    "Triceps"
  ],
  [
    "Lat Pulldown",
    "Back",
    "Tue",
    "",
    "Saturday",
    "Quads"
  ],
  [
    "Seated Cable Row",
    "Back",
    "Tue",
    "",
    "Sunday",
    "Hamstrings"
  ],
  [
    "Single Arm Dumbbell Row",
    "Back",
    "Tue",
    "",
    "",
    "Calves"
  ],
  [
    "Straight-Arm Pulldown",
    "Back",
    "Fri",
    "",
    "",
    "Abs"
  ],
  [
    "Wide Grip Lat Pulldown",
    "Back",
    "Fri",
    "",
    "",
    "Other"
  ],
  [
    "Cable Lateral Raise",
    "Shoulders",
    "Sat",
    "",
    "",
    ""
  ],
  [
    "Dumbbell Lateral Raise",
    "Shoulders",
    "Thu",
    "",
    "",
    ""
  ],
  [
    "Dumbbell Shoulder Press",
    "Shoulders",
    "Thu",
    "",
    "",
    ""
  ],
  [
    "Face Pull",
    "Shoulders",
    "Tue, Sat",
    "",
    "",
    ""
  ],
  [
    "Reverse Pec Deck / Rear Delt Fly",
    "Shoulders",
    "Thu",
    "",
    "",
    ""
  ],
  [
    "Cable Biceps Curl",
    "Biceps",
    "Fri",
    "",
    "",
    ""
  ],
  [
    "Dumbbell Biceps Curl",
    "Biceps",
    "Tue",
    "",
    "",
    ""
  ],
  [
    "Hammer Curl",
    "Biceps",
    "Tue",
    "",
    "",
    ""
  ],
  [
    "Preacher Curl",
    "Biceps",
    "Fri",
    "",
    "",
    ""
  ],
  [
    "EZ-Bar Skull Crusher",
    "Triceps",
    "Fri",
    "",
    "",
    ""
  ],
  [
    "Overhead Triceps Extension",
    "Triceps",
    "Mon",
    "",
    "",
    ""
  ],
  [
    "Rope Triceps Pushdown",
    "Triceps",
    "Fri",
    "",
    "",
    ""
  ],
  [
    "Triceps Pushdown (Cable)",
    "Triceps",
    "Mon",
    "",
    "",
    ""
  ],
  [
    "Barbell Squats",
    "Quads",
    "Wed",
    "",
    "",
    ""
  ],
  [
    "Dumbbell Walking Lunges",
    "Quads",
    "Sat",
    "",
    "",
    ""
  ],
  [
    "Leg Extension",
    "Quads",
    "Wed",
    "",
    "",
    ""
  ],
  [
    "Leg Press",
    "Quads",
    "Wed",
    "",
    "",
    ""
  ],
  [
    "Leg Curl",
    "Hamstrings",
    "Sat",
    "",
    "",
    ""
  ],
  [
    "Lying Leg Curl",
    "Hamstrings",
    "Wed",
    "",
    "",
    ""
  ],
  [
    "Romanian Deadlift",
    "Hamstrings",
    "Sat",
    "",
    "",
    ""
  ],
  [
    "Seated Calf Raise",
    "Calves",
    "Wed",
    "",
    "",
    ""
  ],
  [
    "Standing Calf Raise",
    "Calves",
    "Sat",
    "",
    "",
    ""
  ],
  [
    "Bicycle Crunches",
    "Abs",
    "Sat",
    "",
    "",
    ""
  ],
  [
    "Cable Crunch",
    "Abs",
    "Wed",
    "",
    "",
    ""
  ],
  [
    "Decline Sit-up",
    "Abs",
    "Sat",
    "",
    "",
    ""
  ],
  [
    "Hanging Leg Raise",
    "Abs",
    "Wed",
    "",
    "",
    ""
  ]
];

/**
 * Main entry point: creates or populates all 15 zero-data tabs in the active spreadsheet.
 */
function setupBlankGymSheet() {
  var ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) { ss = null; }
  if (!ss) {
    ss = SpreadsheetApp.create('Gym Workout Tracker');
  } else {
    ss.rename('Gym Workout Tracker');
  }
  ss.setSpreadsheetTimeZone(SETUP_TZ);

  var tabOrder = [
    'Weekly Overview',
    'Analytics',
    'This Week',
    'Mon - Chest + Triceps',
    'Tue - Back + Biceps',
    'Wed - Legs + Abs',
    'Thu - Chest + Shoulders',
    'Fri - Back + Arms',
    'Sat - Legs + Shoulders',
    'Tips',
    'Workout Log',
    'Lists',
    'Monthly Summary',
    'Monthly Archive',
    'Automation Log'
  ];

  // Create or reset tabs
  var sheets = {};
  for (var i = 0; i < tabOrder.length; i++) {
    var name = tabOrder[i];
    var sh = ss.getSheetByName(name);
    if (!sh) {
      sh = ss.insertSheet(name);
    } else {
      sh.clear();
      var charts = sh.getCharts();
      for (var c = 0; c < charts.length; c++) { sh.removeChart(charts[c]); }
    }
    sheets[name] = sh;
  }

  // Remove default Sheet1 if still present
  var def = ss.getSheetByName('Sheet1');
  if (def && ss.getSheets().length > 1) {
    ss.deleteSheet(def);
  }

  // Reorder tabs 1..15
  for (var idx = 0; idx < tabOrder.length; idx++) {
    ss.setActiveSheet(sheets[tabOrder[idx]]);
    ss.moveActiveSheet(idx + 1);
  }

  // Build data tabs first so cross-sheet formulas resolve cleanly
  buildListsTab_(sheets['Lists']);
  buildWorkoutLogTab_(sheets['Workout Log'], sheets['Lists']);
  for (var d = 0; d < DAY_PLANS_.length; d++) {
    buildDayTab_(sheets[DAY_PLANS_[d].tabTitle], DAY_PLANS_[d]);
  }
  buildTipsTab_(sheets['Tips']);
  buildWeeklyOverviewTab_(sheets['Weekly Overview'], ss, sheets);
  buildMonthlySummaryTab_(sheets['Monthly Summary']);
  buildMonthlyArchiveTab_(sheets['Monthly Archive']);
  buildAutomationLogTab_(sheets['Automation Log']);
  buildThisWeekTab_(sheets['This Week']);
  buildAnalyticsTab_(sheets['Analytics']);

  ss.setActiveSheet(sheets['Weekly Overview']);
  SpreadsheetApp.flush();
  Logger.log('Gym Workout Tracker created successfully: ' + ss.getUrl());
  return ss.getUrl();
}

function styleBanner_(sh, rangeA1, title, bg) {
  var r = sh.getRange(rangeA1);
  r.merge();
  r.setValue(title)
    .setBackground(bg || THEME.SLATE_DARK)
    .setFontColor(THEME.WHITE)
    .setFontFamily(SETUP_FONT)
    .setFontWeight('bold')
    .setFontSize(13)
    .setVerticalAlignment('middle');
}

function styleHeaderRow_(sh, rangeA1) {
  sh.getRange(rangeA1)
    .setBackground(THEME.SLATE_MID)
    .setFontColor(THEME.WHITE)
    .setFontFamily(SETUP_FONT)
    .setFontWeight('bold')
    .setFontSize(10)
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');
}

function buildListsTab_(sh) {
  sh.setFrozenRows(1);
  sh.getRange('A1:F1').setValues([['Exercise', 'Muscle Group', 'Used on', '', 'Days', 'Muscle Groups']]);
  styleHeaderRow_(sh, 'A1:F1');
  if (LISTS_DATA_.length > 0) {
    sh.getRange(2, 1, LISTS_DATA_.length, 6).setValues(LISTS_DATA_).setFontFamily(SETUP_FONT).setFontSize(10);
  }
  sh.setColumnWidths(1, 1, 240);
  sh.setColumnWidths(2, 2, 130);
  sh.setColumnWidths(5, 2, 130);
}

function buildWorkoutLogTab_(sh, listsSh) {
  sh.setFrozenRows(1);
  var headers = [[
    'Timestamp', 'Date', 'Week #', 'Day', 'Muscle Group', 'Exercise', 'Set #',
    'Weight (kg)', 'Reps', 'Volume (kg)', 'RPE (1-10)', 'Notes', 'Entry ID', 'Week Start'
  ]];
  sh.getRange('A1:N1').setValues(headers);
  styleHeaderRow_(sh, 'A1:N1');
  sh.setRowHeight(1, 32);

  // Row 2 open-ended array formulas (0 logged workout rows)
  sh.getRange('C2').setFormula('=ARRAYFORMULA(IF(B2:B="","",ISOWEEKNUM(B2:B)))');
  sh.getRange('E2').setFormula('=ARRAYFORMULA(IF(F2:F="","",IFERROR(VLOOKUP(F2:F,Lists!$A$2:$B$100,2,FALSE),"Other")))');
  sh.getRange('J2').setFormula('=ARRAYFORMULA(IF(ISNUMBER(H2:H)*ISNUMBER(I2:I),H2:H*I2:I,""))');
  sh.getRange('N2').setFormula('=ARRAYFORMULA(IF(B2:B="","",B2:B-WEEKDAY(B2:B,3)))');

  sh.getRange('A2:N1000').setFontFamily(SETUP_FONT).setFontSize(10);
  sh.getRange('A2:A1000').setNumberFormat('yyyy-mm-dd hh:mm');
  sh.getRange('B2:B1000').setNumberFormat('yyyy-mm-dd');
  sh.getRange('N2:N1000').setNumberFormat('yyyy-mm-dd');
  sh.getRange('H2:J1000').setNumberFormat('#,##0.##');

  // Exercise dropdown validation
  var exRule = SpreadsheetApp.newDataValidation()
    .requireValueInRange(listsSh.getRange('A2:A100'), true)
    .setAllowInvalid(true)
    .build();
  sh.getRange('F2:F1000').setDataValidation(exRule);

  var widths = [145, 105, 75, 100, 120, 230, 65, 95, 70, 105, 90, 200, 175, 105];
  for (var i = 0; i < widths.length; i++) { sh.setColumnWidth(i + 1, widths[i]); }
}

function buildDayTab_(sh, plan) {
  sh.setFrozenRows(3);
  styleBanner_(sh, 'A1:K1', plan.title, THEME.SLATE_DARK);
  sh.setRowHeight(1, 36);

  sh.getRange('A2:H2').merge().setValue(plan.subtitle)
    .setFontFamily(SETUP_FONT).setFontSize(10).setFontColor(THEME.SLATE_MUTED).setVerticalAlignment('middle');
  sh.getRange('I2').insertCheckboxes().setValue(false).setHorizontalAlignment('center');
  sh.getRange('J2:K2').merge().setValue('Log this workout')
    .setFontFamily(SETUP_FONT).setFontWeight('bold').setFontColor(THEME.EMERALD).setVerticalAlignment('middle');
  sh.setRowHeight(2, 28);

  sh.getRange('A3:K3').setValues([[
    '#', 'Exercise', 'Sets', 'Reps', 'Rest', 'Form Cue', 'Demo', 'Alt Demo',
    'Weight (kg)', 'Reps Done', 'Notes'
  ]]);
  styleHeaderRow_(sh, 'A3:K3');
  sh.setRowHeight(3, 30);

  if (plan.exercises.length > 0) {
    sh.getRange(4, 1, plan.exercises.length, 8).setValues(plan.exercises)
      .setFontFamily(SETUP_FONT).setFontSize(10).setVerticalAlignment('middle');
    sh.getRange(4, 9, plan.exercises.length, 3)
      .setBackground(THEME.YELLOW_INPUT)
      .setFontFamily(SETUP_FONT).setFontSize(10)
      .setBorder(true, true, true, true, true, true, THEME.BORDER, SpreadsheetApp.BorderStyle.SOLID);
    for (var r = 4; r < 4 + plan.exercises.length; r++) { sh.setRowHeight(r, 30); }
  }

  var tipRow = 4 + plan.exercises.length + 1;
  sh.getRange(tipRow, 1, 1, 11).merge()
    .setValue('Warm up with 1-2 lighter sets of the first lift  ·  Add weight when you hit the top of the rep range on every set  ·  Form first, ego last.')
    .setFontFamily(SETUP_FONT).setFontSize(9).setFontColor(THEME.SLATE_MUTED);

  var widths = [40, 230, 60, 95, 75, 240, 95, 95, 110, 110, 180];
  for (var i = 0; i < widths.length; i++) { sh.setColumnWidth(i + 1, widths[i]); }
}

function buildTipsTab_(sh) {
  sh.setFrozenRows(3);
  styleBanner_(sh, 'A1:B1', 'HOW TO USE THIS PLAN', THEME.SLATE_DARK);
  sh.setRowHeight(1, 36);
  sh.getRange('A2:B2').merge().setValue('Quick rules, links and logging — everything you need at the gym')
    .setFontFamily(SETUP_FONT).setFontSize(10).setFontColor(THEME.SLATE_MUTED);
  sh.getRange('A3:B3').setValues([['Topic', 'Details']]);
  styleHeaderRow_(sh, 'A3:B3');

  var tips = [
    ['Weekly split', 'Mon Chest + Triceps · Tue Back + Biceps · Wed Legs + Abs · Thu Chest + Shoulders · Fri Back + Arms · Sat Legs + Shoulders (+ abs finisher) · Sun rest.'],
    ['Double frequency', 'Chest, back, shoulders, legs, biceps, triceps and abs are each trained twice a week with at least one day between sessions for the same muscle.'],
    ['Angle variation', 'The two sessions for a muscle use different angles or tools: flat vs incline chest, vertical vs horizontal pulls, squat vs hinge, seated vs standing calves.'],
    ['Animation links', 'Watch opens an animated demo on MuscleWiki. Frames opens the open-source free-exercise-db page with start/end photos and instructions.'],
    ['Logging', 'Fill Weight (kg), Reps done and Notes in the yellow columns on each day tab, or log faster from the mobile Web App.'],
    ['Progressive overload', 'Increase weight by +2.5 kg when you hit the top of the rep range cleanly on every working set.'],
    ['Warm-up', '5-10 minutes light cardio/mobility, then 1-2 lighter ramp-up sets of the first compound lift.'],
    ['Rest times', '90-120s on main compounds (squat, bench, row, RDL). 60-75s on isolation work.'],
    ['Recovery', 'Sunday is a full rest day. Walk, sleep 7-9 hours, and hit daily protein targets.']
  ];
  sh.getRange(4, 1, tips.length, 2).setValues(tips)
    .setFontFamily(SETUP_FONT).setFontSize(10).setWrap(true).setVerticalAlignment('middle');
  sh.getRange(4, 1, tips.length, 1).setFontWeight('bold');
  sh.setColumnWidth(1, 180);
  sh.setColumnWidth(2, 680);
}

function buildWeeklyOverviewTab_(sh, ss, sheets) {
  sh.setHiddenGridlines(true);
  var url = ss.getUrl();
  styleBanner_(sh, 'A2:H2', 'WEEKLY TRAINING DASHBOARD', THEME.SLATE_DARK);
  sh.setRowHeight(2, 40);
  sh.getRange('A3:H3').merge()
    .setValue('6 training days  ·  every muscle group hit twice  ·  compound lifts first  ·  Sunday full rest  ·  tap "Open →" to jump to a day')
    .setFontFamily(SETUP_FONT).setFontSize(10).setFontColor(THEME.SLATE_MUTED);

  sh.getRange('A5:H5').setValues([['Day', 'Focus', 'Muscle Groups', 'Key Exercises', 'Sets x Reps', 'Rest', 'Notes', 'Go to day']]);
  styleHeaderRow_(sh, 'A5:H5');
  sh.setRowHeight(5, 30);

  var splitRows = [
    ['Monday', 'Chest + Triceps', 'Chest + Triceps', 'Bench, Incline Press, Pec Fly + Pushdown, Overhead Extension', '4 x 6-10 / 3 x 10-15', '60-120s', 'Flat + incline chest, direct triceps', '=HYPERLINK("' + url + '#gid=' + sheets['Mon - Chest + Triceps'].getSheetId() + '","Open →")'],
    ['Tuesday', 'Back + Biceps', 'Back + Biceps', 'Pulldown, Cable Row, DB Row, Face Pull + DB Curl, Hammer Curl', '3-4 x 8-15', '60-90s', 'Vertical pull + rows + curls', '=HYPERLINK("' + url + '#gid=' + sheets['Tue - Back + Biceps'].getSheetId() + '","Open →")'],
    ['Wednesday', 'Legs + Abs', 'Legs + Abs', 'Squat, Leg Press, Leg Ext, Leg Curl, Seated Calf + Hanging Raise, Cable Crunch', '3-4 x 6-15', '60-120s', 'Quad-dominant legs + core', '=HYPERLINK("' + url + '#gid=' + sheets['Wed - Legs + Abs'].getSheetId() + '","Open →")'],
    ['Thursday', 'Chest + Shoulders', 'Chest + Shoulders', 'Incline Press, Low-to-High Fly + DB Press, Lateral Raise, Rear Delt', '3-4 x 8-15', '60-90s', 'Upper chest + all three delt heads', '=HYPERLINK("' + url + '#gid=' + sheets['Thu - Chest + Shoulders'].getSheetId() + '","Open →")'],
    ['Friday', 'Back + Arms', 'Back + Biceps + Triceps', 'Barbell Row, Wide Pulldown, Straight-Arm + Curls, Skull Crusher, Rope Pushdown', '3-4 x 6-15', '60-90s', 'Heavy rows + both arms', '=HYPERLINK("' + url + '#gid=' + sheets['Fri - Back + Arms'].getSheetId() + '","Open →")'],
    ['Saturday', 'Legs + Shoulders', 'Legs + Shoulders + Abs', 'RDL, Lunges, Leg Curl, Standing Calf + Cable Lateral, Face Pull + Sit-up, Bicycle', '3-4 x 8-15', '60-90s', 'Hinge / hamstrings + side delts + abs finisher', '=HYPERLINK("' + url + '#gid=' + sheets['Sat - Legs + Shoulders'].getSheetId() + '","Open →")'],
    ['Sunday', 'Rest', 'Recovery', 'Sleep, protein, light walk / mobility', '—', '—', 'Full rest day', '—']
  ];
  sh.getRange('A6:H12').setValues(splitRows).setFontFamily(SETUP_FONT).setFontSize(10).setVerticalAlignment('middle');
  sh.getRange('A6:A12').setFontWeight('bold');
  sh.getRange('H6:H12').setHorizontalAlignment('center').setFontWeight('bold').setFontColor(THEME.EMERALD);

  styleBanner_(sh, 'A14:E14', 'WEEKLY VOLUME  ·  direct working sets per muscle (live from day tabs)', THEME.SLATE_MID);
  sh.setRowHeight(14, 34);
  sh.getRange('A15:E15').setValues([['Muscle', 'Sessions', 'Sets / week', 'How the two sessions differ', 'Volume']]);
  styleHeaderRow_(sh, 'A15:E15');

  var volRows = [
    ['Chest', 'Mon + Thu', "=SUM('Mon - Chest + Triceps'!C4:C6,'Thu - Chest + Shoulders'!C4:C5)", 'Mon flat / mid + fly · Thu incline + low-to-high fly', '=SPARKLINE(C16,{"charttype","bar";"max",24;"color1","#059669"})'],
    ['Back', 'Tue + Fri', "=SUM('Tue - Back + Biceps'!C4:C6,'Fri - Back + Arms'!C4:C6)", 'Tue vertical pull + rows · Fri heavy row + lats', '=SPARKLINE(C17,{"charttype","bar";"max",24;"color1","#4F46E5"})'],
    ['Shoulders', 'Thu + Sat', "=SUM('Thu - Chest + Shoulders'!C6:C8,'Sat - Legs + Shoulders'!C8:C9)", 'Thu press + laterals + rear · Sat cable laterals + face pulls', '=SPARKLINE(C18,{"charttype","bar";"max",24;"color1","#0D9488"})'],
    ['Quads', 'Wed + Sat', "=SUM('Wed - Legs + Abs'!C4:C6,'Sat - Legs + Shoulders'!C5)", 'Wed squat / press / extension · Sat lunges', '=SPARKLINE(C19,{"charttype","bar";"max",24;"color1","#D97706"})'],
    ['Hamstrings', 'Wed + Sat', "=SUM('Wed - Legs + Abs'!C7,'Sat - Legs + Shoulders'!C4,'Sat - Legs + Shoulders'!C6)", 'Wed leg curl · Sat RDL + leg curl', '=SPARKLINE(C20,{"charttype","bar";"max",24;"color1","#059669"})'],
    ['Biceps', 'Tue + Fri', "=SUM('Tue - Back + Biceps'!C8:C9,'Fri - Back + Arms'!C7:C8)", 'Tue DB + hammer · Fri cable + preacher', '=SPARKLINE(C21,{"charttype","bar";"max",24;"color1","#4F46E5"})'],
    ['Triceps', 'Mon + Fri', "=SUM('Mon - Chest + Triceps'!C7:C8,'Fri - Back + Arms'!C9:C10)", 'Mon pushdown + overhead · Fri skull crusher + rope', '=SPARKLINE(C22,{"charttype","bar";"max",24;"color1","#0D9488"})'],
    ['Abs', 'Wed + Sat', "=SUM('Wed - Legs + Abs'!C9:C10,'Sat - Legs + Shoulders'!C10:C11)", 'Wed hanging raise + cable crunch · Sat sit-up + bicycle', '=SPARKLINE(C23,{"charttype","bar";"max",24;"color1","#64748B"})'],
    ['Calves', 'Wed + Sat', "='Wed - Legs + Abs'!C8+'Sat - Legs + Shoulders'!C7", 'Wed seated · Sat standing', '=SPARKLINE(C24,{"charttype","bar";"max",24;"color1","#64748B"})']
  ];
  sh.getRange('A16:E24').setValues(volRows).setFontFamily(SETUP_FONT).setFontSize(10).setVerticalAlignment('middle');
  sh.getRange('A16:A24').setFontWeight('bold');
  sh.getRange('C16:C24').setHorizontalAlignment('center').setFontWeight('bold');

  var widths = [110, 150, 160, 340, 145, 85, 220, 95];
  for (var i = 0; i < widths.length; i++) { sh.setColumnWidth(i + 1, widths[i]); }
}

function buildThisWeekTab_(sh) {
  sh.setHiddenGridlines(true);
  styleBanner_(sh, 'A1:G1', 'THIS WEEK  —  LIVE TRAINING PROGRESS', THEME.SLATE_DARK);
  sh.setRowHeight(1, 38);
  sh.getRange('A2:G2').merge()
    .setFormula('="Week of "&TEXT((TODAY()-WEEKDAY(TODAY(),3)),"dd mmm")&" – "&TEXT((TODAY()-WEEKDAY(TODAY(),3))+6,"dd mmm yyyy")&"  ·  updates live from Workout Log  ·  Monday to Sunday"')
    .setFontFamily(SETUP_FONT).setFontSize(10).setFontColor(THEME.SLATE_MUTED);

  // KPI strip
  sh.getRange('A4:G4').setValues([['WORKOUTS DONE', '', 'SETS LOGGED', '', 'WEEKLY VOLUME (kg)', '', 'WEEKLY COMPLETION']]);
  sh.getRange('A4:G4').setFontFamily(SETUP_FONT).setFontSize(9).setFontWeight('bold').setFontColor(THEME.SLATE_MUTED);
  sh.getRange('A5').setFormula('=IFERROR(ROWS(UNIQUE(FILTER(\'Workout Log\'!$B$2:$B,\'Workout Log\'!$B$2:$B>=(TODAY()-WEEKDAY(TODAY(),3)),\'Workout Log\'!$B$2:$B<=(TODAY()-WEEKDAY(TODAY(),3))+6))),0)&" / 6"');
  sh.getRange('C5').setFormula('=COUNTIFS(\'Workout Log\'!$B$2:$B,">="&(TODAY()-WEEKDAY(TODAY(),3)),\'Workout Log\'!$B$2:$B,"<="&(TODAY()-WEEKDAY(TODAY(),3))+6,\'Workout Log\'!$I$2:$I,">0")');
  sh.getRange('E5').setFormula('=SUMIFS(\'Workout Log\'!$J$2:$J,\'Workout Log\'!$B$2:$B,">="&(TODAY()-WEEKDAY(TODAY(),3)),\'Workout Log\'!$B$2:$B,"<="&(TODAY()-WEEKDAY(TODAY(),3))+6)');
  sh.getRange('G5').setFormula('=IF(SUM(C9:C14)=0,0,SUM(D9:D14)/SUM(C9:C14))');
  sh.getRange('A5:G5').setFontFamily(SETUP_FONT).setFontSize(16).setFontWeight('bold').setFontColor(THEME.SLATE_DARK);
  sh.getRange('E5').setNumberFormat('#,##0');
  sh.getRange('G5').setNumberFormat('0%');

  styleBanner_(sh, 'A7:F7', '1  ·  DAILY SPLIT CHECKLIST  ·  Monday to Saturday', THEME.SLATE_MID);
  sh.getRange('A8:F8').setValues([['Day', 'Split', 'Planned Sets', 'Logged Sets', 'Volume (kg)', 'Day Status']]);
  styleHeaderRow_(sh, 'A8:F8');

  var days = [
    ['Monday', 'Chest + Triceps', "=SUM('Mon - Chest + Triceps'!C4:C8)", 0],
    ['Tuesday', 'Back + Biceps', "=SUM('Tue - Back + Biceps'!C4:C9)", 1],
    ['Wednesday', 'Legs + Abs', "=SUM('Wed - Legs + Abs'!C4:C10)", 2],
    ['Thursday', 'Chest + Shoulders', "=SUM('Thu - Chest + Shoulders'!C4:C8)", 3],
    ['Friday', 'Back + Arms', "=SUM('Fri - Back + Arms'!C4:C10)", 4],
    ['Saturday', 'Legs + Shoulders', "=SUM('Sat - Legs + Shoulders'!C4:C11)", 5]
  ];
  var dayRows = [];
  for (var i = 0; i < days.length; i++) {
    var rowNum = 9 + i;
    var off = days[i][3];
    dayRows.push([
      days[i][0],
      days[i][1],
      days[i][2],
      '=COUNTIFS(\'Workout Log\'!$B$2:$B,(TODAY()-WEEKDAY(TODAY(),3))+' + off + ',\'Workout Log\'!$I$2:$I,">0")',
      '=SUMIFS(\'Workout Log\'!$J$2:$J,\'Workout Log\'!$B$2:$B,(TODAY()-WEEKDAY(TODAY(),3))+' + off + ')',
      '=IF(AND(C' + rowNum + '>0,D' + rowNum + '>=C' + rowNum + '),"Done",IF(D' + rowNum + '>0,"Partly Done",IF((TODAY()-WEEKDAY(TODAY(),3))+' + off + '=TODAY(),"Today",IF((TODAY()-WEEKDAY(TODAY(),3))+' + off + '>TODAY(),"Upcoming","Missed"))))'
    ]);
  }
  dayRows.push(['Sunday', 'Rest day', '—', '—', '—', 'Rest']);
  sh.getRange('A9:F15').setValues(dayRows).setFontFamily(SETUP_FONT).setFontSize(10);
  sh.getRange('E9:E14').setNumberFormat('#,##0');

  styleBanner_(sh, 'A17:G17', '2  ·  MUSCLE GROUP WEEKLY PROGRESS  ·  each muscle trained 2x / week', THEME.SLATE_MID);
  sh.getRange('A18:G18').setValues([['Muscle Group', 'Training Days', 'Weekly Target', 'Logged This Week', 'Sets Remaining', 'Completion %', 'Weekly Status']]);
  styleHeaderRow_(sh, 'A18:G18');

  var muscles = [
    ['Chest', 16, 1, 4], ['Back', 17, 2, 5], ['Shoulders', 18, 4, 6],
    ['Quads', 19, 3, 6], ['Hamstrings', 20, 3, 6], ['Biceps', 21, 2, 5],
    ['Triceps', 22, 1, 5], ['Abs', 23, 3, 6], ['Calves', 24, 3, 6]
  ];
  var mRows = [];
  for (var m = 0; m < muscles.length; m++) {
    var r = 19 + m;
    var woR = muscles[m][1];
    var d1 = muscles[m][2];
    var d2 = muscles[m][3];
    mRows.push([
      muscles[m][0],
      '=SUBSTITUTE(\'Weekly Overview\'!B' + woR + '," + "," & ")',
      "='Weekly Overview'!C" + woR,
      '=COUNTIFS(\'Workout Log\'!$E$2:$E,A' + r + ',\'Workout Log\'!$B$2:$B,">="&(TODAY()-WEEKDAY(TODAY(),3)),\'Workout Log\'!$B$2:$B,"<="&(TODAY()-WEEKDAY(TODAY(),3))+6,\'Workout Log\'!$I$2:$I,">0")',
      '=MAX(0,C' + r + '-D' + r + ')',
      '=IF(C' + r + '=0,0,D' + r + '/C' + r + ')',
      '=IF(D' + r + '>=C' + r + ',"Target Hit",IF(D' + r + '=0,"Not started yet",IF((N(INDEX($D$9:$D$14,' + d1 + ')>0)+N(INDEX($D$9:$D$14,' + d2 + ')>0))>=2,"Both days done · "&E' + r + '&" sets left","Day "&(N(INDEX($D$9:$D$14,' + d1 + ')>0)+N(INDEX($D$9:$D$14,' + d2 + ')>0))&" of 2 done · "&E' + r + '&" sets left")))'
    ]);
  }
  sh.getRange('A19:G27').setValues(mRows).setFontFamily(SETUP_FONT).setFontSize(10);
  sh.getRange('F19:F27').setNumberFormat('0%');

  // Planned vs Logged Sets Column Chart
  var chart = sh.newChart()
    .setChartType(Charts.ChartType.COLUMN)
    .addRange(sh.getRange('A18:A27'))
    .addRange(sh.getRange('C18:D27'))
    .setPosition(29, 1, 0, 0)
    .setOption('title', 'This Week: Planned vs Logged Sets by Muscle Group')
    .setOption('fontName', SETUP_FONT)
    .setOption('colors', [THEME.SLATE_MUTED, THEME.EMERALD])
    .setOption('legend', { position: 'top' })
    .setOption('width', 760)
    .setOption('height', 340)
    .build();
  sh.insertChart(chart);

  var widths = [125, 145, 115, 130, 125, 115, 220];
  for (var w = 0; w < widths.length; w++) { sh.setColumnWidth(w + 1, widths[w]); }
}

function buildMonthlySummaryTab_(sh) {
  sh.setFrozenRows(4);
  styleBanner_(sh, 'A1:I1', 'MONTHLY SUMMARY', THEME.SLATE_DARK);
  sh.setRowHeight(1, 36);
  sh.getRange('A2:I2').merge()
    .setValue("One row per month you trained · calculated live from Workout Log · frozen copies are saved on 'Monthly Archive'")
    .setFontFamily(SETUP_FONT).setFontSize(10).setFontColor(THEME.SLATE_MUTED);

  sh.getRange('A4:I4').setValues([[
    'Month', 'Workouts', 'Sets', 'Reps', 'Volume (kg)',
    'Volume / workout (kg)', 'Sets / workout', 'Top exercise', 'Top muscle group'
  ]]);
  styleHeaderRow_(sh, 'A4:I4');

  var rows = [];
  for (var i = 1; i <= 24; i++) {
    var r = 4 + i;
    rows.push([
      '=IFERROR(DATEVALUE(INDEX(SORT(UNIQUE(ARRAYFORMULA(TEXT(FILTER(\'Workout Log\'!$B$2:$B,\'Workout Log\'!$B$2:$B<>""),"yyyy-mm"))),1,FALSE),' + i + ')&"-01"),"")',
      '=IF($A' + r + '="","",IFERROR(ROWS(UNIQUE(FILTER(\'Workout Log\'!$B$2:$B,(\'Workout Log\'!$B$2:$B>=$A' + r + ')*(\'Workout Log\'!$B$2:$B<EDATE($A' + r + ',1))))),0))',
      '=IF($A' + r + '="","",COUNTIFS(\'Workout Log\'!$B$2:$B,">="&$A' + r + ',\'Workout Log\'!$B$2:$B,"<"&EDATE($A' + r + ',1),\'Workout Log\'!$I$2:$I,">0"))',
      '=IF($A' + r + '="","",SUMIFS(\'Workout Log\'!$I$2:$I,\'Workout Log\'!$B$2:$B,">="&$A' + r + ',\'Workout Log\'!$B$2:$B,"<"&EDATE($A' + r + ',1)))',
      '=IF($A' + r + '="","",SUMIFS(\'Workout Log\'!$J$2:$J,\'Workout Log\'!$B$2:$B,">="&$A' + r + ',\'Workout Log\'!$B$2:$B,"<"&EDATE($A' + r + ',1)))',
      '=IF($A' + r + '="","",IF(B' + r + '=0,0,E' + r + '/B' + r + '))',
      '=IF($A' + r + '="","",IF(B' + r + '=0,0,ROUND(C' + r + '/B' + r + ',1)))',
      '=IF($A' + r + '="","",IFERROR(INDEX(QUERY({\'Workout Log\'!$F$2:$F,\'Workout Log\'!$B$2:$B,\'Workout Log\'!$I$2:$I},"select Col1, count(Col3) where Col2 >= date \'"&TEXT($A' + r + ',"yyyy-mm-dd")&"\' and Col2 < date \'"&TEXT(EDATE($A' + r + ',1),"yyyy-mm-dd")&"\' and Col3 > 0 group by Col1 order by count(Col3) desc limit 1",0),2,1),"—"))',
      '=IF($A' + r + '="","",IFERROR(INDEX(QUERY({\'Workout Log\'!$E$2:$E,\'Workout Log\'!$B$2:$B,\'Workout Log\'!$I$2:$I},"select Col1, count(Col3) where Col2 >= date \'"&TEXT($A' + r + ',"yyyy-mm-dd")&"\' and Col2 < date \'"&TEXT(EDATE($A' + r + ',1),"yyyy-mm-dd")&"\' and Col3 > 0 group by Col1 order by count(Col3) desc limit 1",0),2,1),"—"))'
    ]);
  }
  sh.getRange('A5:I28').setValues(rows).setFontFamily(SETUP_FONT).setFontSize(10);
  sh.getRange('A5:A28').setNumberFormat('mmm yyyy');
  sh.getRange('E5:F28').setNumberFormat('#,##0');

  var chart = sh.newChart()
    .setChartType(Charts.ChartType.COLUMN)
    .addRange(sh.getRange('A4:A16'))
    .addRange(sh.getRange('E4:E16'))
    .setPosition(30, 1, 0, 0)
    .setOption('title', 'Monthly Training Volume (kg)')
    .setOption('fontName', SETUP_FONT)
    .setOption('colors', [THEME.EMERALD])
    .setOption('legend', { position: 'none' })
    .setOption('width', 760)
    .setOption('height', 320)
    .build();
  sh.insertChart(chart);
}

function buildMonthlyArchiveTab_(sh) {
  sh.setFrozenRows(4);
  styleBanner_(sh, 'A1:J1', 'MONTHLY ARCHIVE', THEME.SLATE_DARK);
  sh.setRowHeight(1, 36);
  sh.getRange('A2:J2').merge()
    .setValue('Frozen month-end totals · saved automatically on the 1st of each month (~6 am) or via Save last month · never recalculated')
    .setFontFamily(SETUP_FONT).setFontSize(10).setFontColor(THEME.SLATE_MUTED);
  sh.getRange('A4:J4').setValues([[
    'Month', 'Saved on', 'Workouts', 'Sets', 'Reps', 'Volume (kg)',
    'Volume / workout (kg)', 'Sets / workout', 'Top exercise', 'Top muscle group'
  ]]);
  styleHeaderRow_(sh, 'A4:J4');
  sh.getRange('A5:J50').setFontFamily(SETUP_FONT).setFontSize(10);
}

function buildAutomationLogTab_(sh) {
  sh.setFrozenRows(3);
  styleBanner_(sh, 'A1:C1', 'Automation log · one line per automatic run (newest at the bottom)', THEME.SLATE_DARK);
  sh.setRowHeight(1, 34);
  sh.getRange('A3:C3').setValues([['When', 'Job', 'Result']]);
  styleHeaderRow_(sh, 'A3:C3');
  sh.getRange('A4:C200').setFontFamily(SETUP_FONT).setFontSize(10);
  sh.setColumnWidth(1, 170);
  sh.setColumnWidth(2, 160);
  sh.setColumnWidth(3, 460);
}

function buildAnalyticsTab_(sh) {
  sh.setHiddenGridlines(true);
  styleBanner_(sh, 'A1:H1', 'ANALYTICS  ·  Training Performance', THEME.SLATE_DARK);
  sh.setRowHeight(1, 38);
  sh.getRange('A2:H2').merge()
    .setValue('Built from your Workout Log · only the days you actually train are counted · rest days never count')
    .setFontFamily(SETUP_FONT).setFontSize(10).setFontColor(THEME.SLATE_MUTED);

  // Quick actions + checkboxes G5:G7 (wired to Code.gs ANALYTICS_BUTTONS)
  styleBanner_(sh, 'A4:H4', 'QUICK ACTIONS  ·  Log a workout in 3 steps', THEME.SLATE_MID);
  sh.getRange('A5:F5').merge().setValue("1)  Type Weight (kg) + Reps done in the yellow cells of today's day tab, then tick the box");
  sh.getRange('A6:F6').merge().setValue('2)  Or open the quick-entry sidebar form and add a set in a few taps');
  sh.getRange('A7:F7').merge().setValue('3)  Month over? Save its totals to Monthly Archive (also runs automatically on the 1st)');
  sh.getRange('G5:G7').insertCheckboxes().setValue(false).setHorizontalAlignment('center');
  sh.getRange('H5:H7').setValues([["Log today's workout"], ['Open quick entry'], ['Save last month']]);
  sh.getRange('A5:H7').setFontFamily(SETUP_FONT).setFontSize(10).setVerticalAlignment('middle');
  sh.getRange('H5:H7').setFontWeight('bold').setFontColor(THEME.EMERALD);

  // Top KPI strip (empty-state safe with IFERROR)
  sh.getRange('A9:H9').setValues([['WORKOUTS', 'TOTAL VOLUME (kg)', '', 'TOTAL SETS', '', 'TOTAL REPS', '', 'THIS MONTH WORKOUTS']]);
  sh.getRange('A9:H9').setFontFamily(SETUP_FONT).setFontSize(9).setFontWeight('bold').setFontColor(THEME.SLATE_MUTED);

  sh.getRange('A10').setFormula('=IFERROR(ROWS(UNIQUE(FILTER(\'Workout Log\'!$B$2:$B,\'Workout Log\'!$B$2:$B<>""))),0)');
  sh.getRange('B10').setFormula('=SUM(\'Workout Log\'!$J$2:$J)');
  sh.getRange('D10').setFormula('=COUNT(\'Workout Log\'!$I$2:$I)');
  sh.getRange('F10').setFormula('=SUM(\'Workout Log\'!$I$2:$I)');
  sh.getRange('H10').setFormula('=IFERROR(ROWS(UNIQUE(FILTER(\'Workout Log\'!$B$2:$B,(\'Workout Log\'!$B$2:$B>=$F$13)*(\'Workout Log\'!$B$2:$B<EDATE($F$13,1))))),0)');
  sh.getRange('A10:H10').setFontFamily(SETUP_FONT).setFontSize(16).setFontWeight('bold').setFontColor(THEME.SLATE_DARK);
  sh.getRange('B10').setNumberFormat('#,##0');

  // Reference dates row 13
  sh.getRange('A13:G13').setValues([[
    'This week starts (Mon)', '=TODAY()-WEEKDAY(TODAY(),3)',
    'Last week starts', '=$B$13-7',
    'This month starts', '=DATE(YEAR(TODAY()),MONTH(TODAY()),1)',
    'Rest days never count — only dates with logged sets'
  ]]);
  sh.getRange('A13:G13').setFontFamily(SETUP_FONT).setFontSize(9).setFontColor(THEME.SLATE_MUTED);
  sh.getRange('B13').setNumberFormat('yyyy-mm-dd');
  sh.getRange('D13').setNumberFormat('yyyy-mm-dd');
  sh.getRange('F13').setNumberFormat('yyyy-mm-dd');

  // Muscle Group Split summary table (rows 16-26)
  styleBanner_(sh, 'A15:E15', 'MUSCLE GROUP SPLIT  ·  All-time sets & volume', THEME.SLATE_MID);
  sh.getRange('A16:E16').setValues([['Muscle Group', 'Total Sets', 'Total Reps', 'Total Volume (kg)', 'Share of Sets']]);
  styleHeaderRow_(sh, 'A16:E16');
  var mgList = ['Chest', 'Back', 'Shoulders', 'Quads', 'Hamstrings', 'Biceps', 'Triceps', 'Abs', 'Calves'];
  var mgRows = [];
  for (var m = 0; m < mgList.length; m++) {
    var r = 17 + m;
    mgRows.push([
      mgList[m],
      '=COUNTIFS(\'Workout Log\'!$E$2:$E,A' + r + ',\'Workout Log\'!$I$2:$I,">0")',
      '=SUMIFS(\'Workout Log\'!$I$2:$I,\'Workout Log\'!$E$2:$E,A' + r + ')',
      '=SUMIFS(\'Workout Log\'!$J$2:$J,\'Workout Log\'!$E$2:$E,A' + r + ')',
      '=IF(SUM($B$17:$B$25)=0,0,B' + r + '/SUM($B$17:$B$25))'
    ]);
  }
  sh.getRange('A17:E25').setValues(mgRows).setFontFamily(SETUP_FONT).setFontSize(10);
  sh.getRange('D17:D25').setNumberFormat('#,##0');
  sh.getRange('E17:E25').setNumberFormat('0.0%');

  // Muscle Group Split chart
  var mgChart = sh.newChart()
    .setChartType(Charts.ChartType.BAR)
    .addRange(sh.getRange('A16:B25'))
    .setPosition(27, 1, 0, 0)
    .setOption('title', 'Muscle Group Split (Total Sets Logged)')
    .setOption('fontName', SETUP_FONT)
    .setOption('colors', [THEME.EMERALD])
    .setOption('legend', { position: 'none' })
    .setOption('width', 760)
    .setOption('height', 320)
    .build();
  sh.insertChart(mgChart);

  var widths = [145, 145, 110, 145, 120, 130, 60, 165];
  for (var i = 0; i < widths.length; i++) { sh.setColumnWidth(i + 1, widths[i]); }
}
