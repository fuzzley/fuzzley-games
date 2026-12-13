/**
 * The moments the mocks show: each a board to start from and a script of
 * presses, waits and pictures.
 */

/**
 * @typedef {object} Spec A board to start from, as `Play.setUp` takes it.
 * @property {string[]} rows
 * @property {string[]} [queue] The clumps in the order they come, the first
 *   in play.
 * @property {string[]} [waiting] The others the crowd shows waiting.
 * @property {{ turn: number, x: number }} [active]
 * @property {string | null} [pocket]
 * @property {number} [score]
 * @property {number} [cleared]
 * @property {number} [level]
 * @property {number} [static]
 */

/**
 * @typedef {number | string | [string]} Step A wait in ms, a press by name
 *   (`left`, `right`, `turn`, `back`, `down`, `drop`, `pocket`, `shake`,
 *   `pause`), a line of script that starts with `js:`, or a caption in
 *   brackets, which takes a picture.
 */

/**
 * @typedef {object} Scene
 * @property {string} name The file's name.
 * @property {string} title
 * @property {Spec} spec
 * @property {Step[]} script
 * @property {'board' | 'page'} [crop] How much of the page a picture shows.
 * @property {number} [rowsShown] How many of the board's rows a picture
 *   shows, from the floor up, for a closer look.
 * @property {boolean} [clip] Whether to film it too.
 * @property {string} [query] More to add to the page's address.
 */

const QUEUE = ["tee", "stick-4", "square", "elbow"];

