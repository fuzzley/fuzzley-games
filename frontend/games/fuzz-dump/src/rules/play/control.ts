// What the player's moves do to the clump in play, each logged at the
// field's step as it is done.

import { fall, move, turn } from "../game/moves";
import { usePocket } from "../game/pocket";
import { cameIn } from "./arrival";
import type { Field } from "./field";
import { comeToRest, endNow } from "./moments";
import { isOnPile, stirred } from "./settle";

/**
 * Moves the clump a column left (-1) or right (1) where it has room, logs
 * the move, starts its settle again where it lay on the pile, and returns
 * whether it moved.
 */
export function slide(field: Field, by: -1 | 1): boolean {
  const onPile = isOnPile(field.game);
  if (!move(field.game, by)) {
    return false;
  }
  field.events.add(field.now, { type: "moved", by });
  stirred(field, onPile);
  return true;
}

/**
 * Turns the clump a quarter clockwise (1) or back (-1), squeezing it to
 * find room, and logs the turn, starting its settle again where it lay on
 * the pile, or logs that it had no room.
 */
export function turnClump(field: Field, way: 1 | -1): void {
  const onPile = isOnPile(field.game);
  const nudge = turn(field.game, way);
  if (nudge === null) {
    field.events.add(field.now, { type: "refused" });
    return;
  }
  field.events.add(field.now, { type: "turned", nudge });
  stirred(field, onPile);
}

/**
 * Moves the clump down a row, as a press of Move down asks, where it has
 * room, logs the step, and starts its wait to fall by itself again; or,
 * while Relaxed is on, brings it to rest where it has none (C4).
 */
export function moveDown(field: Field): void {
  if (fall(field.game)) {
    field.fallFor = 0;
    field.events.add(field.now, { type: "stepped" });
  } else if (field.relaxed) {
    comeToRest(field, false);
  }
}

/**
 * Tucks the clump into the pocket, once between rests, and logs that and
 * the clump that came in, from the pocket or the crowd, its fall and
 * settle started anew, or logs that the pocket was refused.
 *
 * Where the clump that comes in has no room, the game ends at once, with
 * the pile at rest, as play.mjs's end() has it.
 */
export function pocketClump(field: Field): void {
  const { game } = field;
  const swapped = game.pocket !== null;
  if (!usePocket(game)) {
    field.events.add(field.now, { type: "refused" });
    return;
  }
  field.events.add(field.now, { type: "pocketed", swapped });
  if (game.over) {
    endNow(field);
  }
  cameIn(field, swapped);
}
