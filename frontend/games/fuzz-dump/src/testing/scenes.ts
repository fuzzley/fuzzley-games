// The 13 boards the design's mocks show (docs/fuzz-dump/mocks/scenes.mjs),
// each as the sketch's page set it up, and what the design says happens on
// it, written by hand from its captions. The rules' specs hold the rules to
// what the rules decide, the beats' spec reads the ready times, and the
// view's the rows 1 short.

import type { Turn } from "../rules/clumps/clump";
import type { ShapeId } from "../rules/clumps/shapes";
import { entryOf } from "../rules/game/arrival";
import type { Game } from "../rules/game/game";
import { gameOn } from "./game_on";

/** Describes one of the design's boards, as its page set it up, and what the design says happens on it. */
export interface Scene {
  /** The tray's lowest rows, as `trayFrom()` reads them. */
  readonly rows: readonly string[];
  /** The clump in play, at the row it comes in on: its shape, its turn and its box's column. */
  readonly clump: {
    readonly shape: ShapeId;
    readonly turn: Turn;
    readonly x: number;
  };
  /** The shape to come next, the first of the page's queue after the clump. */
  readonly next: ShapeId;
  /** The rest of the page's queue, then the shapes its crowd held. */
  readonly crowd: readonly ShapeId[];
  readonly pocket: ShapeId | null;
  readonly score: number;
  /** How many rows had cleared. */
  readonly cleared: number;
  readonly level: number;
  readonly static: number;
  /** What the design's captions say happens, as figures. */
  readonly says: object;
}

/** The names of the design's 13 boards, as its pictures are named, in its order. */
export const SCENE_NAMES = [
  "a-clump",
  "where-it-lands",
  "a-row",
  "four-rows",
  "cut-loose",
  "a-chain",
  "the-shake",
  "the-pocket",
  "waiting",
  "looking",
  "near-the-rim",
  "game-over",
  "new-shapes",
] as const satisfies readonly string[];

/** The name of one of the design's boards. */
export type SceneName = (typeof SCENE_NAMES)[number];

