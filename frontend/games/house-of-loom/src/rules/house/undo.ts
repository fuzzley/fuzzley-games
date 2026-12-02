// Undo in a room: the room stepped back to the one before its last change,
// through its own steps, every change of the room among them, Restart,
// Surprise me and a lamp switched too, as deep as the game's UNDO_DEPTH.

import { type UndoSteps, stepBack } from "@fz/core/undo";
import type { Decor } from "./decor";
import type { Redecorated } from "./redecorated";

/** Describes a room stepped back by Undo: the room it leads to and what changed, and the steps kept before it. */
export interface RoomUndone {
  readonly redecorated: Redecorated;
  readonly steps: UndoSteps<Decor>;
}

/** Returns a room stepped back to the one before its last change, and the steps kept before that, or null where it has none. */
export function undoRoom(
  decor: Decor,
  steps: UndoSteps<Decor>,
): RoomUndone | null {
  const back = stepBack(steps);
  if (back === null) return null;
  const { state: is } = back;
  return {
    redecorated: {
      decor: is,
      change: { kind: "decor", how: "undo", was: decor, is },
    },
    steps: back.steps,
  };
}
