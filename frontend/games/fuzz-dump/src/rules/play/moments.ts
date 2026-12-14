// What the clock does as a clump comes to rest or the pile shakes: the
// rules' record logged with the step the pile is busy until, which its
// beats give, and the timing they were reckoned with; what it did to the
// meter, the level and the pile's height, and the clump that comes in;
// the Drop or Shake pressed while the pile is busy, kept until it is at
// rest; and the game's end, logged with its step, whether the last rest
// ended the game, and the timing in play.

import { beatsOf } from "../beats/beats";
import { arrivalsBetween } from "../crowd/deal";
import type { RestRecord, ShakeRecord } from "../game/records";
import { drop, rest } from "../game/rest";
import { shake } from "../game/shake";
import { canShake } from "../game/shown";
import { isNearRim } from "../tray/pile";
import { cameIn } from "./arrival";
import type { KeptCommand } from "./commands";
import type { Field } from "./field";
import { type Step, stepOf } from "./steps";

/**
 * Brings the clump in play to rest, dropped as far as it falls or where it
 * lies, keeps the pile busy while that plays out, and logs what it did:
 * the rest, a meter just filled, a level gone up, the pile coming near the
 * rim or falling back from it, then the clump that came in, its fall and
 * settle started anew.
 */
export function comeToRest(field: Field, dropped: boolean): void {
  const { game } = field;
  const fullBefore = canShake(game);
  const record = dropped ? drop(game) : rest(game);
  if (record === null) {
    return;
  }
  const at = field.now;
  const busyUntil = keepBusy(field, record);
  field.events.add(at, {
    type: "rested",
    record,
    at,
    busyUntil,
    timing: field.timing,
  });
  if (!fullBefore && canShake(game)) {
    field.events.add(at, { type: "meterFull" });
  }
  logLevel(field, record.levelBefore);
  checkRim(field);
  // A game over keeps the clump that had no room to rest, which never came in.
  if (record.over) {
    field.endedByRest = true;
  } else {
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
 * Shakes the pile where the meter is full, keeps the pile busy while that
 * plays out, and logs what it did: the shake, a level gone up, and the
 * pile coming near the rim or falling back from it. While the pile is
 * busy, it keeps the Shake for when the pile is at rest instead, as the
 * design lets a shake be made at any time a clump is in play (C4).
 */
export function shakeNow(field: Field): void {
  if (isBusy(field)) {
    if (canShake(field.game)) {
      keep(field, "shake");
    }
    return;
  }
  const levelBefore = field.game.level;
  const record = shake(field.game);
  if (record === null) {
    return;
  }
  const at = field.now;
  const busyUntil = keepBusy(field, record);
  field.events.add(at, {
    type: "shook",
    record,
    at,
    busyUntil,
    timing: field.timing,
  });
  logLevel(field, levelBefore);
  checkRim(field);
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

/**
 * Logs the game's end once the pile is at rest, as the last rest's beats
 * end, or at once after a pocket with no room to come in, with its step,
 * whether the last rest ended the game, and the field's timing.
 */
export function logEnd(field: Field): void {
  if (!field.ended && !isBusy(field)) {
    field.ended = true;
    field.events.add(field.now, {
      type: "over",
      at: field.now,
      byRest: field.endedByRest,
      timing: field.timing,
    });
  }
}

/** Brings the pile to rest at once, cutting short what it plays out, as the game ends with no rest to play. */
export function endNow(field: Field): void {
  field.busyUntil = field.now;
}

/** Returns whether the pile is still busy after a rest or a shake, so the clump in play waits to fall (C4). */
export function isBusy(field: Field): boolean {
  return field.now < field.busyUntil;
}

/** Logs the level a rest or a shake has reached, where it went up, and whether new shapes joined the crowd. */
function logLevel(field: Field, levelBefore: number): void {
  const { level } = field.game;
  if (level > levelBefore) {
    const newShapes = arrivalsBetween(levelBefore, level).length > 0;
    field.events.add(field.now, { type: "level", level, newShapes });
  }
}

/**
 * Logs the pile coming near the rim, or falling back from it, once each
 * way, but not as the game ends.
 */
function checkRim(field: Field): void {
  const near = isNearRim(field.game.tray);
  if (near !== field.nearRim && !field.game.over) {
    field.events.add(field.now, { type: "nearRim", near });
  }
  field.nearRim = near;
}

/** Keeps a Drop or a Shake for when the pile is at rest, once however often it is pressed. */
function keep(field: Field, what: KeptCommand): void {
  if (!field.kept.includes(what)) {
    field.kept.push(what);
  }
}

/** Keeps the pile busy from the field's step until a record's beats, by the field's timing, ready the next clump, and returns that step. */
function keepBusy(field: Field, record: RestRecord | ShakeRecord): Step {
  const { readyAfterMs } = beatsOf(record, field.timing);
  field.busyUntil = stepOf(field.now + readyAfterMs);
  return field.busyUntil;
}
