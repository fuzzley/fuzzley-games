// A gust: the wind turning after a move. As it turns, each fuzzball slides
// toward the new floor as the gust reaches it, from the edge the wind blows
// from, squashing against it as a landing does, its fur lifting, then
// springs back, and those against the new floor shed tufts as they do. The
// board waits for the turn before the waves it sets off. With Less motion
// nothing slides or sheds. The wind shows turned as the gust sets in.
// The gust's lines of wind cross the board the way it now blows, each
// setting out from a place and at a moment drawn by `hashShareOf()`, so
// they play alike every time; `sweep.ts` says when.

import { hashShareOf } from "@fz/core/random";
import { itemAt } from "@fz/core/records";
import { WINDS, type Wind } from "../../../../rules/board/board";
import { indexOf, isOnBoard } from "../../../../rules/board/cells";
import type { Gust } from "../../../../rules/move/record";
import type { GridShown } from "../../../run_state";
import type { AfterPlay } from "../../phases/after_waves";
import { type Part, moves, spawns, tuftsOf } from "../../part";
import { everyStanding } from "../../board/standing";
import type { Place } from "../../timeline";
import { WAYS, landingSquashOf } from "../wave/fall";

/** What each of a line's draws from `hashShareOf()` is for, as its fourth number. */
const DRAWS = {
  across: 0,
  down: 1,
  setsOut: 2,
} as const satisfies Readonly<Record<string, number>>;

/**
 * Returns the parts of the wind turning, on the board as it turns: the
 * wind turning as the gust sets in, each fuzzball pressed against the new
 * floor but with Less motion, and the board held for it.
 */
export function windTurns(gust: Gust, play: AfterPlay): readonly Part[] {
  const { atMs, feel } = play;
  return [
    { what: "wind-turns", atMs },
    ...(play.motion === "less"
      ? []
      : pressesOf(itemAt(WINDS, gust.turns), play)),
    { what: "hold", atMs: atMs + feel.gustMs },
  ];
}

/** Returns the parts of a gust's lines of wind, each setting out from a place on the board, the feel's spread after a moment at the most. */
export function gustLines(gust: Gust, play: AfterPlay): readonly Part[] {
  const { atMs, feel, grid } = play;
  const blows = itemAt(WINDS, gust.turns);
  const share = (line: number, draw: number): number =>
    hashShareOf(gust.turns, Math.round(atMs), line, draw);
  return Array.from({ length: feel.gustLines }, (_, line) =>
    spawns({
      what: "gust-line",
      atMs: atMs + share(line, DRAWS.setsOut) * feel.gustLinesSpreadMs,
      ms: feel.gustMs,
      at: {
        x: share(line, DRAWS.across) * grid.width - 0.5,
        y: share(line, DRAWS.down) * grid.height - 0.5,
      },
      blows,
    }),
  );
}

/**
 * Returns the parts of each piece pressed against a wind's new floor as the
 * gust reaches it, sliding toward it, squashing and its fur lifting, then
 * springing back, those against the floor shedding tufts of their fur as
 * they spring: every fuzzball, the frizzball and a sleepyhead, but a caged
 * fuzzball, which its cage holds, and a brick.
 */
function pressesOf(
  blows: Wind,
  { atMs, feel, grid }: AfterPlay,
): readonly Part[] {
  const way = WAYS[blows];
  return everyStanding(grid).flatMap(({ piece, at }): readonly Part[] => {
    if (piece.what === "brick" || (piece.what === "fuzzball" && piece.caged)) {
      return [];
    }
    const pressedMs =
      atMs + squaresInto(at, blows, grid) * feel.gustSquareGapMs;
    const backMs = pressedMs + feel.gustLeanMs;
    return [
      ...moves(piece.id, pressedMs, feel.gustLeanMs, "out", {
        leanX: way.x * feel.gustLean,
        leanY: way.y * feel.gustLean,
        ...landingSquashOf(way, feel),
        lift: feel.gustLift,
      }),
      ...moves(piece.id, backMs, feel.gustLeanBackMs, "spring", {
        leanX: 0,
        leanY: 0,
        scaleX: 1,
        scaleY: 1,
      }),
      ...moves(piece.id, backMs, feel.gustLiftBackMs, "out", { lift: 0 }),
      ...(piece.what === "fuzzball" && isAgainstFloor(at, blows, grid)
        ? tuftsOf(piece.kind, backMs, at, feel.gustTufts, feel.tuftPower)
        : []),
    ];
  });
}

/** Returns how many squares into a board a place lies from the edge a wind blows from. */
function squaresInto(
  { x, y }: Place,
  blows: Wind,
  { width, height }: GridShown,
): number {
  switch (blows) {
    case "down":
      return y;
    case "up":
      return height - 1 - y;
    case "right":
      return x;
    case "left":
      return width - 1 - x;
  }
}

/** Returns whether a place lies against the floor a wind blows toward: the board's edge, or a gap, next to it the way it blows. */
function isAgainstFloor(at: Place, blows: Wind, grid: GridShown): boolean {
  const way = WAYS[blows];
  const beyond = { x: at.x + way.x, y: at.y + way.y };
  return (
    !isOnBoard(beyond, grid) ||
    grid.squares[indexOf(beyond, grid.width)] === null
  );
}
