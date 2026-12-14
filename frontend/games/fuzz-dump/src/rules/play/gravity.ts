// The clump's own fall, and its settle on the pile, a step at a time, as
// play.mjs's gravity() has them.

import { fallMsAt } from "../game/levels";
import { fall } from "../game/moves";
import { PINNED_TIMING } from "../timing";
import type { Field } from "./field";
import { comeToRest } from "./moments";
import { isOnPile } from "./settle";

/**
 * Plays a step of the clump's fall, by the level's time or every
 * `softRowMs` while Move down is held, or of its settle where it lies on
 * the pile, bringing it to rest once it has lain there `settleMs`.
 *
 * Its wait to fall counts only while it has room to fall, and its settle
 * only while it has none.
 */
export function gravity(field: Field): void {
  const { game } = field;
  if (game.clump === null) {
    return;
  }
  if (isOnPile(game)) {
    field.settleFor += 1;
    if (field.settleFor >= PINNED_TIMING.settleMs) {
      comeToRest(field, false);
    }
    return;
  }
  field.settleFor = 0;
  field.fallFor += 1;
  const every = field.heldDown ? PINNED_TIMING.softRowMs : fallMsAt(game.level);
  if (field.fallFor < every) {
    return;
  }
  field.fallFor = 0;
  fall(game);
  field.events.add(
    field.now,
    field.heldDown ? { type: "stepped" } : { type: "stepped", byItself: true },
  );
}
