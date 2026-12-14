// What the player's moves do to the clump in play, each logged at the
// field's step as it is done.

import { fall, move, turn } from "../game/moves";
import { usePocket } from "../game/pocket";
import type { Field } from "./field";

/** Moves the clump a column left (-1) or right (1) where it has room, logs the move, and returns whether it moved. */
export function slide(field: Field, by: -1 | 1): boolean {
  if (!move(field.game, by)) {
    return false;
  }
  field.events.add(field.now, { type: "moved", by });
  return true;
}

/** Turns the clump a quarter clockwise (1) or back (-1), squeezing it to find room, and logs the turn, or that it had no room. */
export function turnClump(field: Field, way: 1 | -1): void {
  const nudge = turn(field.game, way);
  field.events.add(
    field.now,
    nudge === null ? { type: "refused" } : { type: "turned", nudge },
  );
}

/** Moves the clump down a row, as a press of Move down asks, where it has room, and logs the step. */
export function moveDown(field: Field): void {
  if (fall(field.game)) {
    field.events.add(field.now, { type: "stepped" });
  }
}

/**
 * Tucks the clump into the pocket, once between rests, and logs that and
 * the clump that came in, from the pocket or the crowd, or that the pocket
 * was refused.
 */
export function pocketClump(field: Field): void {
  const { game } = field;
  const swapped = game.pocket !== null;
  if (!usePocket(game)) {
    field.events.add(field.now, { type: "refused" });
    return;
  }
  field.events.add(field.now, { type: "pocketed", swapped });
  logArrival(field, swapped);
}

/** Logs the clump in play coming in, from the pocket or the crowd, where one came in. */
export function logArrival(field: Field, fromPocket: boolean): void {
  const { clump } = field.game;
  if (clump !== null) {
    field.events.add(field.now, {
      type: "arrived",
      shape: clump.shape,
      fromPocket,
    });
  }
}
