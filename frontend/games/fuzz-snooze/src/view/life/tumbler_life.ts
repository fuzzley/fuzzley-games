import { lerp } from "@fz/core/math";
import { type Tumbler, tumbleTellSteps } from "../../rules/hazards/tumblers";
import { STEP_MS } from "../../rules/stepper";
import type { Feel } from "../feel";
import { rockedIn } from "./flock_life";
import { type Moment, countedUp } from "./moment";
import { type Pose, standAt } from "./pose";

/**
 * Poses a sleeper as it falls: asleep, turning to the side it swings to and
 * upright again as it lands.
 *
 * It sets out as it lay in the flock and as far over as it had rocked, and
 * curls up round on the way. Its breath, a stretch, and the open eye and the
 * raised fur of one that a spark had made stir end at once.
 */
export function poseTumbler(
  pose: Pose,
  tumbler: Readonly<Tumbler>,
  moment: Moment,
): void {
  const { kind, x, y, lastX, lastY, steps, fallSteps, side } = tumbler;
  const { share, feel, tuning } = moment;
  standAt(pose, lerp(lastX, x, share), lerp(lastY, y, share));
  const fallen = countedUp(steps, moment) / fallSteps;
  if (kind === "sinker") pose.y -= feel.sinkerHangs * (1 - fallen);
  pose.wide = lerp(feel.asleepWide, 1, fallen);
  pose.tall = lerp(feel.asleepTall, 1, fallen);
  // The step it rolls out in is the first of its fall, not one more of rocking.
  const rocked = rockedIn(tumbleTellSteps(tuning) - 1, feel);
  pose.turnDegrees = lerp(
    rocked,
    side * 360 * turnsIn(fallSteps, feel),
    fallen,
  );
}

/** Returns how many times a tumbler turns right round as it falls: a whole number, so it lands upright, and none where its fall is too short for one. */
function turnsIn(fallSteps: number, { tumbleTurnMs }: Feel): number {
  return Math.round((fallSteps * STEP_MS) / tumbleTurnMs);
}
