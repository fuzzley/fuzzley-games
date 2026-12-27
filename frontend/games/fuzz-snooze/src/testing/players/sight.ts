// What a player sees as it looks at the sky: whom a spark can reach, where
// each will be by then, what comes down at it, and where it is clear of that.

import type { Field, FieldView } from "../../rules/field/field";
import { RUG_HEIGHT } from "../../rules/field/sky";
import type { Sleeper } from "../../rules/flock/flock";
import { placeIn } from "../../rules/flock/motion";
import type { Tumbler } from "../../rules/hazards/tumblers";
import type { Yawn } from "../../rules/hazards/yawns";
import { STEP_S } from "../../rules/stepper";
import { roomFor } from "../../rules/you/slide";

/** How near you, across, a yawn or a tumbler must be headed to come at you, in widths. */
const COMES_WITHIN = 1.05;

/** How far to one side of where something comes down a player dodges, in widths. */
const DODGE = 1.4;

/** Describes something that comes down at you. */
export interface Threat {
  /** The yawn or the tumbler, which tells it from every other for as long as it is in the air. */
  readonly thing: Readonly<Yawn> | Readonly<Tumbler>;
  /** Where across it is headed: where a yawn set out, which it sways about, or where a tumbler comes down. */
  readonly x: number;
}

/** Returns the sleepers of the flock with no one under them, whom a spark can reach, in the flock's order. */
export function openSleepers({
  flock,
}: Pick<FieldView, "flock">): readonly Readonly<Sleeper>[] {
  const sleepers = flock?.sleepers ?? [];
  const lowest = new Map<number, number>();
  for (const { column, row } of sleepers) {
    lowest.set(column, Math.min(row, lowest.get(column) ?? row));
  }
  return sleepers.filter(({ column, row }) => lowest.get(column) === row);
}

/** Returns how far across a sleeper of the flock will have swung by the time a spark sent up now has climbed to the height it is at, in widths. */
export function swingOf(
  { flock, tuning }: Pick<Field, "flock" | "tuning">,
  sleeper: Readonly<Sleeper>,
): number {
  if (flock === null) return 0;
  const climbSteps = (sleeper.y - RUG_HEIGHT) / tuning.sparkSpeed / STEP_S;
  const later = { ...flock, steps: flock.steps + climbSteps };
  return placeIn(later, sleeper).x - sleeper.x;
}

/**
 * Returns what comes down at you and is due within a time, the yawns first
 * and each kind in the order it set out.
 *
 * A yawn is due as if it drifted at the speed the tuning gives it, before the
 * waves and the pace change that, so a player misjudges a faster one.
 */
export function threatsTo(
  { you, yawns, tumblers, tuning }: FieldView,
  withinMs: number,
): readonly Threat[] {
  const withinS = withinMs / 1000;
  const comesAt = ({ x }: Threat): boolean =>
    Math.abs(x - you.x) < COMES_WITHIN;
  return [
    ...yawns
      .filter(({ y }) => (y - RUG_HEIGHT) / tuning.yawnSpeed < withinS)
      .map((yawn) => ({ thing: yawn, x: yawn.fromX })),
    ...tumblers
      .filter(({ fallSteps, steps }) => (fallSteps - steps) * STEP_S < withinS)
      .map((tumbler) => ({ thing: tumbler, x: tumbler.toX })),
  ].filter(comesAt);
}

/** Returns where on the rug you are clear of what comes down at a place: to the side with room for you, or the nearer of two, or to the right where neither has any. */
export function clearOf(
  x: number,
  field: Pick<FieldView, "you" | "rug">,
): number {
  const { left, right } = roomFor(field);
  const toLeft = x - DODGE;
  const toRight = x + DODGE;
  if (toLeft < left) return toRight;
  if (toRight > right) return toLeft;
  const { you } = field;
  return Math.abs(toLeft - you.x) < Math.abs(toRight - you.x)
    ? toLeft
    : toRight;
}
