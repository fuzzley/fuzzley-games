import { itemAt } from "@fz/core/records";
import type { QuarterTurns } from "../../../../rules/board/board";
import type { KindId } from "../../../../rules/catalog/kinds";
import type { Gust } from "../../../../rules/move/record";
import { boardFrom } from "../../../../testing/board_picture";
import { ELEMENT_MOVES } from "../../../../testing/fixtures/move_fixtures/elements";
import {
  pieceAt,
  stillGustOf,
  timelineOfParts,
} from "../../../../testing/played_parts";
import { gridOf, moveStartOf } from "../../../../testing/shown_board";
import { FRAMES } from "../../../art/frame_names";
import type { GridShown } from "../../../run_state";
import { type AfterPlay, playAfterWaves } from "../../phases/after_waves";
import { afterSwap, afterWave } from "../../board/board_after";
import { Draft } from "../../draft";
import { FEEL } from "../../config/feel";
import type { Motion } from "../../config/less_motion";
import { POOLS } from "../../config/limits";
import type { Part } from "../../part";
import type { Effect, Look, Place, Timeline } from "../../timeline";
import { gustLines, windTurns } from "./gust";

/**
 * A board 3 by 2: a blue fuzzball, piece 1, a caged red, 2, and a
 * sleepyhead, 3, over a brick, 4, the frizzball, 5, and an amber
 * fuzzball, 6.
 */
const GRID = gridOf(boardFrom(["bRz", "2fa"]));

/** The blue fuzzball, in the board's top left corner. */
const BLUE = 1;

/** The amber fuzzball, in its bottom right corner. */
const AMBER = 6;

/** When the gust sets in, as a spec plays it. */
const GUST_MS = 1000;

/** A line of wind as an effect. */
type GustLine = Extract<Effect, { readonly what: "gust-line" }>;

/** Tufts flying from a place, as an effect. */
type Fluff = Extract<Effect, { readonly what: "fluff" }>;

/** The gust that turns the wind so far from the screen's frame, letting nothing fall. */
function gustOf(turns: QuarterTurns): Gust {
  return { ...stillGustOf(ELEMENT_MOVES.windTurns), turns };
}

/** Returns how a gust plays on a board, `GRID` unless given, from a moment, `GUST_MS` unless given, in a motion. */
function playOf(
  motion: Motion = "full",
  atMs = GUST_MS,
  grid: GridShown = GRID,
): AfterPlay {
  return { atMs, grid, feel: FEEL, motion };
}

/** Returns the parts of the wind turning so far from the screen's frame on `GRID`, in a motion. */
function turning(
  turns: QuarterTurns,
  motion: Motion = "full",
): readonly Part[] {
  return windTurns(gustOf(turns), playOf(motion));
}

/** Returns the lines of wind of a gust that turns the wind so far, crossing `GRID` from a moment, `GUST_MS` unless given. */
function crossing(turns: QuarterTurns, atMs = GUST_MS): readonly Part[] {
  return gustLines(gustOf(turns), playOf("full", atMs));
}

/** Returns the lines of wind among some parts. */
function linesIn(parts: readonly Part[]): readonly GustLine[] {
  return parts.flatMap((part) =>
    part.what === "effect" && part.effect.what === "gust-line"
      ? [part.effect]
      : [],
  );
}

/** Returns the tufts among some parts. */
function tuftsIn(parts: readonly Part[]): readonly Fluff[] {
  return parts.flatMap((part) =>
    part.what === "effect" && part.effect.what === "fluff" ? [part.effect] : [],
  );
}

/** Returns where each of some lines of wind sets out. */
function placesOf(lines: readonly GustLine[]): readonly Place[] {
  return lines.map(({ at }) => at);
}

/** Returns the pieces some parts move, each once, in the order first moved. */
function movedIn(parts: readonly Part[]): readonly number[] {
  return [
    ...new Set(
      parts.flatMap((part) => (part.what === "key" ? [part.piece] : [])),
    ),
  ];
}

/** Returns when a piece starts to press against the new floor among some parts. */
function pressedFromMs(parts: readonly Part[], piece: number): number {
  const lean = parts.find(
    (part) =>
      part.what === "key" && part.piece === piece && part.channel === "lift",
  );
  return lean?.what === "key" ? lean.key.atMs : Number.NaN;
}

