import type { Moving } from "../field/moving";
import type { SleeperKind } from "../flocks/kinds";

/**
 * Describes a sleeper that has rolled out of the flock and falls to the rug,
 * along a way settled as it rolled out.
 *
 * It falls in the step it rolls out in too, its last place then the one it
 * had in the flock before that step, so it is drawn on without a jump.
 */
export interface Tumbler extends Moving {
  /** The id it had as a sleeper of the flock. */
  readonly id: number;
  /** Its kind, which is any of them, as a flock's last few all roll out. */
  readonly kind: SleeperKind;
  /** Where it left the flock across, in widths. */
  readonly fromX: number;
  /** The height it left the flock at. */
  readonly fromY: number;
  /** Where on the rug it comes down, in widths, which is where you were as it rolled out. */
  readonly toX: number;
  /** How many steps its fall takes, a whole number from 1, set as it rolls out from its height, its wave and the pace. */
  readonly fallSteps: number;
  /** How many steps it has fallen, up to {@link fallSteps}. */
  steps: number;
  /** The side its fall swings to: left (-1) or right (1). */
  readonly side: -1 | 1;
}
