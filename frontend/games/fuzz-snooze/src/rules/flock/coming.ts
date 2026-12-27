import { nextDraw } from "@fz/core/random";
import { isKeyOf } from "@fz/core/records";
import type { Field } from "../field/field";
import { settle } from "../field/moving";
import { sinkSpeedAt, waitShareAt } from "../field/waves";
import { type FlockPlan, LETTERS, flockOfWave } from "../flocks/flocks";
import { KINDS, type SleeperKind } from "../flocks/kinds";
import { stepsIn } from "../stepper";
import type { Flock, FlockPlace, Sleeper } from "./flock";
import { placeSleepers } from "./motion";

/** Brings in the next wave's flock, whole, from just over the sky. */
export function bringFlock(field: Field): void {
  field.wave += 1;
  const flock = flockFrom(field, flockOfWave(field.wave));
  placeSleepers(flock);
  flock.sleepers.forEach(settle);
  field.flock = flock;
  field.events.add("wave", field.wave);
}

/** Returns a flock as its plan writes it, about to come in, timed for the field's wave and pace, its sleepers yet to be placed. */
function flockFrom(field: Field, plan: FlockPlan): Flock {
  const { wave, tuning } = field;
  const sleepers = plan.rows.flatMap((letters, fromTop) =>
    sleepersOf(field, letters, plan.rows.length - 1 - fromTop),
  );
  const sparks = sleepers.reduce((sum, sleeper) => sum + sleeper.sparks, 0);
  const tumbleMs =
    tuning.tumbleEveryMs * waitShareAt(wave, tuning.tumbleFromWave, tuning);
  return {
    name: plan.name,
    sway: plan.sway,
    swayWidth: plan.swayWidth,
    swaySteps: stepsIn(plan.swayMs / tuning.pace),
    columns: Math.max(...plan.rows.map(({ length }) => length)),
    y: tuning.enterY,
    steps: 0,
    coming: true,
    low: false,
    sinkSpeed: sinkSpeedAt(wave, sparks, tuning),
    tumbleIn: stepsIn((tumbleMs * tuning.firstTumbleShare) / tuning.pace),
    lastIn: 0,
    sleepers,
  };
}

/** Returns the sleepers of a row's letters, from the left. */
function sleepersOf(field: Field, letters: string, row: number): Sleeper[] {
  return Array.from(letters).flatMap((letter, column) =>
    isKeyOf(letter, LETTERS)
      ? [sleeperAt(field, { column, row }, LETTERS[letter])]
      : [],
  );
}

/** Returns a sleeper of a kind for a place in the flock, its id and its first wait for a yawn taken from the field. */
function sleeperAt(
  field: Field,
  place: FlockPlace,
  kind: SleeperKind,
): Sleeper {
  const { firstYawnMs, yawnMostMs, pace } = field.tuning;
  return {
    ...place,
    id: field.nextId++,
    kind,
    sparks: KINDS[kind].sparks,
    stirring: false,
    yawnIn: stepsIn((firstYawnMs + nextDraw(field) * yawnMostMs) / pace),
    stretching: false,
    rocking: -1,
    staticIn: -1,
    staticFrom: null,
    x: 0,
    y: 0,
    lastX: 0,
    lastY: 0,
  };
}
