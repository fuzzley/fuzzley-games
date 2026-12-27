import { RECORDED_GAMES, steersOf } from "../../../testing/replay";
import { type Field, layOut, steerField, stepField } from "../../field/field";
import { PINNED_TUNING } from "../../tuning";

/**
 * Returns a recorded game's field at the first step at which it is as asked,
 * looked for in each game in turn.
 *
 * @throws {Error} Where none ever is.
 */
export function fieldWhere(isAsAsked: (field: Field) => boolean): Field {
  for (const { seed, speed, marks } of RECORDED_GAMES) {
    const field = layOut(seed, speed, PINNED_TUNING);
    for (const steer of marks.flatMap(({ presses }) => steersOf(presses))) {
      steerField(field, steer);
      stepField(field);
      if (isAsAsked(field)) return field;
    }
  }
  throw new Error("No recorded game's field is ever as asked.");
}

/** Returns a field in play with at least one of everything on it: a sleeper in the flock, a spark, a yawn, a tumbler in the air and a napper on the rug. */
export function busyField(): Field {
  return fieldWhere(({ flock, sparks, yawns, tumblers, rug }) =>
    [flock?.sleepers ?? [], sparks, yawns, tumblers, rug].every(
      ({ length }) => length > 0,
    ),
  );
}
