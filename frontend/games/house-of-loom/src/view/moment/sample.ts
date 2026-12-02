// Where everything a moment moves stands at a time: the look and the decor
// shown, the look soaking up, each part's numbers, the thing in the air,
// the eyes and the fur, each written into a record the scene keeps, so a
// frame makes no records. A frame is a time, so a moment samples the same
// on every run and at any frame rate.

import { valueAt } from "@fz/core/keyframes";
import { itemAt, recordOf } from "@fz/core/records";
import { SPOT_IDS } from "../../rules/catalog/spots";
import { WORN_SLOTS } from "../../rules/catalog/slots";
import { BARE, CLING_SPOTS } from "../../rules/look/look";
import { eased } from "./easing";
import {
  AT_REST,
  CHANNELS,
  type FaceAt,
  type FlyingFrame,
  type Key,
  type Moment,
  type MomentFrame,
  type PartFrame,
  type Track,
} from "./moment";

/** How many things are in the air at once at the most: one, a thing put on or taken off. */
export const IN_THE_AIR = 1;

/** The keys of a number no key moves. */
const NO_KEYS: readonly Key[] = [];

/** The track of a part a moment doesn't move. */
const NO_TRACK: Track = {};

/** The face the eyes make until a moment's first. */
const AT_REST_FACE: FaceAt = { atMs: 0, face: "rest" };

/** Returns records a scene can sample moments' frames into, made once, showing the plain fuzzball at rest. */
export function frameFor(): MomentFrame {
  return {
    look: BARE,
    decor: undefined,
    soak: undefined,
    body: partRecord(),
    fur: partRecord(),
    worn: recordOf(WORN_SLOTS, partRecord),
    clingers: CLING_SPOTS.map(partRecord),
    spots: recordOf(SPOT_IDS, partRecord),
    flying: Array.from({ length: IN_THE_AIR }, flyingRecord),
    face: "rest",
    gazeX: 0,
    gazeY: 0,
    charge: BARE.charge,
    trim: 1,
    unpressed: false,
    over: true,
  };
}

/**
 * Writes where everything a moment moves stands at a time, in milliseconds
 * from the tap, into a frame's records, and returns them: what the stage
 * shows then, the look soaking up until the stage shows it, each part's
 * numbers from rest, each thing in the air while it flies, the face, the
 * gaze, the fur's charge from the first look's and its trim.
 *
 * @throws {RangeError} for a moment with more things in the air, or more
 *   clingers, than the frame keeps records for.
 */
export function sampleAt(
  moment: Moment,
  ms: number,
  into: MomentFrame,
): MomentFrame {
  if (
    moment.flying.length > into.flying.length ||
    moment.clingers.length > into.clingers.length
  ) {
    throw new RangeError(
      "A frame keeps a record for each thing in the air and each clinger a moment moves.",
    );
  }
  const shown = latestAt(moment.shows, ms, moment.shows[0]);
  into.look = shown.look;
  into.decor = shown.decor;
  sampleSoak(moment, ms, into);
  samplePart(moment.body, ms, into.body);
  samplePart(moment.fur, ms, into.fur);
  for (const slot of WORN_SLOTS) {
    samplePart(moment.worn[slot] ?? NO_TRACK, ms, into.worn[slot]);
  }
  for (let index = 0; index < into.clingers.length; index++) {
    samplePart(
      moment.clingers[index] ?? NO_TRACK,
      ms,
      itemAt(into.clingers, index),
    );
  }
  for (const spot of SPOT_IDS) {
    samplePart(moment.spots[spot]?.keys ?? NO_TRACK, ms, into.spots[spot]);
  }
  for (let index = 0; index < into.flying.length; index++) {
    sampleFlying(moment, index, ms, itemAt(into.flying, index));
  }
  into.face = latestAt(moment.faces, ms, AT_REST_FACE).face;
  into.gazeX = valueAt(0, moment.gaze.x, ms, eased);
  into.gazeY = valueAt(0, moment.gaze.y, ms, eased);
  into.charge = sampleCharge(moment, ms);
  into.trim = valueAt(1, moment.trim, ms, eased);
  into.unpressed =
    moment.unpressed !== undefined &&
    moment.unpressed.fromMs <= ms &&
    ms < moment.unpressed.untilMs;
  into.over = ms >= moment.untilMs;
  return into;
}

/** Returns a record for a part's numbers, at rest. */
function partRecord(): PartFrame {
  return { ...AT_REST };
}

/** Returns a record for a thing in the air, none in it. */
function flyingRecord(): FlyingFrame {
  return { ...AT_REST, thing: undefined };
}

/** Returns the last of some items in the order they start that has started by a time, or what stands before the first. */
function latestAt<T extends { readonly atMs: number }>(
  items: readonly T[],
  ms: number,
  before: T,
): T {
  let latest = before;
  for (const item of items) {
    if (item.atMs > ms) {
      break;
    }
    latest = item;
  }
  return latest;
}

/** Writes each number of a part at a time into its record, each from rest by its keys. */
function samplePart(track: Track, ms: number, into: PartFrame): void {
  for (const channel of CHANNELS) {
    into[channel] = valueAt(
      AT_REST[channel],
      track[channel] ?? NO_KEYS,
      ms,
      eased,
    );
  }
}

/** Writes a thing in the air at a time into its record: what it is and where, while it flies, or none. */
function sampleFlying(
  moment: Moment,
  index: number,
  ms: number,
  into: FlyingFrame,
): void {
  const flying = moment.flying[index];
  if (flying === undefined || ms < flying.fromMs || ms >= flying.untilMs) {
    into.thing = undefined;
    return;
  }
  into.thing = flying.thing;
  samplePart(flying.keys, ms, into);
}

/**
 * Writes the look soaking up the fur at a time into the frame, and how far
 * up it has soaked, from its first key until the stage shows that look; the
 * record is made as a soak starts, and kept while it soaks.
 */
function sampleSoak(moment: Moment, ms: number, into: MomentFrame): void {
  const { soak } = moment;
  const first = soak?.fromY[0];
  if (
    soak === undefined ||
    first === undefined ||
    ms < first.atMs ||
    into.look === soak.look
  ) {
    into.soak = undefined;
    return;
  }
  const fromY = valueAt(0, soak.fromY, ms, eased);
  if (into.soak === undefined) {
    into.soak = { look: soak.look, fromY };
  } else {
    into.soak.look = soak.look;
    into.soak.fromY = fromY;
  }
}

/** Returns the fur's charge a moment has reached at a time, in milliseconds from the tap, from its first look's. */
export function sampleCharge(moment: Moment, ms: number): number {
  return valueAt(moment.shows[0].look.charge, moment.charge, ms, eased);
}
