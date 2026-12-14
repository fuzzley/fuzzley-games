// Whether the clump lies on the pile, whether its settle counts down there,
// and the moves that start its settle there again, as play.mjs's stirred()
// has them.

import { fits, lowered } from "../tray/landing";
import type { Game } from "../game/game";
import type { Field } from "./field";
import { isBusy } from "./moments";

/** Returns whether the clump in play lies on the pile or the floor, with no room to fall a row. */
export function isOnPile(game: Game): boolean {
  return game.clump !== null && !fits(game.tray, lowered(game.clump, 1));
}

/**
 * Returns whether the clump in play lies on the pile with its settle
 * counting down, as the field's step counts it: not while the pile is busy
 * or Relaxed holds it, nor once the game is over.
 */
export function isSettling(field: Field): boolean {
  return (
    !field.relaxed && !field.game.over && !isBusy(field) && isOnPile(field.game)
  );
}

/**
 * Starts the clump's settle again after a move or a turn, up to the field's
 * timing's `settleRestarts` times for each clump, where it lay on the pile
 * before it moved: one in the air has no settle to put off.
 */
export function stirred(field: Field, onPile: boolean): void {
  if (onPile && field.settleRestarts < field.timing.settleRestarts) {
    field.settleRestarts += 1;
    field.settleFor = 0;
  }
}
