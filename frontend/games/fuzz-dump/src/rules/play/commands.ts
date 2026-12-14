/** Every way the player may hold the clump going: left, right or down. */
export const HELD_WAYS = [
  "left",
  "right",
  "down",
] as const satisfies readonly string[];

/** A way the player may hold the clump going, such as "down". */
export type HeldWay = (typeof HELD_WAYS)[number];

/** A command the field keeps while the pile is busy, to do once it is at rest: a Drop or a Shake (C4). */
export type KeptCommand = Extract<Command["type"], "drop" | "shake">;

/**
 * Describes what the player asks of the game in play, from a key, a swipe,
 * a tap on a column, a button or the Relaxed setting.
 *
 * While the pile is busy after a rest, moves, turns and the pocket work,
 * Move down waits, and Drop and Shake are kept for when it is at rest (C4).
 */
export type Command =
  /** Starts or stops holding the clump going one way, which moves it on while held. */
  | { readonly type: "hold" | "letGo"; readonly way: HeldWay }
  /** Moves the clump a column left (-1) or right (1). */
  | { readonly type: "move"; readonly by: -1 | 1 }
  /**
   * Moves the clump toward a column, from 0 at the left wall, as a tap on it
   * asks, or drops it where the column is one of the clump's own (C10).
   */
  | { readonly type: "moveTo"; readonly column: number }
  /** Turns the clump a quarter clockwise (1) or back (-1). */
  | { readonly type: "turn"; readonly way: 1 | -1 }
  /** Drops the clump as far as it goes, tucks it into the pocket, or shakes the pile. */
  | { readonly type: "drop" | "pocket" | "shake" }
  /**
   * Turns Relaxed on or off, as the setting changes, which marks the game
   * relaxed for good once on (C14).
   *
   * Like every command, it is taken at the next frame's first step, so hand
   * it on as a game starts and at each change, even while the game is paused.
   */
  | { readonly type: "relax"; readonly on: boolean };
