import { indexOf } from "@fz/core/grid";
import type { PixelRect } from "@fz/phaser/layout";
import type { Point } from "@fz/phaser/shapes";
import { viewport } from "@fz/phaser/testing/pure";
import type { Clump } from "../../rules/clumps/clump";
import { newGame } from "../../rules/game/game";
import { SHAKE_COST } from "../../rules/game/scoring";
import { type ShownGame, shownGame } from "../../rules/game/shown";
import { COLUMNS } from "../../rules/tray/tray";
import { gameOn } from "../../testing/game_on";
import { eyesOffsetOf } from "../art/eyes";
import { BOLT_FROM, boltShapeOf } from "../art/static";
import { eyesFrame, kindFrame } from "../art/frame_names";
import { AT_PEACE, type Mood, type Moods } from "../life/moods";
import { PINNED_FEEL } from "../timeline/feel";
import { partsOf } from "../timeline/parts";
import {
  AT_REST,
  type EffectPart,
  type TimelineSample,
  type TrackSample,
} from "../timeline/sample";
import type { TimelineEffect } from "../timeline/timeline";
import { clumpFuzzballId } from "./clump_ids";
import { type Frame, FrameBook, type FuzzballDraw, frameOf } from "./frame";
import { type BoardLayout, layoutOf } from "./layout";

/** The board the frames are worked out on. */
const LAYOUT: BoardLayout = layoutOf(viewport(400, 300, 1));

