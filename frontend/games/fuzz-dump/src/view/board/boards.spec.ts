// The frame of each of the design's 13 boards, held to what its picture in
// docs/fuzz-dump/mocks/storyboards/ shows as its page sets it up: every
// fuzzball in its square, the clump in play in the sky, the lanes lit under
// it, and the rails as full as the static.

import { viewport } from "@fz/phaser/testing/pure";
import { KIND_IDS } from "../../rules/clumps/shapes";
import { shownGame } from "../../rules/game/shown";
import { COLUMNS, ROWS } from "../../rules/tray/tray";
import { pictureOf, trayFrom } from "../../testing/board_picture";
import {
  SCENES,
  SCENE_NAMES,
  type SceneName,
  gameOfScene,
} from "../../testing/scenes";
import { type FrameName, LIFTS, kindFrame } from "../art/frame_names";
import { AT_REST } from "../timeline/sample";
import { type Frame, frameOf } from "./frame";
import { layoutOf } from "./layout";

/** The board the frames are worked out on: a phone held upright. */
const LAYOUT = layoutOf(viewport(390, 844, 3));

/** Describes what a board's picture shows besides the page's pile. */
interface Pictured {
  /** The clump in play, from the sky's top row, a digit for its kind and `.` elsewhere. */
  readonly clump: readonly string[];
  /** The columns whose lanes are lit, from the left wall. */
  readonly lanes: readonly number[];
  /** How full the rails stand, the page's static of the meter's 12, as measured off near-the-rim's (0.746) and four-rows' (0.248). */
  readonly rails: number;
  readonly sparks: boolean;
}

/** What each board's picture shows besides the page's pile. */
const PICTURED = {
  "a-clump": {
    clump: ["....5...", "..555..."],
    lanes: [2, 3, 4],
    rails: 0,
    sparks: false,
  },
  "where-it-lands": {
    clump: ["........", "..444..."],
    lanes: [2, 3, 4],
    rails: 0,
    sparks: false,
  },
  "a-row": {
    clump: ["..22....", "..2....."],
    lanes: [2, 3],
    rails: 0,
    sparks: false,
  },
  "four-rows": {
    clump: [".......4", ".......4", ".......4", ".......4"],
    lanes: [7],
    rails: 3 / 12,
    sparks: false,
  },
  "cut-loose": {
    clump: ["4.......", "4.......", "4......."],
    lanes: [0],
    rails: 0,
    sparks: false,
  },
  "a-chain": {
    clump: ["4.......", "4.......", "4......."],
    lanes: [0],
    rails: 4 / 12,
    sparks: false,
  },
  "the-shake": {
    clump: ["...11...", "..11...."],
    lanes: [2, 3, 4],
    rails: 1,
    sparks: true,
  },
  "the-pocket": {
    clump: ["..11....", "...11..."],
    lanes: [2, 3, 4],
    rails: 5 / 12,
    sparks: false,
  },
  waiting: {
    clump: ["...3....", "..333..."],
    lanes: [2, 3, 4],
    rails: 2 / 12,
    sparks: false,
  },
  looking: {
    clump: ["..4.....", "..4.....", "..4....."],
    lanes: [2],
    rails: 0,
    sparks: false,
  },
  "near-the-rim": {
    clump: ["4.......", "4.......", "4.......", "4......."],
    lanes: [0],
    rails: 9 / 12,
    sparks: false,
  },
  "game-over": {
    clump: ["...66...", "...66..."],
    lanes: [3, 4],
    rails: 2 / 12,
    sparks: false,
  },
  "new-shapes": {
    clump: ["..22....", "..2....."],
    lanes: [2, 3],
    rails: 6 / 12,
    sparks: false,
  },
} as const satisfies Readonly<Record<SceneName, Pictured>>;

/** Each kind's digit, as the design's boards write it, by the frames of its body. */
const DIGITS: ReadonlyMap<FrameName, string> = new Map(
  KIND_IDS.flatMap((kind, index) =>
    LIFTS.map((lift) => [kindFrame(kind, lift), String(index + 1)] as const),
  ),
);

/** Returns the frame of one of the design's boards as its page sets it up, at rest. */
function frameOfBoard(name: SceneName): Frame {
  const game = shownGame(gameOfScene(name));
  return frameOf({ game, layout: LAYOUT, sample: AT_REST, moods: new Map() });
}

/** Returns the board a frame draws as rows of digits, top first, a fuzzball's kind in its square and `.` where none is drawn, throwing at one drawn off the squares or over another. */
function pictureDrawn(frame: Frame): readonly string[] {
  const { squares, square } = LAYOUT;
  const rows = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLUMNS }, () => "."),
  );
  for (const { body, x, y } of frame.fuzzballs) {
    const column = (x - squares.x) / square - 0.5;
    const row = rows[(y - squares.y) / square - 0.5];
    const at = `${String(x)}, ${String(y)}`;
    if (row?.[column] === undefined) {
      throw new Error(`A fuzzball is drawn off the squares, at ${at}.`);
    }
    if (row[column] !== ".") {
      throw new Error(`Two fuzzballs are drawn in one square, at ${at}.`);
    }
    row[column] = DIGITS.get(body) ?? "?";
  }
  return rows.map((row) => row.join(""));
}

/** Returns a board's page's pile with its picture's clump laid over it, as rows of digits, top first. */
function picturedBoard(name: SceneName): readonly string[] {
  const { clump } = PICTURED[name];
  return pictureOf(trayFrom(SCENES[name].rows)).map((row, y) =>
    row.replace(/./g, (square: string, x: number) => {
      const over = clump[y]?.[x] ?? ".";
      return over === "." ? square : over;
    }),
  );
}

describe("frameOf(), on the design's boards", () => {
  it.each(SCENE_NAMES)("draws %s's fuzzballs in their squares", (name) => {
    const frame = frameOfBoard(name);

    expect(pictureDrawn(frame)).toEqual(picturedBoard(name));
  });

  it.each(SCENE_NAMES)(
    "lights %s's lanes and fills its rails as its picture shows",
    (name) => {
      const frame = frameOfBoard(name);

      const { lanes, rails, sparks } = PICTURED[name];
      expect({
        lanes: frame.lanesLit.flatMap((lit, column) => (lit ? [column] : [])),
        rails: frame.railFill,
        sparks: frame.railsSpark,
      }).toEqual({ lanes, rails, sparks });
    },
  );
});
