import { itemAt } from "@fz/core/records";
import { PINNED_TIMING } from "../timing";

/** How many rows a level takes. */
export const ROWS_PER_LEVEL = 10;

/** Returns the level a count of cleared rows has reached, from 1. */
export function levelFor(rows: number): number {
  return 1 + Math.floor(rows / ROWS_PER_LEVEL);
}

/** Returns how long the clump takes to fall a row by itself at a level, which stops speeding up at the last level of the fall table. */
export function fallMsAt(level: number): number {
  const { fallMsByLevel } = PINNED_TIMING;
  return itemAt(fallMsByLevel, Math.min(level, fallMsByLevel.length) - 1);
}
