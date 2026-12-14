// The tray's squares: 8 columns by 16 rows, rows 0 and 1 the sky the clumps
// come in through, rows 2 to 15 under the rim, row 15 on the floor. A place
// is a square, x from the left wall and y from the top, and the tray is one
// flat list of its 128 places, by `indexOf()`.

import {
  type GridSize,
  type Square,
  indexOf,
  isOnGrid,
  neighborsOf,
} from "@fz/core/grid";
import { itemAt } from "@fz/core/records";
import type { KindId } from "../clumps/shapes";

/** How many squares the tray has across, wall to wall. */
export const COLUMNS = 8;

/** How many rows of sky lie over the tray, where a clump comes in. */
export const SKY_ROWS = 2;

/** How many squares the tray has down: the sky's rows over the 14 under the rim. */
export const ROWS = 16;

/** The tray's size in squares, its sky among them, for `@fz/core/grid`. */
export const TRAY_GRID: GridSize = { width: COLUMNS, height: ROWS };

/** Describes a fuzzball at rest: its kind, and the id it took as its clump came to rest (C18). */
export interface Cell {
  readonly kind: KindId;
  /** A whole number, from 1 in each game, no two fuzzballs of a game alike. */
  readonly id: number;
}

/** Describes the tray as the view and the shell read it: each of its 128 places, by `indexOf()`, a fuzzball or none. */
export type Tray = readonly (Cell | null)[];

/** Describes a fuzzball with its place. */
export interface Placed {
  readonly at: Square;
  readonly cell: Cell;
}

/** Describes fuzzballs that fell together, cut loose from what held them. */
export interface Fall {
  /** Each fuzzball as it stood before it fell. */
  readonly cells: readonly Placed[];
  /** How many rows they fell. */
  readonly by: number;
}

/** The places that touch each place of the tray, as `neighborsOf()` lists them, found once. */
const NEIGHBORS: readonly (readonly number[])[] = Array.from(
  { length: COLUMNS * ROWS },
  (_, place) => neighborsOf(place, TRAY_GRID),
);

/**
 * Returns the places that touch a place of the tray, as `neighborsOf()`
 * lists them, but the same list each time, for what reads them at every
 * step or frame.
 *
 * @throws {RangeError} for a place past the tray's end.
 */
export function neighborsAt(place: number): readonly number[] {
  return itemAt(NEIGHBORS, place);
}

/** Returns a tray with no fuzzball in it, for a game to fill in place. */
export function emptyTray(): (Cell | null)[] {
  return Array.from({ length: COLUMNS * ROWS }, () => null);
}

/**
 * Returns the fuzzball on a square of the tray, or null for none.
 *
 * @throws {RangeError} for a square off the tray.
 */
export function cellAt(tray: Tray, square: Square): Cell | null {
  return itemAt(tray, placeOf(square));
}

/**
 * Returns the fuzzball in a column and row of the tray, or null for none,
 * as `cellAt()` does but with no square to make, for what reads the tray at
 * every step.
 *
 * @throws {RangeError} for a place past the tray's end.
 */
export function cellOn(tray: Tray, x: number, y: number): Cell | null {
  return itemAt(tray, y * COLUMNS + x);
}

/**
 * Returns whether two trays hold the same fuzzballs in every place, as a
 * tray and its copy do, place by place, so a reader may keep what it made
 * of one for the other.
 */
export function sameCells(tray: Tray, other: Tray): boolean {
  if (tray === other) return true;
  if (tray.length !== other.length) return false;
  for (let place = 0; place < tray.length; place++) {
    if (tray[place] !== other[place]) return false;
  }
  return true;
}

/**
 * Puts a fuzzball, or none, on a square of a tray the rules change in
 * place.
 *
 * @throws {RangeError} for a square off the tray.
 */
export function placeAt(
  tray: (Cell | null)[],
  square: Square,
  cell: Cell | null,
): void {
  tray[placeOf(square)] = cell;
}

/**
 * Returns a square's place in the tray's list.
 *
 * @throws {RangeError} for a square off the tray, which no play reaches.
 */
function placeOf(square: Square): number {
  if (!isOnGrid(square, TRAY_GRID)) {
    throw new RangeError(
      `The square ${String(square.x)}, ${String(square.y)} is off the tray.`,
    );
  }
  return indexOf(square, COLUMNS);
}
