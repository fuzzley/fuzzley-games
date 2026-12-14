import { indexOf } from "@fz/core/grid";
import { viewport } from "@fz/phaser/testing/pure";
import type { Clump } from "../../rules/clumps/clump";
import { newGame } from "../../rules/game/game";
import { type ShownGame, shownGame } from "../../rules/game/shown";
import { COLUMNS } from "../../rules/tray/tray";
import { gameOn } from "../../testing/game_on";
import { eyesOffsetOf } from "../art/eyes";
import { eyesFrame, kindFrame } from "../art/frame_names";
import { AT_PEACE, type Mood, type Moods } from "../life/moods";
import {
  AT_REST,
  type TimelineSample,
  type TrackSample,
} from "../timeline/sample";
import type { TimelineEffect } from "../timeline/timeline";
import {
  type Frame,
  type FuzzballDraw,
  clumpFuzzballId,
  frameOf,
} from "./frame";
import { type BoardLayout, layoutOf } from "./layout";

/** The board the frames are worked out on. */
const LAYOUT: BoardLayout = layoutOf(viewport(400, 300, 1));

/** A look a moment gives a fuzzball: between squares, squashed, turned and fading, its fur on end. */
const TRACK: TrackSample = {
  look: {
    x: 3.25,
    y: 9.5,
    scaleX: 1.2,
    scaleY: 0.8,
    turn: 0.3,
    alpha: 0.5,
    lift: 1,
  },
  face: "eep",
};

/** Returns the frame of a game with no moment under way, every fuzzball at peace but as the moods given say. */
function frameAtRest(game: ShownGame, moods: Moods = new Map()): Frame {
  return frameOf({ game, layout: LAYOUT, sample: AT_REST, moods });
}

/** Returns a sample of a moment that moves one fuzzball, by its id, as it stands, and nothing else. */
function moving(id: number, track: TrackSample): TimelineSample {
  return { ...AT_REST, tracks: new Map([[id, track]]) };
}

/** Returns the fuzzball a frame draws under an id. */
function drawn(frame: Frame, id: number): FuzzballDraw | undefined {
  return frame.fuzzballs.find((fuzzball) => fuzzball.id === id);
}

