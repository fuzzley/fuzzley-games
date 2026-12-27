import type { Moving } from "../field/moving";
import type { Sway } from "../flocks/flocks";
import type { SleeperKind } from "../flocks/kinds";

/** Describes a place in a flock, which its sleeper may have left. */
export interface FlockPlace {
  /** Its column, a whole number from 0 at the left. */
  readonly column: number;
  /** Its row, a whole number from 0 at the bottom. */
  readonly row: number;
}

/**
 * Describes a sleeper of the flock.
 *
 * The flock's coming in, sway and sink write its place each step, and it is
 * laid out with no way between its last place and its place.
 */
export interface Sleeper extends FlockPlace, Moving {
  /** Tells it from every other sleeper of the game, a whole number from 1, by which its looks are drawn. */
  readonly id: number;
  readonly kind: SleeperKind;
  /** How many more sparks it takes to wake, a whole number from 1, one less at each that reaches it. */
  sparks: number;
  /** Whether a spark has reached it and it sleeps on, which it then does until it wakes. */
  stirring: boolean;
  /** A yawner's steps until its next yawn goes, counted down once the flock has come in; every kind draws one as it comes. */
  yawnIn: number;
  /** Whether it is a yawner stretching, the tuning's `yawnTellMs` before its yawn, which then always goes unless it leaves the flock first. */
  stretching: boolean;
  /** How many steps it has rocked before it rolls out, or -1 while it doesn't rock. */
  rocking: number;
  /** The steps until a jolt's static reaches it, which wakes it, or -1 with none on its way, counted down from the step that fires the jolt. Until then its yawn and its rock stand as they were, a stretch still a yawn promised, and a spark that meets it is spent. */
  staticIn: number;
  /** Where the static on its way sets out from: the place of the sleeper that passes it on, or null for you, and for none on its way. */
  staticFrom: FlockPlace | null;
}

/** Describes the flock a wave brought, until its last sleeper and tumbler are gone. */
export interface Flock {
  /** What the player reads as it comes. */
  readonly name: string;
  readonly sway: Sway;
  /** How far a row sways to each side of the sky's middle, in widths. */
  readonly swayWidth: number;
  /** How many steps a row takes to sway there and back, set as it comes from its plan and the pace. */
  readonly swaySteps: number;
  /** How many places wide it was laid out, by which it is centered, whoever has left it. */
  readonly columns: number;
  /** The height of its bottom row's middle, in widths, whoever is left in the row, which each step lowers. */
  y: number;
  /** How many steps it has been on the field, which its sway is told by. */
  steps: number;
  /** Whether it is still coming in, when it sways but no one yawns, rocks or lands. */
  coming: boolean;
  /** Whether it was said to be low, which it is once. */
  low: boolean;
  /** How fast it sinks, in widths a second, before its sinkers speed it, set as it comes from its wave, the sparks it needs and the pace. */
  readonly sinkSpeed: number;
  /** The steps until its next tumbler starts to rock, counted down once it has come in, and past 0 while it has no tumbler. */
  tumbleIn: number;
  /** The steps until the next of its last few starts to rock, whatever its kind: 0 as it comes, counted down once it has come in with no more than those left and no static is on its way to any, and past 0 once each of them rocks or is gone. */
  lastIn: number;
  /** Those still asleep in it, in the order its plan writes them, top row first and each from the left, which settles whom a spark or a turn takes first. */
  readonly sleepers: Sleeper[];
}
