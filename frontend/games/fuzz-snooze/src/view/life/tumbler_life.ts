import { lerp } from "@fz/core/math";
import type { Tumbler } from "../../rules/hazards/tumblers";
import { STEP_MS } from "../../rules/stepper";
import type { Feel } from "../feel";
import { type Moment, countedUp } from "./moment";
import { type Pose, standAt } from "./pose";

/**
 * Poses a sleeper as it falls: asleep, turning to the side it swings to and
 * upright again as it lands. It curls up on the way, from as it lay in the
 * flock to round, so it leaves its place there without a jump.
 */
export function poseTumbler(
  pose: Pose,
  tumbler: Readonly<Tumbler>,
  moment: Moment,
): void {
  const { kind, x, y, lastX, lastY, steps, fallSteps, side } = tumbler;
  const { share, feel } = moment;
  standAt(pose, lerp(lastX, x, share), lerp(lastY, y, share));
  const fallen = countedUp(steps, moment) / fallSteps;
  if (kind === "sinker") pose.y -= feel.sinkerHangs * (1 - fallen);
  pose.wide = lerp(feel.asleepWide, 1, fallen);
  pose.tall = lerp(feel.asleepTall, 1, fallen);
  pose.turnDegrees = side * 360 * turnsIn(fallSteps, feel) * fallen;
}

/** Returns how many times a tumbler turns right round as it falls: a whole number, so it lands upright, and none where its fall is too short for one. */
function turnsIn(fallSteps: number, { tumbleTurnMs }: Feel): number {
  return Math.round((fallSteps * STEP_MS) / tumbleTurnMs);
}
