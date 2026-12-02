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

/** The fur's highest charge, Frizzy's, its place in the catalog's charges. */
export const FRIZZY: Charge = 3;

/** The charge past which a hold leans the fuzzball, Fluffy's, its place in the catalog's charges. */
export const FLUFFY: Charge = 2;

/** Returns the moment the fur's charge steps in, from the level the stage showed to the one it shows. */
export function chargeMoment(stage: StageAtTap, feel: FeelTuning): Moment {
  const draft = new MomentDraft(stage.is, feel);
  const was = stage.was.look.charge;
  const is = stage.is.look.charge;
  const up = is > was;
  const ms = feel.chargeMs;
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
 * reached, the fur wobbling, and the eyes wide a while where it is Frizzy.
 */
export function letGoMoment(
  held: number,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const draft = new MomentDraft(stage.is, feel);
  const reached = stage.is.look.charge;
  const ms = feel.chargeMs;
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
