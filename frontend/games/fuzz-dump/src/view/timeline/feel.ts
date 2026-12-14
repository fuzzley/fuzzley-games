import type { BlinkTiming } from "@fz/core/motion";

/** Describes the numbers of the view's feel (C9): how the fuzzballs and the board move and live. */
export interface Feel {
  /** How long each fuzzball's blink lasts, and how far apart they come. */
  readonly blink: BlinkTiming;
}

/**
 * The numbers of the view's feel, as the design pins them.
 *
 * Stand-in (V2): a blink a second that lasts no time, so none shows.
 */
export const PINNED_FEEL: Feel = {
  blink: { blinkMs: 0, blinkLeastMs: 1000, blinkMostMs: 1000 },
};
