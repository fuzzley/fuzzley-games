// What the player does with the clump in play: move it, turn it, and let
// it fall a row, each only where it has room and while the game goes on. A
// game that is over keeps a clump that had no room to rest where it was.

import type { Square } from "@fz/core/grid";
import { type Clump, nudges, turnedOnce } from "../clumps/clump";
import { SHAPES } from "../clumps/shapes";
import { fallRoomOf, fits } from "../tray/landing";
import type { Game } from "./game";

/** Moves the clump a column left (-1) or right (1) where it has room, and returns whether it moved. */
export function move(game: Game, by: -1 | 1): boolean {
  return moveBy(game, { x: by, y: 0 });
}

/**
 * Turns the clump a quarter clockwise (1) or back (-1) where it has room,
 * squeezing to the first of its shape's nudges that has, and returns the
 * nudge it took, `{ x: 0, y: 0 }` where it had room as it was, or null
 * where none had or the game is over.
 */
export function turn(game: Game, way: 1 | -1): Square | null {
  const { clump } = game;
  if (clump === null || game.over) {
    return null;
  }
  for (const nudge of nudges(SHAPES[clump.shape])) {
    const turnedTo: Clump = {
      shape: clump.shape,
      turn: turnedOnce(clump.turn, way),
      at: { x: clump.at.x + nudge.x, y: clump.at.y + nudge.y },
    };
    if (fits(game.tray, turnedTo)) {
      game.clump = turnedTo;
      return nudge;
    }
  }
  return null;
}

/** Lets the clump fall a row where it has room, and returns whether it fell. */
export function fall(game: Game): boolean {
  return moveBy(game, { x: 0, y: 1 });
}

/** Returns how many rows the clump in play could still fall, 0 with none in play. */
export function fallRoom(game: Game): number {
  return game.clump === null ? 0 : fallRoomOf(game.tray, game.clump);
}

/** Moves the clump by a step where it has room while the game goes on, and returns whether it moved. */
function moveBy(game: Game, step: Square): boolean {
  const { clump } = game;
  if (clump === null || game.over) {
    return false;
  }
  const moved: Clump = {
    ...clump,
    at: { x: clump.at.x + step.x, y: clump.at.y + step.y },
  };
  if (!fits(game.tray, moved)) {
    return false;
  }
  game.clump = moved;
  return true;
}
