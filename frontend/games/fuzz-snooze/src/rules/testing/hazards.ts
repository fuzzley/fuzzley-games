import { standingAt } from "../field/moving";
import type { Tumbler } from "../hazards/tumblers";

/** Returns a tumbler that comes down at a place on the rug in its next step. */
export function landingAt(toX: number): Tumbler {
  return {
    ...standingAt({ x: toX, y: 0.6 }),
    id: 99,
    kind: "tumbler",
    fromX: toX,
    fromY: 0.6,
    toX,
    fallSteps: 1,
    steps: 0,
    side: 1,
  };
}