/** @type {Scene[]} */
export const SCENES = [
  {
    name: "a-clump",
    title: "A clump comes in, moves, turns and settles",
    spec: {
      rows: ["........", "4.......", "44...2..", "5443322.", "5566352."],
      queue: ["hook-right", "stick-3", "hook-left", "square"],
      cleared: 10,
      level: 2,
    },
    script: [
      260,
      ["It comes in above the rim. The lanes under it are lit."],
      "right",
      "right",
      "right",
      60,
      ["Moving sideways: it glides, and glances the way it goes."],
      "back",
      "right",
      200,
      ["Turned upright, and moved against the wall."],
      "turn",
      50,
      ["No room to turn back there, so it squeezes a square to the left."],
      "down",
      "down",
      "down",
      "down",
      "down",
      "down",
      "down",
      "down",
      "down",
      "down",
      120,
      ["Moved down by hand, a row a step."],
      "down",
      "down",
      "down",
      300,
      ["On the pile it settles for half a second. A move puts that off."],
      330,
      ["At rest. It squashes and blinks, and stays the color it was."],
    ],
  },
  {
    name: "where-it-lands",
    title: "Where a clump will land: the pile tells you",
    query: "relaxed",
    rowsShown: 7,
    spec: {
      rows: ["........", "33....4.", "33.2264.", "4432266."],
      queue: ["stick-3", "tee", "square", "elbow"],
    },
    script: [
      "down",
      "down",
      "down",
      "down",
      "down",
      "down",
      "down",
      "down",
      "down",
      400,
      ["Over a step. It would rest on 2 and leave a gap. Those 2 look up."],
      "right",
      400,
      ["Over a flat run. All 3 look up, stand taller and smile: no gap."],
      "right",
      "right",
      400,
      ["Over a bump. It would perch on 1, so only that 1 looks up."],
      "left",
      "left",
      "left",
      "turn",
      "left",
      400,
      ["Upright over the well. The one at the bottom smiles."],
      "drop",
      500,
      ["Dropped. No mark was drawn on the board at any time."],
    ],
  },
  {
    name: "a-row",
    title: "A row clears",
    clip: true,
    spec: {
      rows: ["........", "3.......", "33.44222", "3344.662"],
      queue: ["elbow", ...QUEUE],
      active: { turn: 1, x: 2 },
    },
    script: [
      300,
      ["The row needs 1 more. Its fuzzballs look at the gap."],
      "drop",
      40,
      ["Dropped. It squashes as it lands."],
      90,
      ["The row is full, so static runs along it from the left wall."],
      100,
      ["Each fuzzball frizzes up as the static reaches it, then hops off."],
      120,
      ["Fluff and the points earned. Another clump is in already."],
      220,
      ["What is left falls and lands."],
      330,
      ["At rest, about 600 ms after the drop."],
    ],
  },
  {
    name: "four-rows",
    title: "4 rows at once",
    clip: true,
    spec: {
      rows: [
        "........",
        ".2......",
        "22.5....",
        "4422355.",
        "4622355.",
        "4663325.",
        "4663322.",
      ],
      queue: ["stick-4", ...QUEUE],
      active: { turn: 1, x: 5 },
      score: 2300,
      cleared: 16,
      level: 2,
      static: 3,
    },
    script: [
      300,
      ["A stick of 4 over a gap 4 deep."],
      "drop",
      60,
      ["Down it goes."],
      110,
      ["Static runs all 4 rows at once. The bell is a 4-note strum."],
      120,
      ["All 32 hop. The board shakes a little, 5 px."],
      170,
      ["8 static for 4 rows. The rails fill as static builds."],
      330,
      ["The rest lands 4 rows down."],
    ],
  },
  {
    name: "cut-loose",
    title: "What is cut loose falls",
    spec: {
      rows: [
        "........",
        "...66...",
        "...66...",
        ".4444333",
        "44...333",
        "4222443.",
      ],
      queue: ["stick-3", ...QUEUE],
      active: { turn: 1, x: -1 },
    },
    script: [
      300,
      ["The pink square sits on a row that is 1 short."],
      "drop",
      200,
      ["The row clears under it."],
      230,
      ["Nothing holds the square now, so it falls as far as it can."],
      260,
      ["It lands 2 rows down, in the gap, not 1 row down over it."],
    ],
  },
  {
    name: "a-chain",
    title: "A chain: a fall fills another row",
    clip: true,
    spec: {
      rows: [
        "........",
        "...66...",
        "...66...",
        ".4444333",
        "444..333",
        "4222443.",
      ],
      queue: ["stick-3", ...QUEUE],
      active: { turn: 1, x: -1 },
      score: 800,
      cleared: 6,
      level: 1,
      static: 4,
    },
    script: [
      300,
      ["The same board, but the row below needs only the square."],
      "drop",
      200,
      ["The first row clears."],
      260,
      ["Nothing holds the square now, so it falls."],
      240,
      ["It lands in the gap and fills that row."],
      300,
      ["A chain. Static runs again, the row scores ×2, and 2 more static."],
      400,
      ["At rest."],
    ],
  },
  {
    name: "the-shake",
    title: "The shake",
    clip: true,
    crop: "page",
    spec: {
      rows: [
        "........",
        "..3.....",
        ".33..5..",
        "533..55.",
        "5.1166.4",
        "55.1.644",
        ".2211.4.",
        "22.31144",
        "3.33.6.4",
      ],
      queue: ["zigzag-right", ...QUEUE],
      score: 6100,
      cleared: 31,
      level: 4,
      static: 12,
    },
    script: [
      300,
      ["11 holes, and static is full: the rails and the Shake button say so."],
      "shake",
      120,
      ["Shake. Every fuzzball stands on end and the board rattles."],
      200,
      ["They let go, each at a moment of its own, and tumble straight down."],
      200,
      ["Each drops into the first gap under it."],
      250,
      ["No holes are left, and 3 rows are full. Static runs them."],
      400,
      ["The 3 rows score, at half a row's worth. They give no static."],
      500,
      ["A flat pile, an empty meter, and the same clump still in play."],
    ],
  },
  {
    name: "the-pocket",
    title: "The pocket",
    crop: "page",
    spec: {
      rows: ["........", "66......", "66.2233.", "1442233."],
      queue: ["zigzag-left", "stick-3", "square", "tee"],
      pocket: "stick-4",
      score: 3100,
      cleared: 21,
      level: 3,
      static: 5,
    },
    script: [
      300,
      ["A zigzag is no use here. A stick of 4 is in the pocket."],
      "pocket",
      200,
      ["Pocket. The 2 swap, and the stick comes in at the top."],
      "turn",
      "right",
      "right",
      "right",
      300,
      ["The pocket is dimmed until this clump is placed."],
      "drop",
      700,
      ["Placed. The pocket can be used again."],
    ],
  },
  {
    name: "waiting",
    title: "Who is waiting",
    crop: "page",
    spec: {
      rows: ["........", "3.......", "33...22.", "4466.224"],
      queue: ["tee", "square", "stick-3", "elbow"],
      waiting: ["stick-4"],
      score: 300,
      cleared: 2,
      level: 1,
      static: 2,
    },
    script: [
      300,
      [
        "Waiting shows the clumps still to come, in no order. Any of these 4 may be next.",
      ],
      "drop",
      700,
      ["The square came. 3 wait."],
      "left",
      "left",
      "left",
      "drop",
      700,
      ["2 wait. One of them is next, and nothing says which."],
      "right",
      "right",
      "right",
      "drop",
      700,
      [
        "Those left were all one shape, so a new set of every shape joined them.",
      ],
    ],
  },
  {
    name: "looking",
    title: "What the pile looks at",
    query: "relaxed",
    spec: {
      rows: [
        "........",
        "....6...",
        "33.4664.",
        "3344.644",
        "43.222.4",
        "4.3324.4",
        "442233.6",
        "4.33.226",
      ],
      queue: ["stick-3", ...QUEUE],
      active: { turn: 1, x: 1 },
    },
    script: [
      200,
      ["Rows that are 1 short look at their gap."],
      19000,
      ["Left alone under 2 others for 18 s, a fuzzball dozes. Nothing more."],
      "drop",
      300,
      ["A clump landing wakes its neighbors."],
    ],
  },
  {
    name: "near-the-rim",
    title: "Near the rim",
    spec: {
      rows: [
        "..1.....",
        "..11.5..",
        ".4415533",
        ".4422633",
        "3442266.",
        "3355.661",
        "336551.1",
        "2.655144",
        "22611.44",
        "2661.334",
        "1166.334",
        "1.355224",
        "13352.24",
      ],
      queue: ["stick-4", "tee", "square", "elbow"],
      active: { turn: 1, x: -2 },
      score: 9800,
      cleared: 52,
      level: 6,
      static: 9,
    },
    script: [
      300,
      ["The pile is within 3 rows of the rim. Its top 2 rows look worried."],
      "drop",
      200,
      ["A stick of 4 clears 2 rows."],
      700,
      ["Out of danger. A sigh of relief, once, as the worry sounded once."],
    ],
  },
  {
    name: "game-over",
    title: "The end of a game",
    crop: "page",
    spec: {
      rows: [
        "...33...",
        "...33...",
        "..114...",
        ".5114.2.",
        ".5544.22",
        "3344226.",
        "3355.661",
        "336551.1",
        "2.655144",
        "22611.44",
        "2661.334",
        "1166.334",
        "1.355224",
        "13352.24",
      ],
      queue: ["square", "tee", "stick-3", "elbow"],
      score: 12400,
      cleared: 86,
      level: 9,
      static: 2,
    },
    script: [
      200,
      ["The pile is at the rim, and this square has nowhere good to go."],
      "drop",
      80,
      ["It lands above the rim. The next clump has no room to come in."],
      330,
      ["The game is over. The pile nods off, from where the clumps came in."],
      600,
      ["Nothing fills the board, and nobody looks sad about it."],
      500,
      ["Then the card: the score, the rows, the level and the best."],
    ],
  },
  {
    name: "new-shapes",
    title: "New shapes join in",
    crop: "page",
    spec: {
      rows: ["........", "4.......", "44.66333", "44266.33"],
      queue: ["elbow", "square", "stick-3", "tee"],
      active: { turn: 1, x: 2 },
      score: 1100,
      cleared: 9,
      level: 1,
      static: 6,
    },
    script: [
      300,
      ["9 rows cleared at level 1, where 5 shapes are dealt."],
      "drop",
      700,
      ["The 10th row. Level 2, and the 2 hooks join the crowd."],
    ],
  },
];

