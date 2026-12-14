import { createStepper } from "@fz/core/clock";
import { PINNED_TIMING } from "../timing";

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

/** The rules' steps, 1 ms long, at most `PINNED_TIMING.maxStepsPerFrame` a frame. */
const PLAY_STEPS = createStepper(1, PINNED_TIMING.maxStepsPerFrame);

/** Returns a clock of the rules' steps, with no time under way. */
export const createPlayClock = PLAY_STEPS.createClock;
