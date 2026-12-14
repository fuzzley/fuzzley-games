// The clump's own fall, and its settle on the pile, a step at a time, as
// play.mjs's gravity() has them.

import { fallMsAt } from "../game/levels";
import { fall } from "../game/moves";
import type { Field } from "./field";
import { comeToRest } from "./moments";
import { isOnPile } from "./settle";

/**
 * Plays a step of the clump's fall, by the level's time or every
 * `softRowMs` while Move down is held, or of its settle where it lies on
 * the pile, bringing it to rest once it has lain there `settleMs`, each as
 * the field's timing has it.
 *
 * Its wait to fall counts only while it has room to fall, and its settle
 * only while it has none. While Relaxed is on, neither counts, but for a
 * held Move down's (C4).
 */
export function gravity(field: Field): void {
  const { game, timing } = field;
  if (game.clump === null) {
    return;
  }
  if (isOnPile(game)) {
    if (field.relaxed) {
      return;
    }
    field.settleFor += 1;
    if (field.settleFor >= timing.settleMs) {
      comeToRest(field, false);
    }
    return;
  }
  field.settleFor = 0;
  if (field.relaxed && !field.heldDown) {
    return;
  }
  field.fallFor += 1;
  const every = field.heldDown
    ? timing.softRowMs
    : fallMsAt(game.level, timing);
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
