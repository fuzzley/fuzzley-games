import type { SleeperKind } from "../flocks/kinds";

/** Describes a sleeper on the rug, where it came down and sleeps on in your way until it wakes. */
export interface Napper {
  /** The id it had as a sleeper of the flock. */
  readonly id: number;
  readonly kind: SleeperKind;
  /** Where its middle is across, in widths from the sky's left edge: at least a width from you and from every other napper. */
  readonly x: number;
  /** How many steps you have pushed it, which wakes it once they come to the tuning's `pushMs`, one fewer each step no one is pushed. */
  pushed: number;
}
