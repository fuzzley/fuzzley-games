// A thing put on, or swapped for the one worn, as the sketch's wear() plays
// it: pressed on its tile, flown to the fuzzball on an arc, growing and
// coming straight, the eyes wide and following it, then landed, the fur
// squashing under it and settling, the thing wobbling into place, a hat
// sinking in and tufts flying, the eyes blinking and, where it grants a
// wish, happy.

import { lerp } from "@fz/core/math";
import type { WornSlot } from "../../../rules/catalog/slots";
import type { Worn } from "../../../rules/look/look";
import { MomentDraft, type StageAtTap, TrackDraft } from "../build";
import { eased } from "../easing";
import type { FeelTuning } from "../feel";
import {
  AT_REST,
  CHANNELS,
  type At,
  type Channel,
  type Moment,
} from "../moment";
import { gazeAt, wornAt } from "./places";

/** Returns how far each of a slot's thing's numbers swings past rest as it lands, which a wobble eases. */
function landingSwings(
  slot: WornSlot,
  feel: FeelTuning,
): Readonly<Partial<Record<Channel, number>>> {
  switch (slot) {
    case "hat":
      return { y: feel.sink * feel.landWobble, scale: -feel.hatLandShrink };
    case "glasses":
      return { scale: feel.glassesLandSwell, y: feel.glassesLandDrop };
    case "neck":
      return { turn: feel.neckLandTurn, scale: feel.neckLandSwell };
    case "face":
      return { scale: feel.faceLandSwell };
    case "seat":
      return { y: feel.seatLandDrop, scale: feel.seatLandSwell };
    default:
      return slot satisfies never;
  }
}

/** Returns whether a thing worn in a slot lands with its whole weight, squashing the fur the feel's whole squash: a hat on it, or the fuzzball on a seat. */
function landsHeavily(slot: WornSlot): boolean {
  return slot === "hat" || slot === "seat";
}

/**
 * Returns the moment a thing is put on in, or swapped for the one worn:
 * flown from the tapped tile, or, with no tile to fly from, on at once.
 */
export function wearMoment(
  slot: WornSlot,
  thing: Worn,
  liked: boolean,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const { tile } = stage;
  if (tile === undefined) {
    return wornAtOnce(liked, stage, feel);
  }
  const draft = new MomentDraft(stage.was, feel);
  const landsAt = feel.pressMs + feel.flyMs;
  fly(draft, thing, tile, slot, feel);
  draft.show(landsAt, stage.is);
  land(draft, slot, thing, liked, stage, landsAt, feel);
  return draft.finish();
}

/** Returns the moment a thing goes on in without flying, the eyes blinking as it appears. */
export function wornAtOnce(
  liked: boolean,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const draft = new MomentDraft(stage.is, feel);
  blinkAt(draft, 0, liked, feel);
  return draft.finish();
}

/** Writes a thing flying from its tile to where it is worn, the eyes on the tile as it is pressed and following it as it flies. */
function fly(
  draft: MomentDraft,
  thing: Worn,
  tile: At,
  slot: WornSlot,
  feel: FeelTuning,
): void {
  const fromMs = feel.pressMs;
  const untilMs = fromMs + feel.flyMs;
  const to = wornAt(thing);
  const along = (ms: number): number =>
    eased("inOut", (ms - fromMs) / feel.flyMs);
  const placeAt = (ms: number): At => {
    const f = along(ms);
    return [
      lerp(tile[0], to[0], f),
      lerp(tile[1], to[1], f) - feel.flyArc * eased("bump", f),
    ];
  };
  const track = new TrackDraft();
  track
    .of("x")
    .jump(fromMs, tile[0] - to[0])
    .move(fromMs, feel.flyMs, 0, "inOut");
  track.of("y").trace(fromMs, untilMs, (ms) => placeAt(ms)[1] - to[1]);
  track
    .of("scale")
    .jump(fromMs, feel.flyFrom)
    .move(fromMs, feel.flyMs, 1, "inOut");
  track
    .of("turn")
    .jump(fromMs, feel.flyTurn)
    .move(fromMs, feel.flyMs, 0, "inOut");
  draft.fly(thing, fromMs, untilMs, track.track());
  const [gazeX, gazeY] = gazeAt(tile, feel);
  draft.gaze(0, 0, gazeX, gazeY, "linear");
  draft.gazeX.trace(fromMs, untilMs, (ms) => gazeAt(placeAt(ms), feel)[0]);
  draft.gazeY.trace(fromMs, untilMs, (ms) => gazeAt(placeAt(ms), feel)[1]);
  draft.face(fromMs, "wide");
  if (slot === "seat") {
    draft.body
      .of("y")
      .trace(
        fromMs,
        untilMs,
        (ms) => -feel.seatLift * eased("bump", along(ms)),
      );
  }
}

/** Writes a thing landing: the fur squashing and settling, the thing wobbling into place, the eyes blinking, and a hat's or a seat's tufts flying. */
function land(
  draft: MomentDraft,
  slot: WornSlot,
  thing: Worn,
  liked: boolean,
  stage: StageAtTap,
  atMs: number,
  feel: FeelTuning,
): void {
  const weight = landsHeavily(slot) ? 1 : feel.landLight;
  draft.body
    .of("squash")
    .move(
      atMs,
      feel.landMs,
      1 - feel.squash * weight * feel.landWobble,
      "wobble",
    );
  const swings = landingSwings(slot, feel);
  const worn = draft.worn(slot);
  for (const channel of CHANNELS) {
    const swing = swings[channel];
    if (swing !== undefined) {
      worn
        .of(channel)
        .move(atMs, feel.landMs, AT_REST[channel] + swing, "wobble");
    }
  }
  blinkAt(draft, atMs, liked, feel);
  if (slot === "hat") {
    draft.gaze(atMs, 0, 0, -feel.hatGlanceUp, "linear");
    draft.gaze(atMs + feel.hatGlanceMs, 0, 0, 0, "linear");
    draft.unpress(atMs, atMs + feel.landMs);
  } else {
    draft.gaze(atMs, 0, 0, 0, "linear");
  }
  const dye = stage.is.look.dye;
  if (slot === "hat") {
    draft.effect({
      kind: "fluff",
      atMs,
      at: [0, feel.hatFluffY],
      dyes: [dye],
      count: feel.hatFluff,
      lifeMs: feel.fluffMs,
      speed: feel.hatFluffSpeed,
      rise: feel.hatFluffRise,
      spread: [-feel.hatFluffSpread, feel.hatFluffSpread],
      seed: thing.id.length * feel.hatFluffSeed,
    });
  } else if (slot === "seat") {
    draft.effect({
      kind: "fluff",
      atMs,
      at: [0, feel.seatFluffY],
      dyes: [dye],
      count: feel.seatFluff,
      lifeMs: feel.fluffMs,
      speed: feel.seatFluffSpeed,
      rise: 0,
      spread: [feel.seatFluffFrom, feel.seatFluffTo],
      seed: thing.id.length * feel.seatFluffSeed,
    });
  }
}

/** Writes the eyes blinking as a thing lands, then happy for a while where it grants a wish. */
function blinkAt(
  draft: MomentDraft,
  atMs: number,
  liked: boolean,
  feel: FeelTuning,
): void {
  const openAt = atMs + feel.blinkMs;
  draft.face(atMs, "blink");
  if (liked) {
    draft.face(openAt, "happy").face(openAt + feel.happyMs, "rest");
  } else {
    draft.face(openAt, "rest");
  }
}
