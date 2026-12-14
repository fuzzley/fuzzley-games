// The tray's squares: 8 columns by 16 rows, rows 0 and 1 the sky the clumps
// come in through, rows 2 to 15 under the rim, row 15 on the floor. A place
// is a square, x from the left wall and y from the top, and the tray is one
// flat list of its 128 places, by `indexOf()`.

import type { GridSize, Square } from "@fz/core/grid";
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

/** Returns a tray with no fuzzball in it, for a game to fill in place. */
export function emptyTray(): (Cell | null)[] {
  return Array.from({ length: COLUMNS * ROWS }, () => null);
}