/** The green fuzzball the fall the wind's turn starts lets in, after `ELEMENT_MOVES.windTurns`. */
const LET_IN = 10;

/** Returns the timeline of what plays after `ELEMENT_MOVES.windTurns`' one wave, the gust setting in at `GUST_MS`. */
function afterWindTurns(): Timeline {
  const fixture = ELEMENT_MOVES.windTurns;
  const grid = afterWave(
    afterSwap(moveStartOf(fixture).grid, fixture.record.swap),
    itemAt(fixture.record.waves, 0),
  );
  const draft = new Draft(grid, [], "full");
  playAfterWaves(draft, fixture.record, { endMs: GUST_MS, grid }, "down", FEEL);
  return draft.finish(GUST_MS, null, FEEL, POOLS);
}

describe("gustLines", () => {
  it("sends the feel's lines of wind across the board the way the wind now blows, each crossing in the gust's time", () => {
    const lines = linesIn(crossing(1));

    expect(lines.map(({ blows, ms }) => [blows, ms])).toEqual(
      Array.from({ length: FEEL.gustLines }, () => ["right", FEEL.gustMs]),
    );
  });

  it("sets each line out from a place on the board, as the gust sets in or within the feel's spread after it", () => {
    const lines = linesIn(crossing(2));
    const across = lines.map(({ at }) => at.x);
    const down = lines.map(({ at }) => at.y);
    const setsOutMs = lines.map(({ atMs }) => atMs - GUST_MS);

    expect(Math.min(...across)).toBeGreaterThanOrEqual(-0.5);
    expect(Math.max(...across)).toBeLessThan(GRID.width - 0.5);
    expect(Math.min(...down)).toBeGreaterThanOrEqual(-0.5);
    expect(Math.max(...down)).toBeLessThan(GRID.height - 0.5);
    expect(Math.min(...setsOutMs)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...setsOutMs)).toBeLessThan(FEEL.gustLinesSpreadMs);
  });

  it("sets each line out from a place across, a place down and at a moment of its own", () => {
    const lines = linesIn(crossing(1));

    expect([
      new Set(lines.map(({ at }) => at.x)).size,
      new Set(lines.map(({ at }) => at.y)).size,
      new Set(lines.map(({ atMs }) => atMs)).size,
    ]).toEqual([FEEL.gustLines, FEEL.gustLines, FEEL.gustLines]);
  });

  it("draws a line's place down apart from its place across, so the lines don't lie corner to corner", () => {
    const lines = linesIn(crossing(1));

    expect(
      lines.some(
        ({ at }) =>
          Math.abs((at.x + 0.5) / GRID.width - (at.y + 0.5) / GRID.height) >
          1e-9,
      ),
    ).toBe(true);
  });

  it("sends its lines out from other places for a gust turned another way", () => {
    expect(placesOf(linesIn(crossing(1)))).not.toEqual(
      placesOf(linesIn(crossing(2))),
    );
  });

  it("sends its lines out from other places for a gust setting in at another moment", () => {
    expect(placesOf(linesIn(crossing(1)))).not.toEqual(
      placesOf(linesIn(crossing(1, GUST_MS + 1))),
    );
  });

  it("sends its lines out alike every time it crosses", () => {
    expect(linesIn(crossing(3))).toEqual(linesIn(crossing(3)));
  });
});

