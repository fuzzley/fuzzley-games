import type { Napper } from "../../rules/hazards/rug";
import { RUG_MIDDLE } from "../../rules/field/sky";
import { stepsIn } from "../../rules/stepper";
import { breathOf } from "./breath";
import type { Moment } from "./moment";
import { type Pose, standAt } from "./pose";

/**
 * Poses a napper, asleep on the rug where it came down: sagging and
 * breathing, and leaning away from you with its fur rising the nearer your
 * push has brought it to waking, until the game is over and it comes to rest.
 */
export function poseNapper(
  pose: Pose,
  { id, x, pushed }: Readonly<Napper>,
  yourX: number,
  moment: Moment,
): void {
  const { feel, tuning, settled } = moment;
  standAt(pose, x, RUG_MIDDLE - feel.napperHangs);
  const breath = breathOf(id, moment);
  pose.wide = feel.sagWide - breath;
  pose.tall = feel.sagTall + breath;
  const near = (1 - settled) * Math.min(1, pushed / stepsIn(tuning.pushMs));
  pose.turnDegrees = Math.sign(x - yourX) * feel.napperLeanDegrees * near;
  pose.lift = feel.napperLift * near;
}
