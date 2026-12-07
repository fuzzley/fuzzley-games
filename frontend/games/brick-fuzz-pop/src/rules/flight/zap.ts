// Zap and blast raycasting and queue ordering for a flight: finds the wall
// cells in play a zap pattern reaches from its origin cell, sorted ascending
// by cell, and keeps queued zaps ordered by moment then by cell.

import {
  brickAt,
  cellAt,
  columnOf,
  fieldRowOf,
} from "@fz/brick-wall/rules/grid";
import type { Wall } from "../wall/wall";
import type { BreakCause, ZapPattern } from "./events";

/** Describes a zap or a blast waiting to land. */
export interface Zap {
  readonly at: number;
  readonly cell: number;
  readonly pattern: ZapPattern;
  readonly hits: number;
  readonly reach: number;
}

/** The ways a zap's pattern reaches out from its cell, a cell at a time, a blast's but reaching every cell around it. */
const RAYS: Readonly<
  Record<Exclude<ZapPattern, "blast">, readonly (readonly [number, number])[]>
> = {
  row: [
    [-1, 0],
    [1, 0],
  ],
  column: [
    [0, -1],
    [0, 1],
  ],
  cross: [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ],
  x: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
};

/** Returns the break cause a zap pattern strikes with: `"blast"` for a bomb, `"zap"` otherwise. */
export function zapCause(pattern: ZapPattern): BreakCause {
  return pattern === "blast" ? "blast" : "zap";
}

/** Queues a zap or blast, keeping the queue ordered by moment, then by wall cell. */
export function queueZap(zaps: Zap[], zap: Zap): void {
  zaps.push(zap);
  zaps.sort((a, b) => a.at - b.at || a.cell - b.cell);
}

/**
 * Returns the wall cells in play a zap's pattern reaches from a cell, sorted
 * ascending by cell, `reach` cells each way at most: its row's, its column's,
 * both, its diagonals', or every cell around it for a blast.
 */
export function zapReaches(
  wall: Wall,
  depth: number,
  cell: number,
  pattern: ZapPattern,
  reach: number,
): number[] {
  const column = columnOf(cell);
  const row = fieldRowOf(wall, cell);
  const cells: number[] = [];
  if (pattern === "blast") {
    for (let up = -reach; up <= reach; up++) {
      for (let across = -reach; across <= reach; across++) {
        if (across !== 0 || up !== 0) {
          reachTo(wall, depth, column + across, row + up, cells);
        }
      }
    }
  } else {
    for (const [across, up] of RAYS[pattern]) {
      for (let step = 1; step <= reach; step++) {
        reachTo(wall, depth, column + across * step, row + up * step, cells);
      }
    }
  }
  return cells.sort((a, b) => a - b);
}

/** Adds a field cell's wall cell to a zap's reached list if a brick in play stands in it. */
function reachTo(
  wall: Wall,
  depth: number,
  column: number,
  row: number,
  cells: number[],
): void {
  if (brickAt(wall, depth, column, row) !== null) {
    cells.push(cellAt(wall, column, row));
  }
}
