import { rowsOf, squareOf } from "@fz/core/grid";
import { itemAt } from "@fz/core/records";
import { heights, isNearRim } from "../../rules/tray/pile";
import { COLUMNS, ROWS, TRAY_GRID, type Tray } from "../../rules/tray/tray";
import type { LifeFeel } from "./life_feel";

/** Describes what the fuzzballs at rest see of the pile. */
export interface PileSight {
  /** The gap of each row 1 short of full, by its row from the top: the column of its one empty square. */
  readonly gaps: ReadonlyMap<number, number>;
  /** The lowest row that worries, the pile standing near the rim, or null where it doesn't. */
  readonly worriedTo: number | null;
}

/**
 * Returns what the fuzzballs at rest see of the pile: each row's gap where
 * it is 1 short, and, where the pile stands near the rim as the rules have
 * it, the lowest of the top rows that worry.
 */
export function sightOf(tray: Tray, life: LifeFeel): PileSight {
  const gaps = new Map<number, number>();
  rowsOf(TRAY_GRID).forEach((row, y) => {
    const empty = row.filter((place) => itemAt(tray, place) === null);
    if (empty.length === 1) gaps.set(y, squareOf(itemAt(empty, 0), COLUMNS).x);
  });
  const top = ROWS - Math.max(...heights(tray));
  return {
    gaps,
    worriedTo: isNearRim(tray) ? top + life.worriedRows - 1 : null,
  };
}
