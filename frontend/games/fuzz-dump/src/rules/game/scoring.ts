// What the game gives for rows: points, multiplied by the level and by a
// wave's place in its chain, and static for the meter, which a shake spends
// whole.

import { clamp } from "@fz/core/math";
import { itemAt } from "@fz/core/records";
import type { Round } from "../tray/falls";
import type { Wave } from "./records";

/** The points for 1, 2, 3 and 4 rows clearing at once, before the level and the chain multiply them. */
export const ROW_POINTS = [100, 300, 600, 1000] as const;

/** The static for 1, 2, 3 and 4 rows clearing at once. */
export const ROW_STATIC = [1, 3, 5, 8] as const;

/** The static a wave adds besides its rows' where it is the second of a chain or later. */
export const CHAIN_STATIC = 2;

/** The static a shake costs, which is all the meter holds. */
export const SHAKE_COST = 12;

/** The points for each row a shake clears, before the level multiplies them. */
export const SHAKE_ROW_POINTS = 50;

/** The points for each row the player drops a clump. */
export const DROP_POINTS = 1;

/**
 * Returns a round of rows as a wave of a chain, with what it scores at a
 * level and the static it adds, by its place in the chain, from 1.
 *
 * More than 4 rows at once score as 4.
 */
export function scoredWave(round: Round, level: number, chain: number): Wave {
  const counted = Math.min(round.rows.length, ROW_POINTS.length) - 1;
  return {
    ...round,
    score: itemAt(ROW_POINTS, counted) * level * chain,
    static: itemAt(ROW_STATIC, counted) + (chain > 1 ? CHAIN_STATIC : 0),
  };
}

/** Returns the static in the meter once some is added, the meter holding no more than a shake costs. */
export function withStatic(meter: number, added: number): number {
  return Math.min(SHAKE_COST, meter + added);
}

/** Returns how full a meter holding some static is, from 0 to 1, as the rails and the Shake button fill. */
export function meterShare(meter: number): number {
  return clamp(meter / SHAKE_COST, 0, 1);
}

/** Returns whether a meter holding some static is full, so the pile may be shaken. */
export function isMeterFull(meter: number): boolean {
  return meter >= SHAKE_COST;
}
