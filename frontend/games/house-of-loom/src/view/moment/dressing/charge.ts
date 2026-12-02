// The fur's static stepped, as the sketch's charge() plays it: the charge
// springing past its new level and back, the fur squashing as it rises or
// stretching as it calms, the eyes shut as it calms, or wide and the
// fuzzball leaning as it goes Frizzy; and a finger lifting from a hold, as
// its hold() plays one, the charge springing from where the hold left it to
// the level it reached. Each flickers the sparks about Frizzy fur at a
// charge's pace for as long as the sketch plays it.

import { lerp } from "@fz/core/math";
import type { Charge } from "../../../rules/catalog/charges";
import { MomentDraft, type StageAtTap } from "../build";
import { eased } from "../easing";
import type { FeelTuning } from "../feel";
import type { Moment } from "../moment";
import type { SoundName } from "../../sounds/sounds";

/** The fur's highest charge, Frizzy's, its place in the catalog's charges. */
export const FRIZZY: Charge = 3;

/** The charge past which a hold leans the fuzzball, Fluffy's, its place in the catalog's charges. */
export const FLUFFY: Charge = 2;

/** The sound the fur's static makes stepping up to each charge, and calming, as it does stepping down to any. */
export const CHARGE_SOUNDS = [
  "calm",
  "charge-1",
  "charge-2",
  "charge-3",
] as const satisfies Readonly<Record<Charge, SoundName>>;

/** Returns the moment the fur's charge steps in, from the level the stage showed to the one it shows. */
export function chargeMoment(stage: StageAtTap, feel: FeelTuning): Moment {
  const draft = new MomentDraft(stage.is, feel);
  const was = stage.was.look.charge;
  const is = stage.is.look.charge;
  const up = is > was;
  const ms = feel.chargeMs;
  draft.plays(0, chargeSound(was, is));
  draft.charge.trace(0, ms, (at) =>
    Math.max(
      0,
      Math.min(feel.chargeMost, lerp(was, is, eased("settle", at / ms))),
    ),
  );
  draft.body
    .of("squash")
    .move(0, ms, 1 + (up ? feel.chargeSquash : -feel.chargeSquash), "wobble");
  if (up && is === FRIZZY) {
    const leanMs = feel.frizzTiltFor * ms;
    draft.body
      .of("turn")
      .trace(
        0,
        leanMs,
        (at) =>
          feel.frizzTilt *
          Math.sin(at / feel.frizzTiltRadianMs) *
          (1 - at / leanMs),
      );
    draft.face(0, "wide").face(feel.frizzWideFor * ms, "rest");
  } else if (!up) {
    draft.face(0, "blink").face(feel.calmBlinkFor * ms, "rest");
  }
  flicker(draft, feel);
  return draft.finish();
}

/**
 * Returns the moment a finger lifts from the fuzzball in: its charge
 * springing from where the hold left it, between levels, to the level it
 * reached, the fur wobbling, and the eyes wide a while where it is Frizzy;
 * the charging sound cut short, and the level's sounding where it rose.
 */
export function letGoMoment(
  held: number,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const draft = new MomentDraft(stage.is, feel);
  const reached = stage.is.look.charge;
  const ms = feel.chargeMs;
  letGoSounds(draft, stage);
  draft.charge.jump(0, held).move(0, ms, reached, "settle");
  draft.body.of("squash").move(0, ms, 1 + feel.letGoSquash, "wobble");
  if (reached === FRIZZY) {
    draft.face(0, "wide").face(feel.letGoWideFor * ms, "rest");
  }
  flicker(draft, feel);
  return draft.finish();
}

/** Writes the sparks about Frizzy fur flickering at a charge's pace for as long as the sketch plays a charge. */
function flicker(draft: MomentDraft, feel: FeelTuning): void {
  draft.effect({
    kind: "sparks",
    atMs: 0,
    untilMs: feel.chargeLasts * feel.chargeMs,
  });
}

/** Returns the sound the fur's static makes stepping from a level to another: rising to the new level's, or calming. */
export function chargeSound(was: Charge, is: Charge): SoundName {
  return is > was ? CHARGE_SOUNDS[is] : "calm";
}

/** Writes the charging sound cut short at the tap where it lets go of a hold. */
export function stopsCharging(draft: MomentDraft, stage: StageAtTap): void {
  if (stage.held !== undefined) {
    draft.stops(0, "charging");
  }
}

/** Writes the charging sound cut short as a finger lifts, and the level the hold reached sounding where the fur rose. */
export function letGoSounds(draft: MomentDraft, stage: StageAtTap): void {
  const was = stage.was.look.charge;
  const is = stage.is.look.charge;
  stopsCharging(draft, stage);
  if (is > was) {
    draft.plays(0, chargeSound(was, is));
  }
}
