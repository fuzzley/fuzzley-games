// A whole look changed at once, as the sketch's surprise() plays Surprise
// me, Restart and a look worn again from the album: everything worn
// shrinking and fading away as the fur squashes in a cloud of fluff, the
// eyes wide, then the new look landing a thing at a time, each springing
// on from small, its fur's charge springing up and the fur wobbling, the
// eyes blinking, then happy.

import { WORN_SLOTS } from "../../../rules/catalog/slots";
import type { AllAtOnce } from "../../../rules/game/change";
import { MomentDraft, type StageAtTap, type TrackDraft } from "../build";
import type { FeelTuning } from "../feel";
import type { Moment } from "../moment";
import type { SoundName } from "../../sounds/sounds";
import { EVERY_WAY } from "./places";

/** A way of changing a whole look at once that plays it puffing away and landing anew: all but Undo, which steps back at once. */
export type MadeOver = Exclude<AllAtOnce, "undo">;

/** The sound each way of changing a whole look at once makes as it starts, or none for a look worn again from the album, its button sounding. */
export const MADE_OVER_SOUNDS = {
  undo: "undo",
  restart: "restart",
  surprise: "surprise",
  album: undefined,
} as const satisfies Readonly<Record<AllAtOnce, SoundName | undefined>>;

/**
 * Returns the moment a whole look is changed in at once, puffing away and
 * landing anew, sounding as it starts where its way of changing it sounds,
 * the eyes happy as long as the sketch plays that way: Surprise me's longer
 * than Restart's and the album's.
 */
export function surpriseMoment(
  how: MadeOver,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const draft = new MomentDraft(stage.was, feel);
  const sound = MADE_OVER_SOUNDS[how];
  if (sound !== undefined) {
    draft.plays(0, sound);
  }
  const was = stage.was.look;
  const is = stage.is.look;
  const poofMs = feel.poofMs;
  for (const slot of WORN_SLOTS) {
    if (was[slot] !== undefined) {
      puffAway(draft.worn(slot), feel);
    }
  }
  was.clingers.forEach((_, index) => {
    puffAway(draft.clinger(index), feel);
  });
  draft.body
    .of("squash")
    .move(0, poofMs, 1 - feel.poofSquash, "in")
    .jump(poofMs, 1)
    .move(poofMs, feel.surpriseWobbleMs, 1 + feel.surpriseSquash, "wobble");
  draft
    .face(0, "wide")
    .face(poofMs, "blink")
    .face(poofMs + feel.surpriseBlinkMs, "happy")
    .face(
      poofMs +
        (how === "surprise"
          ? feel.surpriseHappyUntilMs
          : feel.madeOverHappyUntilMs),
      "rest",
    );
  draft.show(poofMs, stage.is);
  WORN_SLOTS.forEach((slot, order) => {
    if (is[slot] !== undefined) {
      arrive(draft.worn(slot), order, feel);
    }
  });
  is.clingers.forEach((_, index) => {
    arrive(draft.clinger(index), WORN_SLOTS.length + index, feel);
  });
  draft.charge
    .jump(poofMs, Math.max(0, is.charge - feel.surpriseChargeDrop))
    .move(poofMs, feel.arriveMs, is.charge, "settle");
  draft.effect({
    kind: "fluff",
    atMs: feel.poofCloudAtMs,
    at: [0, 0],
    dyes: [is.dye],
    count: feel.poofTufts,
    lifeMs: feel.poofCloudMs,
    speed: feel.poofSpeed,
    rise: 0,
    spread: EVERY_WAY,
    seed: feel.poofSeed,
  });
  return draft.finish();
}

/** Writes a thing shrinking and fading away as the look puffs away. */
function puffAway(track: TrackDraft, feel: FeelTuning): void {
  track.of("scale").move(0, feel.poofMs, 1 - feel.poofShrink, "in");
  track.of("fade").move(0, feel.poofMs, 1, "in");
}

/** Writes a thing of the new look hidden until its turn to land, a gap after the one before, then springing on from small and showing. */
function arrive(track: TrackDraft, order: number, feel: FeelTuning): void {
  const atMs = feel.poofMs + order * feel.surpriseGapMs;
  track
    .of("scale")
    .jump(feel.poofMs, feel.arriveFrom)
    .move(atMs, feel.arriveMs, 1, "settle");
  track
    .of("fade")
    .jump(feel.poofMs, 1)
    .move(atMs, feel.arriveMs / feel.arriveFadeIn, 0, "linear");
}
