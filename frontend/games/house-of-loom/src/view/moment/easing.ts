// The sketch's easings: how far through its way a key has moved its number
// a share through its time, as the design's motion.mjs moves each, its in,
// out and in-and-out curves cubic; and how high a hop lifts, as its hops
// rise and fall.

import { easeOutCubic } from "@fz/core/math";
import { wobbleAt, settleAt } from "@fz/core/motion";
import type { Easing } from "./moment";

/** How many times the sketch's wobble() swings over its time where it is not told. */
export const WOBBLE_SWINGS = 1.5;

/** How many times the sketch's settle() swings past its end and back over its time where it is not told. */
export const SETTLE_SWINGS = 1.25;

/** How many times a clinger's wobble swings as it sticks, as the sketch's cling() tells its wobble(). */
export const CLING_WOBBLE_SWINGS = 2;

/** How far through each easing a key has moved its number, a share through its time. */
const EASE: Readonly<Record<Easing, (done: number) => number>> = {
  linear: (done) => done,
  out: easeOutCubic,
  in: (done) => done ** 3,
  inOut: (done) => (done < 0.5 ? 4 * done ** 3 : 1 - (-2 * done + 2) ** 3 / 2),
  bump: (done) => Math.sin(Math.PI * done),
  wobble: (done) => wobbleAt(done, WOBBLE_SWINGS),
  settle: (done) => settleAt(done, SETTLE_SWINGS),
  wobbleTwice: (done) => wobbleAt(done, CLING_WOBBLE_SWINGS),
};

/** Returns how far through its way an easing has moved a number a share through its time, from 0 to 1. */
export function eased(easing: Easing, done: number): number {
  return EASE[easing](done);
}

/** Returns how high a hop has lifted something a share through its time, as the sketch's hops rise: up to `high` halfway, and down again. */
export function hopArc(done: number, high: number): number {
  return high * 4 * done * (1 - done);
}
