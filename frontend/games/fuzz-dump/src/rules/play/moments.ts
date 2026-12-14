// What the clock does as a clump comes to rest or the pile shakes: the
// rules' record logged with the step the pile is busy until, which its
// beats give, and the clump that comes in.

import { beatsOf } from "../beats/beats";
import type { RestRecord, ShakeRecord } from "../game/records";
import { drop, rest } from "../game/rest";
import { shake } from "../game/shake";
import { cameIn } from "./arrival";
import type { Field } from "./field";
import { type Step, stepOf } from "./steps";

/**
 * Brings the clump in play to rest, dropped as far as it falls or where it
 * lies, logs what that did and the clump that came in, its fall and settle
 * started anew, and keeps the pile busy while it plays out.
 */
export function comeToRest(field: Field, dropped: boolean): void {
  const { game } = field;
  const record = dropped ? drop(game) : rest(game);
  if (record === null) {
    return;
  }
  const at = field.now;
  const busyUntil = keepBusy(field, record);
  field.events.add(at, { type: "rested", record, at, busyUntil });
  // A game over keeps the clump that had no room to rest, which never came in.
  if (!record.over) {
    cameIn(field, false);
  }
}

/** Shakes the pile where the meter is full, logs what that did, and keeps the pile busy while it plays out. */
export function shakePile(field: Field): void {
  const record = shake(field.game);
  if (record === null) {
    return;
  }
  const at = field.now;
  const busyUntil = keepBusy(field, record);
  field.events.add(at, { type: "shook", record, at, busyUntil });
  // The clump waits to fall while the pile is busy, then waits its whole time.
  field.fallFor = 0;
}

/** Returns whether the pile is still busy after a rest or a shake, so the clump in play waits to fall (C4). */
export function isBusy(field: Field): boolean {
  return field.now < field.busyUntil;
}

/** Keeps the pile busy from the field's step until a record's beats ready the next clump, and returns that step. */
function keepBusy(field: Field, record: RestRecord | ShakeRecord): Step {
  field.busyUntil = stepOf(field.now + beatsOf(record).readyAfterMs);
  return field.busyUntil;
}