describe("windTurns", () => {
  it.each<[QuarterTurns, string, Partial<Look>]>([
    [
      0,
      "down",
      {
        leanX: 0,
        leanY: FEEL.gustLean,
        scaleX: 1 + FEEL.landWiden,
        scaleY: 1 - FEEL.landSquash,
      },
    ],
    [
      1,
      "right",
      {
        leanX: FEEL.gustLean,
        leanY: 0,
        scaleX: 1 - FEEL.landSquash,
        scaleY: 1 + FEEL.landWiden,
      },
    ],
  ])(
    "slides each fuzzball toward the new floor as the gust reaches it, squashing as a landing does, its fur lifting, a wind turned %i times blowing %s",
    (turns, _, pressed) => {
      const parts = turning(turns);
      const timeline = timelineOfParts(GRID, parts);
      const pressedMs = (piece: number): number =>
        pressedFromMs(parts, piece) + FEEL.gustLeanMs;

      expect(
        [BLUE, AMBER].map((piece) => {
          const { leanX, leanY, scaleX, scaleY, lift } = pieceAt(
            timeline,
            piece,
            pressedMs(piece),
          );
          return { leanX, leanY, scaleX, scaleY, lift };
        }),
      ).toEqual([
        { ...pressed, lift: FEEL.gustLift },
        { ...pressed, lift: FEEL.gustLift },
      ]);
    },
  );

  it("springs each back once it has pressed against the floor, whole again and its fur settling", () => {
    const parts = turning(0);
    const timeline = timelineOfParts(GRID, parts);
    const settledMs =
      pressedFromMs(parts, AMBER) +
      FEEL.gustLeanMs +
      Math.max(FEEL.gustLeanBackMs, FEEL.gustLiftBackMs);

    const { leanX, leanY, scaleX, scaleY, lift } = pieceAt(
      timeline,
      AMBER,
      settledMs,
    );

    expect({ leanX, leanY, scaleX, scaleY, lift }).toEqual({
      leanX: 0,
      leanY: 0,
      scaleX: 1,
      scaleY: 1,
      lift: 0,
    });
  });

  it.each<[QuarterTurns, string, number]>([
    [0, "down", 0],
    [1, "right", 0],
    [2, "up", 1],
    [3, "left", 2],
  ])(
    "presses a fuzzball as many squares' gaps on as it lies from the edge the wind blows from, a wind turned %i times blowing %s",
    (turns, _, squares) => {
      expect(pressedFromMs(turning(turns), BLUE)).toBe(
        GUST_MS + squares * FEEL.gustSquareGapMs,
      );
    },
  );

  it("presses a sleepyhead and the frizzball, but neither a caged fuzzball nor a brick", () => {
    expect(movedIn(turning(1))).toEqual([1, 3, 5, 6]);
  });

  it.each<[QuarterTurns, string, number, KindId, Place]>([
    [0, "down", AMBER, "amber", { x: 2, y: 1 }],
    [2, "up", BLUE, "blue", { x: 0, y: 0 }],
  ])(
    "sheds the feel's tufts from each fuzzball against the new floor as it springs back, but a sleepyhead, the frizzball and a caged one, a wind turned %i times blowing %s",
    (turns, _, piece, kind, at) => {
      const parts = turning(turns);

      expect(tuftsIn(parts)).toEqual([
        {
          what: "fluff",
          atMs: pressedFromMs(parts, piece) + FEEL.gustLeanMs,
          at,
          tuft: FRAMES.tuft(kind),
          count: FEEL.gustTufts,
          power: FEEL.tuftPower,
        },
      ]);
    },
  );

  it("counts a gap below a fuzzball as the floor, as it does the board's edge, shedding tufts from it", () => {
    const grid = gridOf(boardFrom(["bg", "_a"]));

    const parts = windTurns(gustOf(0), playOf("full", GUST_MS, grid));

    expect(tuftsIn(parts).map(({ at }) => at)).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 1 },
    ]);
  });

  it("sends no lines of wind, which the gust's sweep sends", () => {
    expect(linesIn(turning(1))).toEqual([]);
  });

  it("presses nothing and sheds no tufts with Less motion", () => {
    const parts = turning(1, "less");

    expect([movedIn(parts), tuftsIn(parts)]).toEqual([[], []]);
  });

  it.each<Motion>(["full", "less"])(
    "turns the wind as the gust sets in, in %s motion",
    (motion) => {
      expect(turning(1, motion)).toContainEqual({
        what: "wind-turns",
        atMs: GUST_MS,
      });
    },
  );

  it.each<Motion>(["full", "less"])(
    "holds the board for the gust's time, in %s motion",
    (motion) => {
      expect(turning(1, motion)).toContainEqual({
        what: "hold",
        atMs: GUST_MS + FEEL.gustMs,
      });
    },
  );

  it("lets nothing the wind's turn sets falling in before the gust has crossed", () => {
    const timeline = afterWindTurns();

    expect(
      timeline.pieces.find(({ id }) => id === LET_IN)?.fromMs,
    ).toBeGreaterThanOrEqual(GUST_MS + FEEL.gustMs);
  });
});
