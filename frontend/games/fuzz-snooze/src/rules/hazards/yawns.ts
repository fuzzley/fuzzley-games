import type { Moving } from "../field/moving";
import { stepsIn } from "../stepper";
import type { Tuning } from "../tuning";

/**
 * Describes a yawn drifting down, swaying about where it set out.
 *
 * It drifts in the step it sets out in too, its last place then where it set
 * out.
 */
export interface Yawn extends Moving {
  /** Where it set out across, in widths, which it sways about. */
  readonly fromX: number;
  /** How many steps it has drifted, which its sway is told by. */
  steps: number;
}

/** Returns how many steps a yawner stretches for before its yawn goes, at the pace. */
export function yawnTellSteps({ yawnTellMs, pace }: Tuning): number {
  return stepsIn(yawnTellMs / pace);
}