/** Each of the design's 13 boards, by the name of its picture. */
export const SCENES = {
  "a-clump": {
    rows: ["........", "4.......", "44...2..", "5443322.", "5566352."],
    clump: { shape: "hook-right", turn: 0, x: 2 },
    next: "stick-3",
    crowd: ["hook-left", "square", "elbow", "stick-4", "tee"],
    pocket: null,
    score: 0,
    cleared: 10,
    level: 2,
    static: 0,
    says: {
      /** Right 3 times, back, right, then a turn: "No room to turn back there, so it squeezes a square to the left." */
      nudge: { x: -1, y: 0 },
    },
  },
  "where-it-lands": {
    rows: ["........", "33....4.", "33.2264.", "4432266."],
    clump: { shape: "stick-3", turn: 0, x: 2 },
    next: "tee",
    crowd: ["square", "elbow", "stick-4"],
    pocket: null,
    score: 0,
    cleared: 0,
    level: 1,
    static: 0,
    says: {
      /**
       * Where it would land from each place the page looks from: "It would
       * rest on 2 and leave a gap"; a column right, "All 3 look up ... no
       * gap"; 2 more right, "It would perch on 1"; 3 left, turned and 1
       * left, "Upright over the well. The one at the bottom smiles."
       */
      landings: [
        { restsOn: 2, snug: false },
        { restsOn: 3, snug: true },
        { restsOn: 1, snug: false },
        { restsOn: 1, snug: true },
      ],
    },
  },
  "a-row": {
    rows: ["........", "3.......", "33.44222", "3344.662"],
    clump: { shape: "elbow", turn: 1, x: 2 },
    next: "tee",
    crowd: ["stick-4", "square", "elbow", "stick-3"],
    pocket: null,
    score: 0,
    cleared: 0,
    level: 1,
    static: 0,
    says: {
      /** Dropped into the gap of the row above the floor's: "The row is full" and clears. */
      waves: [[14]],
      /** "790 ms with 1" row, to the next clump's fall. */
      readyAfterMs: 790,
    },
  },
  "four-rows": {
    rows: [
      "........",
      ".2......",
      "22.5....",
      "4422355.",
      "4622355.",
      "4663325.",
      "4663322.",
    ],
    clump: { shape: "stick-4", turn: 1, x: 5 },
    next: "tee",
    crowd: ["stick-4", "square", "elbow", "stick-3", "hook-right", "hook-left"],
    pocket: null,
    score: 2300,
    cleared: 16,
    level: 2,
    static: 3,
    says: {
      /** "Static runs all 4 rows at once." */
      waves: [[12, 13, 14, 15]],
      /** "8 static for 4 rows." */
      static: 11,
      /** "The rest lands 4 rows down." */
      restFallsBy: 4,
      /** "880 with 4." */
      readyAfterMs: 880,
    },
  },
  "cut-loose": {
    rows: [
      "........",
      "...66...",
      "...66...",
      ".4444333",
      "44...333",
      "4222443.",
    ],
    clump: { shape: "stick-3", turn: 1, x: -1 },
    next: "tee",
    crowd: ["stick-4", "square", "elbow"],
    pocket: null,
    score: 0,
    cleared: 0,
    level: 1,
    static: 0,
    says: {
      /** "The row clears under it." */
      waves: [[13]],
      /** The square: "It lands 2 rows down, in the gap, not 1 row down over it." */
      squareFallsBy: 2,
    },
  },
  "a-chain": {
    rows: [
      "........",
      "...66...",
      "...66...",
      ".4444333",
      "444..333",
      "4222443.",
    ],
    clump: { shape: "stick-3", turn: 1, x: -1 },
    next: "tee",
    crowd: ["stick-4", "square", "elbow"],
    pocket: null,
    score: 800,
    cleared: 6,
    level: 1,
    static: 4,
    says: {
      /** "The first row clears", then the square "lands in the gap and fills that row." */
      waves: [[13], [14]],
      /** "A chain ... the row scores ×2, and 2 more static": 100 points twice over, and the row's 1 static and the chain's 2. */
      second: { score: 200, static: 3 },
      /** "1,470 for a chain of 2." */
      readyAfterMs: 1470,
    },
  },
  "the-shake": {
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
    clump: { shape: "zigzag-right", turn: 0, x: 2 },
    next: "tee",
    crowd: [
      "stick-4",
      "square",
      "elbow",
      "stick-3",
      "hook-right",
      "hook-left",
      "zigzag-left",
    ],
    pocket: null,
    score: 6100,
    cleared: 31,
    level: 4,
    static: 12,
    says: {
      /** "11 holes, and static is full." */
      holesBefore: 11,
      /** "No holes are left, and 3 rows are full." */
      rows: 3,
      holesAfter: 0,
      /** "1,560 for a shake that clears 3." */
      readyAfterMs: 1560,
    },
  },
  "the-pocket": {
    rows: ["........", "66......", "66.2233.", "1442233."],
    clump: { shape: "zigzag-left", turn: 0, x: 2 },
    next: "stick-3",
    crowd: [
      "square",
      "tee",
      "elbow",
      "stick-4",
      "hook-right",
      "hook-left",
      "zigzag-right",
    ],
    pocket: "stick-4",
    score: 3100,
    cleared: 21,
    level: 3,
    static: 5,
    says: {
      /** "Pocket. The 2 swap, and the stick comes in at the top." */
      swapped: { clump: "stick-4", pocket: "zigzag-left" },
      /** "The pocket is dimmed until this clump is placed." */
      usedUntilPlaced: true,
      /** "Placed. The pocket can be used again." */
      usableOncePlaced: true,
    },
  },
  waiting: {
    rows: ["........", "3.......", "33...22.", "4466.224"],
    clump: { shape: "tee", turn: 0, x: 2 },
    next: "square",
    crowd: ["stick-3", "elbow", "stick-4"],
    pocket: null,
    score: 300,
    cleared: 2,
    level: 1,
    static: 2,
    says: {
      /**
       * How many wait before each of 3 drops and after the last: "Any of
       * these 4 may be next", "3 wait", "2 wait", then "Those left were
       * all one shape, so a new set of every shape joined them."
       */
      waiting: [4, 3, 2, 6],
    },
  },
  looking: {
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
    clump: { shape: "stick-3", turn: 1, x: 1 },
    next: "tee",
    crowd: ["stick-4", "square", "elbow"],
    pocket: null,
    score: 0,
    cleared: 0,
    level: 1,
    static: 0,
    says: {
      /** "Rows that are 1 short look at their gap." */
      gaps: [
        { x: 4, y: 11 },
        { x: 6, y: 14 },
      ],
    },
  },
  "near-the-rim": {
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
    clump: { shape: "stick-4", turn: 1, x: -2 },
    next: "tee",
    crowd: [
      "square",
      "elbow",
      "stick-3",
      "hook-right",
      "hook-left",
      "zigzag-right",
      "zigzag-left",
    ],
    pocket: null,
    score: 9800,
    cleared: 52,
    level: 6,
    static: 9,
    says: {
      /** "The pile is within 3 rows of the rim." */
      nearRim: true,
      /** "A stick of 4 clears 2 rows." */
      rows: 2,
      /** "Out of danger." */
      nearRimAfter: false,
    },
  },
  "game-over": {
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
    clump: { shape: "square", turn: 0, x: 3 },
    next: "tee",
    crowd: [
      "stick-3",
      "elbow",
      "stick-4",
      "hook-right",
      "hook-left",
      "zigzag-right",
      "zigzag-left",
    ],
    pocket: null,
    score: 12400,
    cleared: 86,
    level: 9,
    static: 2,
    says: {
      /** "It lands above the rim. The next clump has no room to come in." */
      placed: 4,
      over: true,
      /** "Nothing fills the board": the square's 4 fuzzballs alone join the tray. */
      joinTray: 4,
    },
  },
  "new-shapes": {
    rows: ["........", "4.......", "44.66333", "44266.33"],
    clump: { shape: "elbow", turn: 1, x: 2 },
    next: "square",
    crowd: ["stick-3", "tee", "stick-4"],
    pocket: null,
    score: 1100,
    cleared: 9,
    level: 1,
    static: 6,
    says: {
      /** "The 10th row. Level 2, and the 2 hooks join the crowd": one of each waits. */
      levelAfter: 2,
      joined: { "hook-right": 1, "hook-left": 1 },
    },
  },
} as const satisfies Readonly<Record<SceneName, Scene>>;

/**
 * Returns a game set up on one of the design's boards, as its page set it
 * up, the clump in play at the row it comes in on and the ids its
 * fuzzballs took counted.
 */
export function gameOfScene(name: SceneName): Game {
  const scene: Scene = SCENES[name];
  const { shape, turn, x } = scene.clump;
  const clump = { shape, turn, at: { x, y: entryOf(shape).at.y } };
  const game = gameOn(scene.rows, clump);
  game.next = scene.next;
  game.crowd = [...scene.crowd];
  game.pocket = scene.pocket;
  game.score = scene.score;
  game.rows = scene.cleared;
  game.level = scene.level;
  game.static = scene.static;
  return game;
}
