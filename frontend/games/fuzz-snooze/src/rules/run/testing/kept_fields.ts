import {
  RECORDED_GAMES,
  type RecordedGame,
  steersOf,
} from "../../../testing/replay";
import { type Field, layOut, steerField, stepField } from "../../field/field";
import { PINNED_TUNING } from "../../tuning";

/** Plays a recorded game, and yields its field after each frame, one object for the whole of it. */
export function* fieldsOf({
  seed,
  speed,
  marks,
}: RecordedGame): Generator<Field> {
  const field = layOut(seed, speed, PINNED_TUNING);
  for (const steer of marks.flatMap(({ presses }) => steersOf(presses))) {
    steerField(field, steer);
    stepField(field);
    yield field;
  }
}

/**
 * Returns a recorded game's field at the first step at which it is as asked,
 * looked for in each game in turn.
 *
 * @throws {Error} Where none ever is.
 */
export function fieldWhere(isAsAsked: (field: Field) => boolean): Field {
  for (const game of RECORDED_GAMES) {
    for (const field of fieldsOf(game)) if (isAsAsked(field)) return field;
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

/** Returns a value written out as JSON and read back, as storage and a bug report carry it. */
export function throughJson(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

/** Returns a copy of what was kept with the part at a path changed, an item of a list named by its index, such as `rug.0.x`. */
export function withPart(
  kept: unknown,
  path: string,
  value: unknown,
): Record<string, unknown> {
  const changed = structuredClone(kept) as Record<string, unknown>;
  const keys = path.split(".");
  const last = keys.pop() ?? "";
  const holder = keys.reduce(
    (part, key) => part[key] as Record<string, unknown>,
    changed,
  );
  holder[last] = value;
  return changed;
}
