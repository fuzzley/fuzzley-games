/** Every way to play by touch, as the settings name them: swipe, tap a column, or the shell's buttons. */
export const TOUCH_WAYS = [
  "swipe",
  "tap",
  "buttons",
] as const satisfies readonly string[];

/** A way to play by touch, such as "swipe". */
export type TouchWay = (typeof TOUCH_WAYS)[number];

/** Describes the numbers a finger on the board is read by (C9). */
export interface TouchFeel {
  /**
   * How far a finger travels along its longer axis, in CSS pixels, before
   * it no longer taps; the way it has gone by then decides the drag.
   */
  readonly tapTravelCss: number;
  /** How long a finger stays down, in milliseconds, before it no longer taps. */
  readonly tapMs: number;
  /** How far a finger drags across, in squares, to move the clump a column. */
  readonly columnSquares: number;
  /** How far a finger flicks down, in squares, at least, to drop the clump. */
  readonly flickSquares: number;
  /** How long a flick may take to travel that far, in milliseconds, at most. */
  readonly flickMs: number;
  /** How far a finger swipes up, in squares, to tuck the clump into the pocket. */
  readonly pocketSquares: number;
}

/** The numbers a finger on the board is read by (C10), which its spec pins. */
export const TOUCH_FEEL: TouchFeel = {
  tapTravelCss: 10,
  tapMs: 250,
  columnSquares: 1,
  flickSquares: 2,
  flickMs: 160,
  pocketSquares: 1.5,
};