/**
 * @typedef {object} Screen A whole page, as one picture.
 * @property {string} name
 * @property {number} width
 * @property {number} height
 * @property {string} [query]
 * @property {Spec} spec
 * @property {Step[]} script
 */

/** A game well under way, for the screens. */
const MIDGAME = {
  rows: [
    "........",
    "..3.....",
    ".33.4...",
    "5555444.",
    "211.6655",
    "2211665.",
    "3.115544",
    "333.4464",
  ],
  queue: ["stick-4", "tee", "elbow", "zigzag-left"],
  waiting: ["hook-right", "square", "stick-3"],
  pocket: "square",
  score: 4200,
  cleared: 23,
  level: 3,
  static: 7,
};

const MIDGAME_SCRIPT = ["right", "right", "down", "down", "down", 400];

/** @type {Screen[]} */
export const SCREENS = [
  {
    name: "phone",
    width: 390,
    height: 780,
    spec: MIDGAME,
    script: MIDGAME_SCRIPT,
  },
  {
    name: "phone-light",
    width: 390,
    height: 780,
    query: "palette=felt",
    spec: MIDGAME,
    script: MIDGAME_SCRIPT,
  },
  {
    name: "small-phone",
    width: 320,
    height: 568,
    spec: MIDGAME,
    script: MIDGAME_SCRIPT,
  },
  {
    name: "wide",
    width: 1280,
    height: 800,
    spec: MIDGAME,
    script: MIDGAME_SCRIPT,
  },
  {
    name: "wide-light",
    width: 1280,
    height: 800,
    query: "palette=felt",
    spec: MIDGAME,
    script: MIDGAME_SCRIPT,
  },
  {
    name: "start",
    width: 390,
    height: 780,
    spec: { rows: ["........"], queue: ["tee", "stick-3", "square", "elbow"] },
    script: ["js:sketch.play.phase = 'ready'; sketch.card('start')", 16],
  },
  {
    name: "how-to-play",
    width: 390,
    height: 780,
    spec: MIDGAME,
    script: [...MIDGAME_SCRIPT, "pause", "js:sketch.card('help')", 16],
  },
  {
    name: "paused",
    width: 390,
    height: 780,
    spec: MIDGAME,
    script: [...MIDGAME_SCRIPT, "pause", "js:sketch.card('paused')", 16],
  },
  {
    name: "shake-ready",
    width: 390,
    height: 780,
    spec: { ...MIDGAME, static: 12 },
    script: MIDGAME_SCRIPT,
  },
  {
    name: "touch-buttons",
    width: 390,
    height: 780,
    query: "touch=buttons",
    spec: MIDGAME,
    script: MIDGAME_SCRIPT,
  },
  {
    name: "tap-a-column",
    width: 390,
    height: 780,
    query: "touch=tap",
    spec: MIDGAME,
    script: MIDGAME_SCRIPT,
  },
  {
    name: "menu",
    width: 390,
    height: 780,
    spec: MIDGAME,
    script: [
      ...MIDGAME_SCRIPT,
      "js:document.getElementById('menu').click()",
      16,
    ],
  },
];
