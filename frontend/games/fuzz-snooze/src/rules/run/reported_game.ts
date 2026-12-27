import { trustedRecord, untrustedPart } from "@fz/core/json";
import type { FieldView } from "../field/field";
import type { Tuning } from "../tuning";
import { readField } from "./read_field";
import type { Run } from "./run";
import { type SavedField, savedFieldOf } from "./saved_field";
import type { KeptGame } from "./saved_game";

/** Describes a game as a bug report carries it, wherever it stands: its field, and whether it was ever played on tuned numbers. */
export interface ReportedGame {
  readonly tuned: boolean;
  readonly field: SavedField;
}

const REPORTED_PARTS: Readonly<Record<keyof ReportedGame, true>> = {
  tuned: true,
  field: true,
};

/** Returns a game as a bug report carries it, whether it waits for its first move, is under way or is over. */
export function reportedGameOf(run: Run, field: FieldView): ReportedGame {
  return { tuned: run.tuned, field: savedFieldOf(field) };
}

/**
 * Returns the game a bug report carried, marked as brought by one, given the
 * numbers for Normal, as `readField()` takes them.
 *
 * @throws Error naming the first part that can't be trusted, by its path,
 *   such as `game.field.you.x`.
 */
export function readReportedGame(value: unknown, normal: Tuning): KeptGame {
  const { tuned, field } = trustedRecord(value, REPORTED_PARTS, "game");
  if (typeof tuned !== "boolean") throw untrustedPart("game.tuned");
  return {
    marks: { tuned, reported: true },
    field: readField(field, normal, "game.field"),
  };
}
