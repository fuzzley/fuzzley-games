import { isRecord } from "@fz/core/json";
import type { Field, FieldView } from "../field/field";
import type { Tuning } from "../tuning";
import { readField } from "./read_field";
import { type Run, type RunMarks, isInProgress } from "./run";
import { type SavedField, savedFieldOf } from "./saved_field";

/** Describes a game under way as storage keeps it: its field, and what keeps it out of the records. */
export interface SavedGame extends RunMarks {
  readonly field: SavedField;
}

/** Holds a game read back from where it was kept, for `takeUpRun()` to take up. */
export interface KeptGame {
  readonly marks: RunMarks;
  readonly field: Field;
}

/** Returns a game as storage keeps it, or null for one that nothing would be lost of: one that waits for its first move, or is over. */
export function savedGameOf(run: Run, field: FieldView): SavedGame | null {
  if (!isInProgress(run)) return null;
  const { tuned, reported } = run;
  return { tuned, reported, field: savedFieldOf(field) };
}

/**
 * Returns the game storage kept, given the numbers for Normal, as
 * `readField()` takes them, or null where a part of it can't be trusted or
 * its flock has landed, as no game kept has.
 *
 * What else lies beside it, as the version it is stored under, is let be.
 */
export function readSavedGame(value: unknown, normal: Tuning): KeptGame | null {
  if (!isRecord(value)) return null;
  const { tuned, reported } = value;
  if (typeof tuned !== "boolean" || typeof reported !== "boolean") return null;
  const field = fieldOrNull(value["field"], normal);
  if (field === null || field.over) return null;
  return { marks: { tuned, reported }, field };
}

/** Returns a field read back, or null where a part of it can't be trusted, whichever it is, as no one is told. */
function fieldOrNull(value: unknown, normal: Tuning): Field | null {
  try {
    return readField(value, normal, "field");
  } catch {
    return null;
  }
}
