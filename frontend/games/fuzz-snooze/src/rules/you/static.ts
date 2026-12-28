import type { Field, FieldView } from "../field/field";
import { STEP_S, stepsIn } from "../stepper";
import type { Tuning } from "../tuning";
import { middleOf } from "./you";

/** Returns how many steps of sliding fill your static. */
export function fullStatic(tuning: Tuning): number {
  return stepsIn(tuning.staticMs);
}

/** Returns whether your static is full, for a jolt to spend. */
export function isStaticFull({
  you,
  tuning,
}: Pick<FieldView, "you" | "tuning">): boolean {
  return you.static >= fullStatic(tuning);
}

/** Returns how full your static is, from 0 to 1: 1 too where a tuning set in play has left you more than now fills it. */
export function staticShare({
  you,
  tuning,
}: Pick<FieldView, "you" | "tuning">): number {
  return Math.min(1, you.static / fullStatic(tuning));
}

/** Builds your static by a step, if you slid far enough in it and weren't drowsy, and says so as it fills. */
export function buildStatic(field: Field, isDrowsy: boolean): void {
  const { you, tuning } = field;
  const slid = Math.abs(you.x - you.lastX);
  const least = tuning.staticSlideShare * tuning.slideSpeed * STEP_S;
  if (isDrowsy || slid <= least || isStaticFull(field)) return;
  you.static += 1;
  if (isStaticFull(field)) field.events.addYou("ready", middleOf(you));
}
