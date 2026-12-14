// Whether the clump lies on the pile, and the moves that start its settle
// there again, as play.mjs's stirred() has them.

import { fits, lowered } from "../tray/landing";
import type { Game } from "../game/game";
import { PINNED_TIMING } from "../timing";
import type { Field } from "./field";

/** Returns whether the clump in play lies on the pile or the floor, with no room to fall a row. */
export function isOnPile(game: Game): boolean {
  return game.clump !== null && !fits(game.tray, lowered(game.clump, 1));
}

/**
 * Starts the clump's settle again after a move or a turn, up to
 * `settleRestarts` times for each clump, where it lay on the pile before
 * it moved: one in the air has no settle to put off.
 */
export function stirred(field: Field, onPile: boolean): void {
  if (onPile && field.settleRestarts < PINNED_TIMING.settleRestarts) {
    field.settleRestarts += 1;
    field.settleFor = 0;
  }
}
