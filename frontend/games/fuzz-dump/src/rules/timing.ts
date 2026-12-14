/**
 * Describes every number the beats and the clock read (C9), each in steps,
 * which are milliseconds.
 */
export interface Timing {
  /** The most steps one frame takes, however long it was, so a stall slows the game rather than leaping it on. */
  readonly maxStepsPerFrame: number;
  /** How long the clump takes to fall a row by itself at each level, from level 1. */
  readonly fallMsByLevel: readonly number[];
}

/**
 * The numbers the beats and the clock read.
 *
 * Stand-in (R1): a frame of up to a tenth of a second, and no fall time at
 * any level.
 */
export const PINNED_TIMING: Timing = {
  maxStepsPerFrame: 100,
  fallMsByLevel: [],
};
