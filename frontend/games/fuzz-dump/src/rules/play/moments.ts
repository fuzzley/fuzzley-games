// What the clock does as a clump comes to rest or the pile shakes: the
// rules' record logged with the step the pile is busy until, which its
// beats give, and the clump that comes in; and the Drop or Shake pressed
// while the pile is busy, kept until it is at rest.

import { beatsOf } from "../beats/beats";
import type { RestRecord, ShakeRecord } from "../game/records";
import { drop, rest } from "../game/rest";
import { shake } from "../game/shake";
import { canShake } from "../game/shown";
import { cameIn } from "./arrival";
import type { KeptCommand } from "./commands";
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

/** Drops the clump in play to rest, or keeps the Drop for when the pile is at rest, while it is busy (C4). */
export function dropNow(field: Field): void {
  if (isBusy(field)) {
    keep(field, "drop");
  } else {
    comeToRest(field, true);
  }
}

/**
 * Shakes the pile where the meter is full, logs what that did and keeps
 * the pile busy while it plays out, or keeps the Shake for when the pile is
 * at rest, while it is busy, as the design lets a shake be made at any
 * time a clump is in play (C4).
 */
export function shakeNow(field: Field): void {
  if (isBusy(field)) {
    if (canShake(field.game)) {
      keep(field, "shake");
    }
    return;
  }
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

/** Does the first Drop or Shake kept while the pile was busy, and returns whether one was kept. */
export function doKept(field: Field): boolean {
  const kept = field.kept.shift();
  if (kept === undefined) {
    return false;
  }
  if (kept === "drop") {
    dropNow(field);
  } else {
    shakeNow(field);
  }
  return true;
}

/** Returns whether the pile is still busy after a rest or a shake, so the clump in play waits to fall (C4). */
export function isBusy(field: Field): boolean {
  return field.now < field.busyUntil;
}

/** Keeps a Drop or a Shake for when the pile is at rest, once however often it is pressed. */
function keep(field: Field, what: KeptCommand): void {
  if (!field.kept.includes(what)) {
    field.kept.push(what);
  }
}

/** Keeps the pile busy from the field's step until a record's beats ready the next clump, and returns that step. */
function keepBusy(field: Field, record: RestRecord | ShakeRecord): Step {
  field.busyUntil = stepOf(field.now + beatsOf(record).readyAfterMs);
  return field.busyUntil;
}
