import { clamp, easeOutCubic, lerp } from "@fz/core/math";
import type { Sleeper } from "../../rules/flock/flock";
import { yawnTellSteps } from "../../rules/hazards/yawns";
import { STEP_MS } from "../../rules/stepper";
import { type Face, SLEEPER_FURS } from "../art/frame_names";
import type { Feel } from "../feel";
import { breathOf } from "./breath";
import { type Moment, countedDown, countedUp } from "./moment";
import { type Pose, standAt } from "./pose";
import { swungAt } from "./swing";

/**
 * Poses a sleeper of the flock in its place: asleep and breathing, or
 * stretching before it yawns, rocking before it rolls out, one eye open once
 * a spark has made it stir, or wide-eyed as static is on its way to it.
 *
 * Once the game is over it leaves off all but its breath, and settles where
 * the flock landed.
 */
export function poseSleeper(
  pose: Pose,
  sleeper: Readonly<Sleeper>,
  moment: Moment,
): void {
  const { feel, share, settled } = moment;
  const { id, kind, x, y, lastX, lastY } = sleeper;
  standAt(pose, lerp(lastX, x, share), lerp(lastY, y, share));
  if (kind === "sinker") pose.y -= feel.sinkerHangs;
  pose.y -= feel.settleDrop * settled;
  const stretched = stretchOf(sleeper, moment);
  const wide = lerp(feel.asleepWide, feel.stretchWide, stretched);
  const tall = lerp(feel.asleepTall, feel.stretchTall, stretched);
  const breath = (1 - stretched) * breathOf(id, moment);
  pose.wide = lerp(wide, feel.sagWide, settled) - breath;
  pose.tall = lerp(tall, feel.sagTall, settled) + breath;
  pose.turnDegrees = (1 - settled) * rockOf(sleeper, moment);
  if (settled === 0) {
    pose.face = faceOf(sleeper);
    pose.lift = liftOf(sleeper, feel);
  }
}

/** Returns the face a sleeper of the flock wears. */
function faceOf(sleeper: Readonly<Sleeper>): Face {
  if (isStruck(sleeper)) return "woken";
  if (sleeper.stirring) return "peeking";
  return sleeper.stretching ? "squeezed" : "asleep";
}

/** Returns how far a sleeper's fur stands. */
function liftOf(sleeper: Readonly<Sleeper>, { struckLift }: Feel): number {
  if (isStruck(sleeper)) return struckLift;
  return sleeper.stirring ? SLEEPER_FURS.raised : SLEEPER_FURS.rest;
}

/** Returns how far a yawner has stretched, from 0 at rest to 1 as its yawn goes: fast, then slowing, all through its tell. */
function stretchOf(sleeper: Readonly<Sleeper>, moment: Moment): number {
  const { stretching, yawnIn } = sleeper;
  if (!stretching) return 0;
  const left = isStruck(sleeper) ? yawnIn : countedDown(yawnIn, moment);
  return easeOutCubic(clamp(1 - left / yawnTellSteps(moment.tuning), 0, 1));
}

/** Returns how far a sleeper is rocked, in degrees clockwise, or 0 while it doesn't rock. */
function rockOf(sleeper: Readonly<Sleeper>, moment: Moment): number {
  const { rocking } = sleeper;
  if (rocking < 0) return 0;
  const steps = isStruck(sleeper) ? rocking : countedUp(rocking, moment);
  return rockedIn(steps, moment.feel);
}

/** Returns how far a sleeper is rocked, in degrees clockwise, so many steps after it started to. */
export function rockedIn(steps: number, { rockDegrees, rockMs }: Feel): number {
  return rockDegrees * swungAt(steps * STEP_MS, rockMs);
}

/** Returns whether a jolt's static is on its way to a sleeper, when its yawn's count and its rock's stand still. */
function isStruck({ staticIn }: Readonly<Sleeper>): boolean {
  return staticIn >= 0;
}
