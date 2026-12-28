import { tumblerOf, yawnOf } from "../../testing/field_records";
import type { Tumbler } from "../hazards/tumblers";
import type { Yawn } from "../hazards/yawns";

/** Returns a tumbler that comes down at a place on the rug in its next step. */
export function landingAt(toX: number): Tumbler {
  return tumblerOf({ x: toX, y: 0.6, id: 99, fallSteps: 1, steps: 0 });
}

/** Returns a yawn that has drifted down low enough to reach whoever is there. */
export function yawnLowAt(x: number): Yawn {
  return yawnOf({ x, y: 0.9 });
}