describe("frameOf()", () => {
  describe("a fuzzball at rest", () => {
    it("is drawn under its id, in its kind, at its square's middle", () => {
      const game = newGame(1);
      // The square 2 from the left wall, on the floor.
      game.tray[indexOf({ x: 2, y: 15 }, COLUMNS)] = { kind: "green", id: 7 };

      const frame = frameAtRest(
        shownGame({ ...game, clump: null }),
        new Map([[7, AT_PEACE]]),
      );

      const { tray, square } = LAYOUT;
      expect(frame.fuzzballs).toMatchObject([
        {
          id: 7,
          body: kindFrame("green", "rest"),
          x: tray.x + 2.5 * square,
          y: tray.y + tray.height - square / 2,
          scaleX: 1,
          scaleY: 1,
          turn: 0,
          alpha: 1,
        },
      ]);
    });

    it("looks as its mood has it: its face, its eyes where it gazes, its coat on end once its fur is lifted half or more", () => {
      const game = gameOn(["2......."], null);
      const mood: Mood = { face: "happy", gaze: { x: 1, y: -0.5 }, lift: 0.5 };

      const frame = frameAtRest(shownGame(game), new Map([[1, mood]]));

      const eyes = eyesOffsetOf("red", mood.gaze, "happy");
      expect(drawn(frame, 1)).toMatchObject({
        body: kindFrame("red", "on-end"),
        eyes: eyesFrame("happy"),
        look: { x: eyes.x * LAYOUT.square, y: eyes.y * LAYOUT.square },
      });
    });

    it("keeps its coat at rest while its fur is lifted less than half", () => {
      const game = gameOn(["2......."], null);

      const frame = frameAtRest(
        shownGame(game),
        new Map([[1, { ...AT_PEACE, lift: 0.4 }]]),
      );

      expect(drawn(frame, 1)?.body).toBe(kindFrame("red", "rest"));
    });

    it("is at peace where it has no mood", () => {
      const frame = frameAtRest(shownGame(gameOn(["4......."], null)));

      expect(drawn(frame, 1)).toMatchObject({
        body: kindFrame("green", "rest"),
        eyes: eyesFrame("rest"),
      });
    });
  });

  describe("a fuzzball a moment moves", () => {
    it("is drawn where the moment has it, squashed, turned and faded as it has it, in its face there", () => {
      const game = shownGame(gameOn(["3......."], null));

      const frame = frameOf({
        game,
        layout: LAYOUT,
        sample: moving(1, TRACK),
        moods: new Map(),
      });

      const { squares, square } = LAYOUT;
      expect(drawn(frame, 1)).toMatchObject({
        body: kindFrame("amber", "on-end"),
        eyes: eyesFrame("eep"),
        x: squares.x + 3.25 * square,
        y: squares.y + 9.5 * square,
        scaleX: 1.2,
        scaleY: 0.8,
        turn: 0.3,
        alpha: 0.5,
      });
    });

    it("looks out in its face as the moment has it, whatever its mood", () => {
      const game = shownGame(gameOn(["3......."], null));
      const moods = new Map<number, Mood>([
        [1, { face: "happy", gaze: { x: 1, y: 0 }, lift: 0 }],
      ]);

      const frame = frameOf({
        game,
        layout: LAYOUT,
        sample: moving(1, TRACK),
        moods,
      });

      const eyes = eyesOffsetOf("amber", { x: 0, y: 0 }, "eep");
      expect(drawn(frame, 1)?.look).toEqual({
        x: eyes.x * LAYOUT.square,
        y: eyes.y * LAYOUT.square,
      });
    });

    it("draws over every fuzzball at rest", () => {
      const game = shownGame(gameOn(["33......", "33......"], null));

      const frame = frameOf({
        game,
        layout: LAYOUT,
        sample: moving(1, TRACK),
        moods: new Map(),
      });

      const resting = frame.fuzzballs.filter(({ id }) => id !== 1);
      expect(drawn(frame, 1)?.depth).toBeGreaterThan(
        Math.max(...resting.map(({ depth }) => depth)),
      );
    });

    it("draws as it would at rest once the moment has brought it to rest in its square", () => {
      const game = shownGame(gameOn(["3......."], null));
      const atRest = frameAtRest(game);
      const placed: TrackSample = {
        look: {
          x: 0.5,
          y: 15.5,
          scaleX: 1,
          scaleY: 1,
          turn: 0,
          alpha: 1,
          lift: 0,
        },
        face: "rest",
      };

      const frame = frameOf({
        game,
        layout: LAYOUT,
        sample: moving(1, placed),
        moods: new Map(),
      });

      // Only where it draws among the others may differ.
      expect({ ...drawn(frame, 1), depth: 0 }).toEqual({
        ...drawn(atRest, 1),
        depth: 0,
      });
    });
  });

  describe("the clump in play", () => {
    const CLUMP: Clump = { shape: "tee", turn: 0, at: { x: 3, y: 0 } };

    it("is drawn under its own ids, each fuzzball in its square, in its shape's kind", () => {
      const game = shownGame(gameOn(["4......."], CLUMP));

      const frame = frameAtRest(game);

      const { squares, square } = LAYOUT;
      const at = (x: number, y: number): object => ({
        x: squares.x + (x + 0.5) * square,
        y: squares.y + (y + 0.5) * square,
      });
      expect(frame.fuzzballs.filter(({ id }) => id < 0)).toMatchObject([
        {
          id: clumpFuzzballId(0),
          body: kindFrame("amber", "rest"),
          ...at(4, 0),
        },
        {
          id: clumpFuzzballId(1),
          body: kindFrame("amber", "rest"),
          ...at(3, 1),
        },
        {
          id: clumpFuzzballId(2),
          body: kindFrame("amber", "rest"),
          ...at(4, 1),
        },
        {
          id: clumpFuzzballId(3),
          body: kindFrame("amber", "rest"),
          ...at(5, 1),
        },
      ]);
    });

    it("looks as the moods have it by its own ids", () => {
      const game = shownGame(gameOn([], CLUMP));
      const mood: Mood = { face: "set", gaze: { x: 0, y: 1 }, lift: 0 };

      const frame = frameAtRest(game, new Map([[clumpFuzzballId(2), mood]]));

      expect(drawn(frame, clumpFuzzballId(2))?.eyes).toBe(eyesFrame("set"));
    });

    it("draws over the tray's fuzzballs", () => {
      const game = shownGame(gameOn(["44444444"], CLUMP));

      const frame = frameAtRest(game);

      const clump = frame.fuzzballs.filter(({ id }) => id < 0);
      const tray = frame.fuzzballs.filter(({ id }) => id > 0);
      expect(Math.min(...clump.map(({ depth }) => depth))).toBeGreaterThan(
        Math.max(...tray.map(({ depth }) => depth)),
      );
    });

    it("is not drawn where none is in play", () => {
      const frame = frameAtRest(shownGame(gameOn(["4......."], null)));

      expect(frame.fuzzballs.map(({ id }) => id)).toEqual([1]);
    });
  });

  it("shifts the board as far as the moment shakes it", () => {
    const sample = { ...AT_REST, shake: { x: 3, y: -2 } };

    const frame = frameOf({
      game: shownGame(newGame(1)),
      layout: LAYOUT,
      sample,
      moods: new Map(),
    });

    expect(frame.shift).toEqual({ x: 3, y: -2 });
  });

  describe("the lanes", () => {
    /** The clump in play the lanes are lit under: a tee in the sky, over columns 3 to 5. */
    const TEE: Clump = { shape: "tee", turn: 0, at: { x: 3, y: 0 } };

    /** Returns the columns whose lanes a frame lights, from the left wall, once it says of every column. */
    function litColumns(frame: Frame): readonly number[] {
      expect(frame.lanesLit).toHaveLength(COLUMNS);
      return frame.lanesLit.flatMap((lit, column) => (lit ? [column] : []));
    }

    it("are lit in the columns the clump in play covers", () => {
      const frame = frameAtRest(shownGame(gameOn(["4......."], TEE)));

      expect(litColumns(frame)).toEqual([3, 4, 5]);
    });

    it("are lit in one column under a clump standing on end", () => {
      // A stick of 4 turned once stands in its box's third column.
      const upright: Clump = { shape: "stick-4", turn: 1, at: { x: 1, y: 4 } };

      const frame = frameAtRest(shownGame(gameOn([], upright)));

      expect(litColumns(frame)).toEqual([3]);
    });

    it("go dark while a moment moves a fuzzball", () => {
      const game = shownGame(gameOn(["4......."], TEE));
      const sample = moving(1, TRACK);

      const frame = frameOf({ game, layout: LAYOUT, sample, moods: new Map() });

      expect(litColumns(frame)).toEqual([]);
    });

    it("stay lit while the points fade with nothing moving", () => {
      const game = shownGame(gameOn(["4......."], TEE));
      const score: TimelineEffect = {
        what: "score",
        atMs: 0,
        ms: 900,
        at: { x: 4, y: 15.5 },
        points: 100,
      };
      const sample = { ...AT_REST, effects: [{ effect: score, sinceMs: 600 }] };

      const frame = frameOf({ game, layout: LAYOUT, sample, moods: new Map() });

      expect(litColumns(frame)).toEqual([3, 4, 5]);
    });

    it("are dark with no clump in play", () => {
      const frame = frameAtRest(shownGame(gameOn(["4......."], null)));

      expect(litColumns(frame)).toEqual([]);
    });

    it("are dark once the game is over", () => {
      const game = gameOn(["4......."], { ...TEE, at: { x: 3, y: -1 } });
      game.over = true;

      const frame = frameAtRest(shownGame(game));

      expect(litColumns(frame)).toEqual([]);
    });
  });
});

describe("clumpFuzzballId()", () => {
  it("gives the clump's fuzzballs ids of their own, none a fuzzball at rest takes", () => {
    const ids = [0, 1, 2, 3].map(clumpFuzzballId);

    expect({
      distinct: new Set(ids).size,
      atRest: ids.filter((id) => id >= 1),
    }).toEqual({
      distinct: 4,
      atRest: [],
    });
  });
});
