/** Describes what the player does, as one frame hands it to the field. */
export interface Steer {
  /** The way a key or a button held slides you: left (-1), right (1) or neither (0). */
  readonly way: -1 | 0 | 1;
  /** The place a finger, or a tap of a key or a slide button, slides you to, in widths from the sky's left edge, which may lie off the sky or past a napper, or null for none; a way held wins over it. */
  readonly to: number | null;
  /** Whether the player holds sparks, or asked for one in passing: by a key, by a button on the screen, or by any finger on the canvas. */
  readonly sparks: boolean;
  /** Whether sparks fly by themselves, as Always spark has it, which asks for nothing and so never ends the field's wait. */
  readonly alwaysSpark: boolean;
  /** Whether Jolt was pressed since the last frame. */
  readonly jolt: boolean;
}

/** Holds a frame's steering on the field, written over by the next frame's. */
export type MutableSteer = { -readonly [Key in keyof Steer]: Steer[Key] };

/** The steering of a player who does nothing. */
export const STILL: Steer = {
  way: 0,
  to: null,
  sparks: false,
  alwaysSpark: false,
  jolt: false,
};

/** Returns whether the player asks for anything, which ends the field's wait. */
export function asksForSomething(steer: Readonly<Steer>): boolean {
  return steer.way !== 0 || steer.to !== null || steer.sparks || steer.jolt;
}
