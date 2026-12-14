// How a clump comes in: lying flat, in the middle, its lowest fuzzballs on
// the last row of sky, from the crowd or out of the pocket.

import { type Clump, turned } from "../clumps/clump";
import { SHAPES, type ShapeId } from "../clumps/shapes";
import { dealNext } from "../crowd/deal";
import { fits } from "../tray/landing";
import { COLUMNS, SKY_ROWS } from "../tray/tray";
import type { Game } from "./game";

/** Returns where a shape comes in: lying flat, in the middle, a square to the left where it can't be exactly, its lowest fuzzballs on the last row of sky. */
export function entryOf(shape: ShapeId): Clump {
  const cells = turned(SHAPES[shape], 0);
  const left = Math.min(...cells.map(({ x }) => x));
  const right = Math.max(...cells.map(({ x }) => x));
  const bottom = Math.max(...cells.map(({ y }) => y));
  const wide = right - left + 1;
  return {
    shape,
    turn: 0,
    at: {
      x: Math.floor((COLUMNS - wide) / 2) - left,
      y: SKY_ROWS - 1 - bottom,
    },
  };
}

/**
 * Brings a clump in: the next from the crowd, the crowd dealing the one
 * after, or a shape out of the pocket. Where it has no room the game is
 * over, with no clump in play.
 */
export function bringIn(game: Game, fromPocket: ShapeId | null = null): void {
  let coming = fromPocket;
  if (coming === null) {
    coming = game.next;
    game.next = dealNext(game);
  }
  const clump = entryOf(coming);
  if (fits(game.tray, clump)) {
    game.clump = clump;
  } else {
    game.clump = null;
    game.over = true;
  }
}
