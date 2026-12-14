import { itemAt } from "@fz/core/records";
import { joinArrivals } from "../crowd/deal";
import { PINNED_TIMING, type Timing } from "../timing";
import type { Game } from "./game";

/** How many rows a level takes. */
export const ROWS_PER_LEVEL = 10;

/** Returns the level a count of cleared rows has reached, from 1. */
export function levelFor(rows: number): number {
  return 1 + Math.floor(rows / ROWS_PER_LEVEL);
}

/** Sets the level a game's cleared rows have reached, and has the shapes it brings join the crowd. */
export function levelUp(game: Game): void {
  const levelBefore = game.level;
  game.level = levelFor(game.rows);
  joinArrivals(game, levelBefore);
}

/**
 * Returns how long the clump takes to fall a row by itself at a level, as a
 * timing's fall table has it, the pinned one's unless given: past its last
 * level, as at the last.
 */
export function fallMsAt(
  level: number,
  { fallMsByLevel }: Timing = PINNED_TIMING,
): number {
  return itemAt(fallMsByLevel, Math.min(level, fallMsByLevel.length) - 1);
}
