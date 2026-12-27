import {
  RECORDED_GAMES,
  type RecordedGame,
  steersOf,
} from "../../../testing/replay";
import { type Field, layOut, steerField, stepField } from "../../field/field";
import { PINNED_TUNING, type Tuning } from "../../tuning";

/** Plays a recorded game's presses on the numbers given for Normal, and yields its field after each frame, one object for the whole of it. */
export function* fieldsOf(
  { seed, speed, marks }: RecordedGame,
  normal: Tuning,
): Generator<Field> {
  const field = layOut(seed, speed, normal);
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
    for (const field of fieldsOf(game, PINNED_TUNING)) {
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

/** Returns a value written out as JSON and read back, as storage and a bug report carry it. */
export function throughJson(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

/** Returns the part at a path of a field, or of what was kept of one, an item of a list named by its index, such as `rug.0.x`. */
export function partAt(whole: unknown, path: string): unknown {
  return path
    .split(".")
    .reduce((part, key) => (part as Record<string, unknown>)[key], whole);
}

/** Returns a copy of what was kept with the part at each path changed, or added, each path as {@link partAt} takes it. */
export function withParts(
  kept: unknown,
  changes: Readonly<Record<string, unknown>>,
): unknown {
  const whole = structuredClone({ kept });
  for (const [path, value] of Object.entries(changes)) {
    const keys = ["kept", ...path.split(".")];
    const last = keys.pop() ?? "";
    const holder = partAt(whole, keys.join(".")) as Record<string, unknown>;
    holder[last] = value;
  }
  return whole.kept;
}
