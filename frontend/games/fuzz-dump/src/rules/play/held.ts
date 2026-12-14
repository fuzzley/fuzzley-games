// The keys the player holds: Left or Right, which move the clump on while
// held, as play.mjs's keys() counts them, and Move down.

import { PINNED_TIMING } from "../timing";
import type { HeldWay } from "./commands";
import { moveDown, slide } from "./control";
import type { Field } from "./field";
import { isBusy } from "./moments";

/** The way each of Left and Right holds the clump going: a column left (-1) or right (1). */
const SIDEWAYS = { left: -1, right: 1 } as const;

/**
 * Starts holding the clump going one way, and moves it that way at once,
 * except down while the pile is busy, when Move down waits (C4).
 *
 * Left and Right are one hold between them: the one held last wins, and
 * its wait to repeat starts again.
 */
export function hold(field: Field, way: HeldWay): void {
  if (way === "down") {
    field.heldDown = true;
    if (!isBusy(field)) {
      moveDown(field);
    }
    return;
  }
  const by = SIDEWAYS[way];
  field.heldSideways = by;
  field.heldFor = 0;
  slide(field, by);
}

/** Stops holding the clump going one way, where that way is held. */
export function letGo(field: Field, way: HeldWay): void {
  if (way === "down") {
    field.heldDown = false;
  } else if (field.heldSideways === SIDEWAYS[way]) {
    field.heldSideways = 0;
  }
}

/**
 * Counts a step toward a held Left or Right's next move, and moves the
 * clump where it is due: `keyDelayMs` after the hold began, then every
 * `keyRepeatMs`.
 */
export function repeatHeld(field: Field): void {
  const by = field.heldSideways;
  if (by === 0) {
    return;
  }
  field.heldFor += 1;
  const { keyDelayMs, keyRepeatMs } = PINNED_TIMING;
  const past = field.heldFor - keyDelayMs;
  if (past >= 0 && past % keyRepeatMs === 0) {
    slide(field, by);
  }
}
