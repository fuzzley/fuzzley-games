// The small moments of a tap: a hop at a tap on the fuzzball, as the
// sketch's hop() plays it, happy, sounding as it lands; a shake of the head
// at a tap that does nothing, as its refusal() plays it, the eyes shut; and
// a picture taken, as its picture() plays it, the stage flashing and the
// eyes happy, its shutter sounding and then its print.

import { MomentDraft, type StageAtTap } from "../build";
import type { FeelTuning } from "../feel";
import type { Moment } from "../moment";
import { stopsCharging } from "./charge";

/** Returns the moment the fuzzball hops in at a tap, happy as it hops, the charging sound cut short where the tap lets go of a hold. */
export function hopMoment(stage: StageAtTap, feel: FeelTuning): Moment {
  const draft = new MomentDraft(stage.is, feel);
  const ms = feel.hopMs;
  stopsCharging(draft, stage);
  draft.plays(ms, "hop");
  draft.body.of("y").trace(0, ms, (at) => {
    const t = at / ms;
    return -feel.hopLift * t * (1 - t);
  });
  draft.face(0, "happy").face(ms, "rest");
  return draft.finish();
}

/** Returns the moment the fuzzball shakes its head in at a tap that does nothing, its eyes shut. */
export function refusalMoment(stage: StageAtTap, feel: FeelTuning): Moment {
  const draft = new MomentDraft(stage.is, feel).plays(0, "miss");
  const ms = feel.refusalMs;
  draft.body
    .of("turn")
    .trace(
      0,
      ms,
      (at) =>
        feel.refusalTurn * Math.sin(at / feel.refusalRadianMs) * (1 - at / ms),
    );
  draft.face(0, "blink").face(feel.refusalBlinkMs, "rest");
  return draft.finish();
}

/** Returns the moment a picture is taken in, the stage flashing once and the eyes happy. */
export function pictureMoment(stage: StageAtTap, feel: FeelTuning): Moment {
  const draft = new MomentDraft(stage.is, feel);
  draft.effect({ kind: "flash", atMs: 0, lifeMs: feel.flashMs });
  draft.plays(0, "shutter").plays(feel.flashMs, "print");
  draft.face(0, "happy").face(feel.pictureHappyMs, "rest");
  return draft.finish();
}
