/** Describes the numbers a finger on the board is read by (C9). */
export interface TouchFeel {
  /** How far a finger may travel and still tap, in CSS pixels. */
  readonly tapTravelCss: number;
  /** How long a finger may stay down and still tap, in milliseconds. */
  readonly tapMs: number;
}

/**
 * The numbers a finger on the board is read by.
 *
 * Stand-in (V4): a tap that may not travel and may not stay down.
 */
export const TOUCH_FEEL: TouchFeel = { tapTravelCss: 0, tapMs: 0 };
