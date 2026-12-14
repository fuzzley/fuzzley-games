// Whether a clump has room, how far it would fall, and what it would come to
// rest on: the rules the moves, the drop and the landing tell all ask.

import { type Clump, squaresOf } from "../clumps/clump";
import { COLUMNS, type Placed, ROWS, type Tray, cellAt } from "./tray";

/** Describes where the clump in play would come to rest if it fell now, as the pile tells the player. */
export interface Landing {
  /** How many rows it would fall. */
  readonly by: number;
  /** The fuzzballs it would come to rest on, by column from the left wall. */
  readonly restsOn: readonly Placed[];
  /** Whether it would leave no empty square under itself, each of its columns on a fuzzball or the floor. */
  readonly snug: boolean;
}

/**
 * Returns whether a clump has room where it is: every fuzzball of it
 * between the walls, above the floor, and on an empty square or above the
 * sky.
 */
export function fits(tray: Tray, clump: Clump): boolean {
  return squaresOf(clump).every(
    (square) =>
      square.x >= 0 &&
      square.x < COLUMNS &&
      square.y < ROWS &&
      (square.y < 0 || cellAt(tray, square) === null),
  );
}

/** Returns how many rows a clump could fall from where it is. */
export function fallRoomOf(tray: Tray, clump: Clump): number {
  let by = 0;
  while (fits(tray, lowered(clump, by + 1))) {
    by += 1;
  }
  return by;
}

/**
 * Returns where a clump would come to rest if it fell now: how far, the
 * fuzzballs under its lowest square in each column, and whether every such
 * square holds one or is the floor.
 */
export function landingOf(tray: Tray, clump: Clump): Landing {
  const by = fallRoomOf(tray, clump);
  const squares = squaresOf(clump);
  const columns = [...new Set(squares.map(({ x }) => x))].sort((a, b) => a - b);
  const restsOn: Placed[] = [];
  let snug = true;
  for (const x of columns) {
    const lowest = Math.max(
      ...squares.filter((square) => square.x === x).map(({ y }) => y),
    );
    const under = { x, y: lowest + by + 1 };
    if (under.y < ROWS) {
      // A square above the sky is always empty.
      const cell = under.y < 0 ? null : cellAt(tray, under);
      if (cell === null) {
        snug = false;
      } else {
        restsOn.push({ at: under, cell });
      }
    }
  }
  return { by, restsOn, snug };
}

/** Returns a clump moved so many rows down, or up for fewer than none. */
export function lowered(clump: Clump, rows: number): Clump {
  return { ...clump, at: { x: clump.at.x, y: clump.at.y + rows } };
}
