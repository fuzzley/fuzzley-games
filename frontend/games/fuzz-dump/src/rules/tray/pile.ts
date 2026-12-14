// What the pile's shape says: which of its rows are full, how many holes it
// holds, how high each column stands, and whether it nears the rim.

import { columnsOf, rowsOf } from "@fz/core/grid";
import { itemAt } from "@fz/core/records";
import { ROWS, SKY_ROWS, TRAY_GRID, type Tray } from "./tray";

/** How many rows under the rim the pile may reach into before it is near the rim. */
export const NEAR_RIM_ROWS = 3;

/** Returns the rows with a fuzzball in every square, top first. */
export function fullRows(tray: Tray): readonly number[] {
  return rowsOf(TRAY_GRID).flatMap((row, y) =>
    row.every((place) => itemAt(tray, place) !== null) ? [y] : [],
  );
}

/** Returns how many empty squares have a fuzzball somewhere above them. */
export function holes(tray: Tray): number {
  let count = 0;
  for (const column of columnsOf(TRAY_GRID)) {
    let roofed = false;
    for (const place of column) {
      if (itemAt(tray, place) !== null) {
        roofed = true;
      } else if (roofed) {
        count += 1;
      }
    }
  }
  return count;
}

/** Returns each column's height, from the left wall: the rows from its highest fuzzball down to the floor, holes and all, or 0 for an empty one. */
export function heights(tray: Tray): readonly number[] {
  return columnsOf(TRAY_GRID).map((column) => {
    const top = column.findIndex((place) => itemAt(tray, place) !== null);
    return top < 0 ? 0 : ROWS - top;
  });
}

/** Returns whether the pile stands within `NEAR_RIM_ROWS` rows of the rim, or over it. */
export function isNearRim(tray: Tray): boolean {
  const top = rowsOf(TRAY_GRID).findIndex((row) =>
    row.some((place) => itemAt(tray, place) !== null),
  );
  return top >= 0 && top < SKY_ROWS + NEAR_RIM_ROWS;
}
