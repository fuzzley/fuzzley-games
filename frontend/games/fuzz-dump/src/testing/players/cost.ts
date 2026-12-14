// What a tray costs the players to play on, as the design's sketch's
// players weigh it: the lower, the better. They keep to the rules' exact
// arithmetic, so what they choose is the same in every engine.

import { itemAt } from "@fz/core/records";
import { heights, holes } from "../../rules/tray/pile";
import { ROWS, type Tray } from "../../rules/tray/tray";

/** What each part of a tray costs, in the sketch's own decimals. */
const WEIGHTS = {
  /** What each row of each column's height costs. */
  height: 0.45,
  /** What each hole costs. */
  hole: 7.5,
  /** What each row of difference between neighboring columns costs. */
  bump: 1.1,
  /** What each row of a well past `WELL_ROWS_FREE` costs. */
  well: 1.6,
  /** What the square of the danger costs, each row the pile reaches into the tray's top `DANGER_ROWS`. */
  danger: 4,
} as const;

/** How deep a well may be, in rows under the lower of its sides, before each row more costs. */
const WELL_ROWS_FREE = 2;

/** How many of the tray's top rows, the sky's among them, are a danger to reach into. */
const DANGER_ROWS = 6;

/** What clearing 0, 1, 2, 3, and 4 rows or more takes off the cost. */
const ROWS_OFF = [0, 1, 4, 8, 14] as const;

/**
 * Returns how bad a tray is to play on, lower being better: the pile's
 * height, its holes, its bumps, its wells and its danger, less what the
 * rows cleared to reach it take off.
 *
 * Its terms are added in the sketch's order, since a sum of decimals rounds
 * at each step: only the same terms in the same order make the same sums,
 * and break the players' ties as the sketch's are broken.
 *
 * @param rows The rows just cleared to reach it.
 */
export function costOf(tray: Tray, rows: number): number {
  const tall = heights(tray);
  const total = tall.reduce((sum, height) => sum + height, 0);
  const highest = Math.max(...tall);
  const danger = Math.max(0, highest - (ROWS - DANGER_ROWS));
  return (
    WEIGHTS.height * total +
    WEIGHTS.hole * holes(tray) +
    WEIGHTS.bump * bumpsOf(tall) +
    WEIGHTS.well * wellRowsOf(tall) +
    WEIGHTS.danger * danger * danger -
    itemAt(ROWS_OFF, Math.min(rows, ROWS_OFF.length - 1))
  );
}

/** Returns the rows of difference between each column and the next, summed. */
function bumpsOf(tall: readonly number[]): number {
  let bumps = 0;
  for (let x = 1; x < tall.length; x++) {
    bumps += Math.abs(itemAt(tall, x) - itemAt(tall, x - 1));
  }
  return bumps;
}

/**
 * Returns the rows of each well past `WELL_ROWS_FREE`, summed: a well a
 * column lower than both its sides, a wall standing higher than any
 * column.
 */
function wellRowsOf(tall: readonly number[]): number {
  let rows = 0;
  tall.forEach((height, x) => {
    const left = tall[x - 1] ?? Infinity;
    const right = tall[x + 1] ?? Infinity;
    const depth = Math.min(left, right) - height;
    if (depth > WELL_ROWS_FREE) {
      rows += depth - WELL_ROWS_FREE;
    }
  });
  return rows;
}
