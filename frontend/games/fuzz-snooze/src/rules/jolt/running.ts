import type { Field } from "../field/field";
import type { Flock, Sleeper } from "../flock/flock";
import { placeIn } from "../flock/motion";
import { wakeSleeper } from "../flock/waking";
import { stepsIn } from "../stepper";
import { topOf } from "../you/you";

/** Runs a jolt's static on through the flock by a step, which wakes each sleeper as it reaches it. */
export function runStatic(field: Field, flock: Flock): void {
  const { joltStepMs, joltTimes } = field.tuning;
  const linkSteps = stepsIn(joltStepMs);
  for (const sleeper of [...flock.sleepers]) {
    if (sleeper.staticIn < 0) continue;
    sleeper.staticIn -= 1;
    if (sleeper.staticIn === 0) {
      field.tally.joltWakes += 1;
      wakeSleeper(field, flock, sleeper, joltTimes, "static");
    } else if (sleeper.staticIn === linkSteps) {
      sayArc(field, flock, sleeper);
    }
  }
}

/** Says that static sets out for a sleeper of the flock, from the place of the one that passes it on or from you. */
export function sayArc(
  field: Field,
  flock: Readonly<Flock>,
  sleeper: Readonly<Sleeper>,
): void {
  const { staticFrom, kind } = sleeper;
  const from =
    staticFrom === null ? topOf(field.you) : placeIn(flock, staticFrom);
  field.events.addArc(sleeper, kind, from);
}