/** A look a moment gives a fuzzball: between squares, squashed, turned and fading, its fur on end. */
const TRACK: TrackSample = {
  kind: "amber",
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

/** Returns every number in a value, however deep in its records and lists. */
function numbersIn(value: unknown): number[] {
  if (typeof value === "number") return [value];
  if (typeof value !== "object" || value === null) return [];
  return Object.values(value).flatMap(numbersIn);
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

    it("looks as its mood has it, its face and its eyes where it gazes, in its coat at rest", () => {
      const game = gameOn(["2......."], null);
      const mood: Mood = {
        ...AT_PEACE,
        face: "happy",
        gaze: { x: 1, y: -0.5 },
      };

      const frame = frameAtRest(shownGame(game), new Map([[1, mood]]));

      const eyes = eyesOffsetOf("red", mood.gaze, "happy");
      expect(drawn(frame, 1)).toMatchObject({
        body: kindFrame("red", "rest"),
        eyes: eyesFrame("happy"),
        look: { x: eyes.x * LAYOUT.square, y: eyes.y * LAYOUT.square },
      });
    });

    it("worries as its mood has it, its worried eyes where it gazes", () => {
      const game = gameOn(["2......."], null);
      const mood: Mood = {
        ...AT_PEACE,
        face: "worry",
        gaze: { x: 0, y: -0.6 },
      };

      const frame = frameAtRest(shownGame(game), new Map([[1, mood]]));

      const eyes = eyesOffsetOf("red", mood.gaze, "worry");
      expect(drawn(frame, 1)).toMatchObject({
        eyes: eyesFrame("worry"),
        look: { x: eyes.x * LAYOUT.square, y: eyes.y * LAYOUT.square },
      });
    });

    it("stands taller as its mood stretches it, its foot, 0.4 of a square under its middle, where it rests", () => {
      const game = gameOn(["2......."], null);

      const frame = frameAtRest(
        shownGame(game),
        new Map([[1, { ...AT_PEACE, stretch: 0.12 }]]),
      );

      const { tray, square } = LAYOUT;
      const foot = tray.y + tray.height - square / 2 + 0.4 * square;
      const fuzzball = drawn(frame, 1);
      expect(fuzzball?.scaleX).toBe(1);
      expect(fuzzball?.scaleY).toBeCloseTo(1.12);
      expect(fuzzball?.y).toBeCloseTo(foot - 1.12 * 0.4 * square);
    });

    it("rises off its square as far as its mood has it, in squares", () => {
      const game = gameOn(["2......."], null);

      const frame = frameAtRest(
        shownGame(game),
        new Map([[1, { ...AT_PEACE, rise: 0.25 }]]),
      );

      const { tray, square } = LAYOUT;
      const fuzzball = drawn(frame, 1);
      expect(fuzzball?.scaleY).toBe(1);
      expect(fuzzball?.y).toBeCloseTo(
        tray.y + tray.height - square / 2 - 0.25 * square,
      );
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

    it("wears its coat on end once the moment lifts its fur half or more", () => {
      const game = shownGame(gameOn(["3......."], null));
      const liftedBy = (lift: number): TimelineSample =>
        moving(1, { ...TRACK, look: { ...TRACK.look, lift } });

      const bodies = [0.4, 0.5].map(
        (lift) =>
          drawn(
            frameOf({
              game,
              layout: LAYOUT,
              sample: liftedBy(lift),
              moods: new Map(),
            }),
            1,
          )?.body,
      );

      expect(bodies).toEqual([
        kindFrame("amber", "rest"),
        kindFrame("amber", "on-end"),
      ]);
    });

    it("looks out in its face as the moment has it, whatever its mood", () => {
      const game = shownGame(gameOn(["3......."], null));
      const moods = new Map<number, Mood>([
        [1, { ...AT_PEACE, face: "happy", gaze: { x: 1, y: 0 } }],
      ]);

      const frame = frameOf({
        game,
        layout: LAYOUT,
        sample: moving(1, TRACK),
        moods,
      });

      const eyes = eyesOffsetOf("amber", { x: 0, y: 0 }, "eep");
      expect(drawn(frame, 1)).toMatchObject({
        eyes: eyesFrame("eep"),
        look: { x: eyes.x * LAYOUT.square, y: eyes.y * LAYOUT.square },
      });
    });

    it("stands where the moment has it, however its mood stands it", () => {
      const game = shownGame(gameOn(["3......."], null));
      const moods = new Map<number, Mood>([
        [1, { ...AT_PEACE, stretch: 0.12, rise: 0.25 }],
      ]);

      const frame = frameOf({
        game,
        layout: LAYOUT,
        sample: moving(1, TRACK),
        moods,
      });

      const { squares, square } = LAYOUT;
      expect(drawn(frame, 1)).toMatchObject({
        y: squares.y + 9.5 * square,
        scaleY: 0.8,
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

    it("is drawn in its own kind where the moment has it once it has left the tray, over those at rest", () => {
      const game = shownGame(gameOn(["4......."], null));

      const frame = frameOf({
        game,
        layout: LAYOUT,
        sample: moving(9, TRACK),
        moods: new Map(),
      });

      const { squares, square } = LAYOUT;
      const resting = drawn(frame, 1)?.depth ?? Number.POSITIVE_INFINITY;
      expect({
        ...drawn(frame, 9),
        over: (drawn(frame, 9)?.depth ?? 0) > resting,
      }).toMatchObject({
        body: kindFrame("amber", "on-end"),
        eyes: eyesFrame("eep"),
        x: squares.x + 3.25 * square,
        y: squares.y + 9.5 * square,
        alpha: 0.5,
        over: true,
      });
    });

    it("draws as it would at rest once the moment has brought it to rest in its square", () => {
      const game = shownGame(gameOn(["3......."], null));
      const atRest = frameAtRest(game);
      const placed: TrackSample = {
        kind: "amber",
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
      const mood: Mood = { ...AT_PEACE, face: "set", gaze: { x: 0, y: 1 } };

      const frame = frameAtRest(game, new Map([[clumpFuzzballId(2), mood]]));

      expect(drawn(frame, clumpFuzzballId(2))?.eyes).toBe(eyesFrame("set"));
    });

    it("stands taller about its foot and rises as the moods have it by its own ids", () => {
      const game = shownGame(gameOn([], CLUMP));
      const mood: Mood = { ...AT_PEACE, stretch: 0.12, rise: 0.25 };

      const frame = frameAtRest(game, new Map([[clumpFuzzballId(2), mood]]));

      // Its square is the fifth of the sky's second row: its middle 1.5
      // squares down, its foot 0.4 of a square under that.
      const { squares, square } = LAYOUT;
      const foot = squares.y + 1.9 * square;
      const fuzzball = drawn(frame, clumpFuzzballId(2));
      expect(fuzzball?.scaleY).toBeCloseTo(1.12);
      expect(fuzzball?.y).toBeCloseTo(
        foot - 1.12 * 0.4 * square - 0.25 * square,
      );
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
      const score: EffectPart = {
        what: "score",
        at: { x: 4, y: 15 },
        points: 100,
        alpha: 0.5,
      };
      const sample = { ...AT_REST, parts: [score] };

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

describe("frameOf(), of the rails", () => {
  /** Returns the frame of a game with no clump in play and so much static in the meter. */
  function withStatic(amount: number): Frame {
    const game = gameOn(["4......."], null);
    game.static = amount;
    return frameAtRest(shownGame(game));
  }

  /** Returns a rail's room filled from the floor up so many device pixels high. */
  function filledTo(rail: PixelRect, height: number): PixelRect {
    return { ...rail, y: rail.y + rail.height - height, height };
  }

  it("fill from the floor up as far as the meter is full", () => {
    const frame = withStatic(9);

    const { left, right } = LAYOUT.rails;
    const height = Math.round(0.75 * left.height);
    expect({ fill: frame.railFill, static: frame.railStatic }).toEqual({
      fill: 0.75,
      static: {
        left: filledTo(left, height),
        right: filledTo(right, height),
      },
    });
  });

  it("stand empty, with no spark, while the meter is empty", () => {
    const frame = withStatic(0);

    const { left, right } = LAYOUT.rails;
    expect(frame).toMatchObject({
      railFill: 0,
      railStatic: { left: filledTo(left, 0), right: filledTo(right, 0) },
      railsSpark: false,
      effects: [],
    });
  });

  it("dim their static while the meter fills, as the design's page draws it, and show it whole once full", () => {
    const strengths = [SHAKE_COST - 1, SHAKE_COST].map(
      (amount) => withStatic(amount).railStaticAlpha,
    );

    expect(strengths).toEqual([0.8, 1]);
  });

  it("fill whole once the meter is full", () => {
    const frame = withStatic(SHAKE_COST);

    expect({ fill: frame.railFill, static: frame.railStatic }).toEqual({
      fill: 1,
      static: LAYOUT.rails,
    });
  });

  it("spark once the meter is full, a spark over each knob, out from the tray", () => {
    const frame = withStatic(SHAKE_COST);

    const { rails, square } = LAYOUT;
    const knob = (rail: PixelRect): Point => ({
      x: rail.x + rail.width / 2,
      y: rail.y,
    });
    expect({ spark: frame.railsSpark, effects: frame.effects }).toEqual({
      spark: true,
      effects: [
        {
          what: "spark",
          spark: "rail",
          at: {
            x: knob(rails.left).x - 0.22 * square,
            y: knob(rails.left).y - 0.2 * square,
          },
          alpha: 1,
        },
        {
          what: "spark",
          spark: "rail",
          at: {
            x: knob(rails.right).x + 0.22 * square,
            y: knob(rails.right).y - 0.2 * square,
          },
          alpha: 1,
        },
      ],
    });
  });

  it("don't spark a step short of full", () => {
    const frame = withStatic(SHAKE_COST - 1);

    expect({ spark: frame.railsSpark, effects: frame.effects }).toEqual({
      spark: false,
      effects: [],
    });
  });
});

describe("frameOf(), of the moment's effects", () => {
  /** Returns the effects drawn on a board with nothing on it while the moment's effects show the parts given. */
  function effectsOf(...parts: readonly EffectPart[]): Frame["effects"] {
    const sample = { ...AT_REST, parts };
    const game = shownGame(gameOn([], null));
    return frameOf({ game, layout: LAYOUT, sample, moods: new Map() }).effects;
  }

  /** Returns where a place on the board, in squares from the sky's top left, lies on the canvas. */
  function onCanvas(x: number, y: number): Point {
    const { squares, square } = LAYOUT;
    return { x: squares.x + x * square, y: squares.y + y * square };
  }

  /** A bolt's part along the floor's row, its head set off from 0.4 of a square outside the left wall, as a spec changes it. */
  function boltPart(
    changes: Partial<Extract<EffectPart, { what: "bolt" }>> = {},
  ): EffectPart {
    return {
      what: "bolt",
      wave: 1,
      row: 15,
      from: { x: -0.4, y: 15.5 },
      to: { x: 8.4, y: 15.5 },
      head: { x: 2, y: 15.5 },
      flicker: 3,
      alpha: 0.6,
      ...changes,
    };
  }

  /** Returns how far across the canvas the first effect drawn starts, where it is a bolt. */
  function boltStartOf(effects: Frame["effects"]): number | undefined {
    const [first] = effects;
    return first?.what === "bolt" ? first.from.x : undefined;
  }

  it("draw a bolt from where the art starts its line, as far as its head has come, in the shape its wave, row and flicker pick", () => {
    const effects = effectsOf(boltPart());

    expect(effects).toEqual([
      {
        what: "bolt",
        frame: boltShapeOf(1, 15, 3),
        from: onCanvas(BOLT_FROM, 15.5),
        to: onCanvas(8.4, 15.5),
        head: onCanvas(2, 15.5),
        alpha: 0.6,
      },
    ]);
  });

  it("start a bolt's line inside the left rail, not where its head sets off past it", () => {
    const start = boltStartOf(effectsOf(boltPart()));

    const rail = LAYOUT.rails.left;
    expect(start).toBeGreaterThan(rail.x);
    expect(start).toBeLessThan(rail.x + rail.width);
  });

  it("draw a spark of static as the spark at a bolt's head, as faded as it is", () => {
    const effects = effectsOf({
      what: "spark",
      at: { x: 2, y: 15.5 },
      alpha: 0.5,
    });

    expect(effects).toEqual([
      { what: "spark", spark: "head", at: onCanvas(2, 15.5), alpha: 0.5 },
    ]);
  });

  it("draw a tuft where it has been thrown, turned and faded as it is", () => {
    const effects = effectsOf({
      what: "tuft",
      at: { x: 3.7, y: 12.1 },
      kind: "pink",
      turn: 1.2,
      alpha: 0.4,
    });

    expect(effects).toEqual([
      {
        what: "tuft",
        at: onCanvas(3.7, 12.1),
        kind: "pink",
        turn: 1.2,
        alpha: 0.4,
      },
    ]);
  });

  it("draw the points and a chain's mark where they have risen to, as faded as they are", () => {
    const effects = effectsOf(
      { what: "score", at: { x: 4, y: 14 }, points: 300, alpha: 1 },
      { what: "chain", at: { x: 4, y: 11 }, times: 2, alpha: 0.75 },
    );

    expect(effects).toEqual([
      { what: "score", at: onCanvas(4, 14), points: 300, alpha: 1 },
      { what: "chain", at: onCanvas(4, 11), times: 2, alpha: 0.75 },
    ]);
  });

  it("draw each effect of no time as it starts in finite numbers", () => {
    const at = { x: 2.5, y: 10.5 };
    const row = { from: { x: 0, y: 10.5 }, to: { x: 8, y: 10.5 } };
    const timeline: readonly TimelineEffect[] = [
      { what: "bolt", atMs: 0, ms: 0, wave: 0, row: 10, ...row },
      { what: "sparks", atMs: 0, ms: 0, at },
      { what: "tufts", atMs: 0, at, kind: "blue", id: 3, count: 2 },
      { what: "score", atMs: 0, ms: 0, at, points: 100 },
      { what: "chain", atMs: 0, ms: 0, at, times: 2 },
      { what: "shake", atMs: 0, ms: 0, holdMs: 0, px: 7 },
    ];
    const live = timeline.map((effect) => ({ effect, sinceMs: 0 }));

    const effects = effectsOf(...partsOf(live, PINNED_FEEL));

    expect({
      drawn: effects.map(({ what }) => what),
      finite: numbersIn(effects).every(Number.isFinite),
    }).toEqual({
      drawn: ["bolt", "spark", "tuft", "tuft", "score", "chain"],
      finite: true,
    });
  });
});

describe("FrameBook", () => {
  /** A game of a meter full, a row of 3 on the floor, ids 1 to 3, and a tee in the air. */
  function busyGame(): ShownGame {
    const game = gameOn(["123....."], {
      shape: "tee",
      turn: 0,
      at: { x: 4, y: 6 },
    });
    game.static = SHAKE_COST;
    return shownGame(game);
  }

  /** A game of one fuzzball on the floor, id 1, a stick in the air elsewhere, and a meter all but empty. */
  function quietGame(): ShownGame {
    const game = gameOn(["1......."], {
      shape: "stick-3",
      turn: 0,
      at: { x: 1, y: 3 },
    });
    game.static = 1;
    return shownGame(game);
  }

  /** Each of a busy game's fuzzballs in the tray looking a way, and up or down as given. */
  function lookingAt(x: number, y: number): Moods {
    const mood: Mood = { ...AT_PEACE, gaze: { x, y } };
    return new Map([1, 2, 3].map((id) => [id, mood]));
  }

  it("writes the same frame and the same draws over, frame after frame", () => {
    const book = new FrameBook();
    const first = book.write(busyGame(), LAYOUT, AT_REST, new Map());
    const draw = first.fuzzballs[0];

    const second = book.write(quietGame(), LAYOUT, AT_REST, new Map());

    expect(second).toBe(first);
    expect(second.fuzzballs[0]).toBe(draw);
  });

  it("writes what frameOf() works out, over a frame of another game", () => {
    const book = new FrameBook();
    book.write(busyGame(), LAYOUT, AT_REST, lookingAt(1, 0));

    const frame = book.write(quietGame(), LAYOUT, AT_REST, new Map());

    expect(frame).toEqual(frameAtRest(quietGame()));
  });

  it("works a fuzzball's eyes out anew as its gaze moves", () => {
    const book = new FrameBook();
    book.write(busyGame(), LAYOUT, AT_REST, lookingAt(1, 0));

    const frame = book.write(busyGame(), LAYOUT, AT_REST, lookingAt(0, -1));

    expect(frame.fuzzballs).toEqual(
      frameAtRest(busyGame(), lookingAt(0, -1)).fuzzballs,
    );
  });

  it("works a fuzzball's eyes out anew for a square of another size", () => {
    const book = new FrameBook();
    const wide = layoutOf(viewport(800, 600, 1));
    book.write(busyGame(), LAYOUT, AT_REST, lookingAt(1, 0));

    const frame = book.write(busyGame(), wide, AT_REST, lookingAt(1, 0));

    expect(frame.fuzzballs).toEqual(
      frameOf({
        game: busyGame(),
        layout: wide,
        sample: AT_REST,
        moods: lookingAt(1, 0),
      }).fuzzballs,
    );
  });
});
