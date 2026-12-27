import type { Moving, Place } from "../field/moving";
import { RUG_HEIGHT, RUG_MIDDLE } from "../field/sky";

/**
 * Describes you, on the rug, your middle always at its middle's height.
 *
 * Every time is in whole steps, and each step counts it down or up.
 */
export interface You {
  /** Where your middle is across, in widths from the sky's left edge: half a width from each wall at the nearest, and a width from each napper. */
  x: number;
  /** Your `x` before the last step, so how far you slid in it, and which way, is the two's difference. */
  lastX: number;
  /** The steps you are drowsy for yet, or 0. */
  drowsy: number;
  /** The steps you are wide awake for yet after you were drowsy, when nothing makes you drowsy, or 0. */
  wide: number;
  /** Your static, as the steps of sliding that built it, a whole number from 0 to as many as the tuning's `staticMs` spans, when it is full: one more each step you slide far enough and aren't drowsy, the tuning's `drowsyLoss` less, rounded, as you turn drowsy, and 0 once a jolt spends it. */
  static: number;
  /** The steps until you may send up another spark, or 0. */
  sparkIn: number;
  /** The way you pushed against a napper in the last step: left (-1), right (1) or not at all (0). */
  pushing: -1 | 0 | 1;
}

/**
 * Describes a spark you sent up, which climbs straight from the rug's top
 * until it meets something or is gone over the sky.
 *
 * It climbs in the step that sends it up too, its last place then where it
 * set out. Its `x` never changes.
 */
export type Spark = Moving;

/** Returns where your middle is on the sky. */
export function middleOf({ x }: Readonly<You>): Place {
  return { x, y: RUG_MIDDLE };
}

/** Returns the rug's top over you, where your sparks and your jolt leave you. */
export function topOf({ x }: Readonly<You>): Place {
  return { x, y: RUG_HEIGHT };
}
