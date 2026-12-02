// Undo: the look stepped back to the one before its last change, through
// the steps @fz/core/undo keeps, every change of the look among them,
// Restart and Surprise me too, as deep as the game's UNDO_DEPTH.

import { type UndoSteps, stepBack } from "@fz/core/undo";
import type { Look } from "./look";
import type { Restyled } from "./restyled";

/** Describes a look stepped back by Undo: the look it leads to and what changed, and the steps kept before it. */
export interface Undone {
  readonly restyled: Restyled;
  readonly steps: UndoSteps<Look>;
}

/** Returns a look stepped back to the one before its last change, and the steps kept before that, or null where it has none. */
export function undoLook(look: Look, steps: UndoSteps<Look>): Undone | null {
  const back = stepBack(steps);
  if (back === null) return null;
  const { state: is } = back;
  return {
    restyled: {
      look: is,
      change: { kind: "look", how: "undo", was: look, is },
    },
    steps: back.steps,
  };
}
