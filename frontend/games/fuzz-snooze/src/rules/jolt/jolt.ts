import type { Field } from "../field/field";
import { wakeFor } from "../field/points";
import type { Place } from "../field/moving";
import { RUG_MIDDLE } from "../field/sky";
import { takeOut } from "../field/take_out";
import type { SleeperKind } from "../flocks/kinds";
import { stepsIn } from "../stepper";
import { topOf } from "../you/you";
import { joltReaches } from "./reaches";
import { sayArc } from "./running";

/**
 * Fires your jolt, which spends all your static: it sets out through the
 * flock, and at once wakes everyone on the rug and each tumbler above you,
 * and ends each yawn above you.
 */
export function fireJolt(field: Field): void {
  const { you, rug, yawns, tumblers, tuning } = field;
  const isAbove = ({ x }: Readonly<Place>): boolean =>
    Math.abs(x - you.x) <= tuning.joltReach;
  you.static = 0;
  field.tally.jolts += 1;
  strikeFlock(field);
  for (const { x, kind } of rug.splice(0)) {
    wakeByJolt(field, { x, y: RUG_MIDDLE }, kind, tuning.napperPoints);
  }
  for (const yawn of yawns.filter(isAbove)) takeOut(yawns, yawn);
  for (const tumbler of tumblers.filter(isAbove)) {
    takeOut(tumblers, tumbler);
    const points = tuning.tumblerPoints * tuning.joltTimes;
    wakeByJolt(field, tumbler, tumbler.kind, points);
  }
}

/** Sends static out through the flock, to wake each sleeper it reaches in its turn, and says so. */
function strikeFlock(field: Field): void {
  const { you, flock, tuning, events } = field;
  const reached = joltReaches(field);
  events.addJolt(topOf(you), reached.size);
  for (const [sleeper, { links, from }] of reached) {
    // The first wakes in this very step.
    sleeper.staticIn = 1 + links * stepsIn(tuning.joltStepMs);
    sleeper.staticFrom = from && { column: from.column, row: from.row };
    if (flock !== null && from === null) sayArc(field, flock, sleeper);
  }
}

/** Wakes a napper or a tumbler that the jolt itself reaches, and counts it as the jolt's. */
function wakeByJolt(
  field: Field,
  at: Readonly<Place>,
  kind: SleeperKind,
  points: number,
): void {
  field.tally.joltWakes += 1;
  wakeFor(field, at, kind, points, "jolt");
}
