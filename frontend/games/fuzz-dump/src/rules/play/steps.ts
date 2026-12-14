import { type Clock, createClock } from "@fz/core/clock";
import type { Timing } from "../timing";

declare const STEP: unique symbol;

/**
 * Describes a time in the rules' steps, from when the game began.
 *
 * A step is one millisecond, but a time in steps is a type of its own, so
 * it is never mixed unawares with a time in milliseconds.
 */
export type Step = number & { readonly [STEP]: true };

/** Returns a whole number of steps as a time in steps. */
export function stepOf(steps: number): Step {
  return steps as Step;
}

/** Returns a clock of the rules' steps, 1 ms long, at most a timing's `maxStepsPerFrame` a frame, with no time under way. */
export function createPlayClock({ maxStepsPerFrame }: Timing): Clock {
  return createClock(1, maxStepsPerFrame);
}
