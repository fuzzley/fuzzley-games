import { type RunStage, isUnderWay } from "@fz/core/run";
import { type Field, type FieldView, holdField } from "../field/field";

/**
 * Names where a run stands: waiting for the player's first move, under way,
 * paused, or over once the flock lands. No run is won, and no wave cleared
 * stops one.
 */
export type Stage = Extract<RunStage, "ready" | "playing" | "paused" | "over">;

/** Says what keeps a run out of the records. */
export interface RunMarks {
  /** Whether it was ever played on numbers the debug menu tuned. */
  readonly tuned: boolean;
  /** Whether a bug report brought it. */
  readonly reported: boolean;
}

/**
 * Describes a run, from its first wave to its end, a value each change
 * replaces; its field holds everything else of the game, its speed and its
 * score among it.
 *
 * A move that doesn't fit where the run stands returns it as it is, so the
 * shell can make each move as it comes, and tell by the run whether it
 * changed anything.
 */
export interface Run extends RunMarks {
  readonly stage: Stage;
}

/** Returns a new run, waiting for the first move as the field laid out for it does. */
export function createRun(marks: RunMarks): Run {
  return { ...marks, stage: "ready" };
}

/**
 * Returns a run taken up from a saved game or a bug report: paused, its
 * field held still until a fresh key or touch once it goes on, or over where
 * the game had ended, its field left as it was.
 */
export function takeUpRun(marks: RunMarks, field: Field): Run {
  if (field.over) return { ...marks, stage: "over" };
  holdField(field);
  return { ...marks, stage: "paused" };
}

/** Returns the run paused, if it was under way. */
export function pause(run: Run): Run {
  return run.stage === "playing" ? { ...run, stage: "paused" } : run;
}

/**
 * Returns the run under way again, if it was paused, and holds its field
 * still until a fresh key or touch, as nobody has a hand on the keys yet.
 *
 * It is `"playing"` while its field waits, not `"ready"`, so it can be
 * paused again and no start card comes back.
 */
export function resume(run: Run, field: Field): Run {
  if (run.stage !== "paused") return run;
  holdField(field);
  return { ...run, stage: "playing" };
}

/**
 * Returns the run caught up with its field after a frame: under way once the
 * player's first move has ended the field's wait, and over once the flock
 * has landed.
 */
export function catchUp(run: Run, field: FieldView): Run {
  if (run.stage !== "ready" && run.stage !== "playing") return run;
  if (field.over) return { ...run, stage: "over" };
  if (run.stage === "ready" && !field.waiting) {
    return { ...run, stage: "playing" };
  }
  return run;
}

/** Returns the run marked as played on tuned numbers, as the debug menu tunes its field, unless it is over, when nothing more is played on them. */
export function markTuned(run: Run): Run {
  if (run.tuned || run.stage === "over") return run;
  return { ...run, tuned: true };
}

/** Returns whether a run's end goes into the records. */
export function countsForRecords(run: Run): boolean {
  return !run.tuned && !run.reported;
}

/** Returns whether a new game would lose the run: under way or paused. */
export function isInProgress(run: Run): boolean {
  return isUnderWay(run.stage);
}
