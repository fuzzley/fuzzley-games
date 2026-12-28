import { within } from "../exact";
import type { Field } from "../field/field";
import { standingAt } from "../field/moving";
import { wakeFor } from "../field/points";
import { takeOut } from "../field/take_out";
import { sparkInto } from "../flock/waking";
import { STEP_S, stepsIn } from "../stepper";
import { type Spark, topOf } from "./you";

/** Counts a step off the wait since your last spark, and sends up another where the player asks for one, unless you are drowsy, the wait goes on or as many as may be are in the air. */
export function sendSpark(field: Field, isDrowsy: boolean): void {
  const { you, tuning, steer, sparksAsked, sparks } = field;
  you.sparkIn = Math.max(0, you.sparkIn - 1);
  const isAsked = sparksAsked || steer.sparks || steer.alwaysSpark;
  const isHeldBack = you.sparkIn > 0 || sparks.length >= tuning.sparksUp;
  if (!isAsked || isDrowsy || isHeldBack) return;
  const from = topOf(you);
  sparks.push(standingAt(from));
  you.sparkIn = stepsIn(tuning.sparkEveryMs);
  field.tally.sparks += 1;
  field.events.addYou("spark", from);
}

/** Has each spark climb by a step, which ends it where it meets something or is gone over the sky. */
export function climbSparks(field: Field): void {
  const { sparks, tuning } = field;
  for (const spark of [...sparks]) {
    spark.y += tuning.sparkSpeed * STEP_S;
    if (spark.y > tuning.sparkGoneY || spendOnFirst(field, spark)) {
      takeOut(sparks, spark);
    }
  }
}

/** Has a spark pop the first yawn it reaches, or else wake a tumbler, or else reach a sleeper of the flock, and returns whether it met one. */
function spendOnFirst(field: Field, spark: Readonly<Spark>): boolean {
  const { yawns, tumblers, flock, tally, tuning } = field;
  const yawn = yawns.find((each) => within(each, spark, tuning.popReach));
  if (yawn !== undefined) {
    takeOut(yawns, yawn);
    field.events.addPop(yawn);
    return true;
  }
  const reach = tuning.wakeReach;
  const tumbler = tumblers.find((each) => within(each, spark, reach));
  if (tumbler !== undefined) {
    takeOut(tumblers, tumbler);
    tally.met += 1;
    wakeFor(field, tumbler, tumbler.kind, tuning.tumblerPoints, "spark");
    return true;
  }
  const sleeper = flock?.sleepers.find((each) => within(each, spark, reach));
  if (flock === null || sleeper === undefined) return false;
  tally.met += 1;
  sparkInto(field, flock, sleeper);
  return true;
}
