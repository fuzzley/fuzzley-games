import type { Step } from "../../rules/play/steps";

declare const PLAY_MS: unique symbol;

/**
 * Describes a time in milliseconds of play since the game began, which
 * pause stops: the view's and the scene's clock.
 *
 * A rules' step is one millisecond, but the two are types apart, so one is
 * never taken for the other unawares.
 */
export type PlayMs = number & { readonly [PLAY_MS]: true };

/** Returns a number of milliseconds of play as a time of play. */
export function playMsOf(ms: number): PlayMs {
  return ms as PlayMs;
}

/** Returns the moment of play a rules' step falls at. */
export function playMsAtStep(step: Step): PlayMs {
  return playMsOf(step);
}
