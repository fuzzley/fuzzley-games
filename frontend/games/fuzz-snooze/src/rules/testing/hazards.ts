import { standingAt } from "../field/moving";
import type { Tumbler } from "../hazards/tumblers";
import type { Yawn } from "../hazards/yawns";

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

/** Returns a yawn that has drifted down low enough to reach whoever is there. */
export function yawnLowAt(x: number): Yawn {
  return { ...standingAt({ x, y: 0.9 }), fromX: x, steps: 0 };
}
