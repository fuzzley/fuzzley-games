// A new cut, as the sketch's cut() plays it: the fur pulling in and
// squashing, the eyes shut, then the new cut springing out past its charge
// and back, the fur wobbling and the eyes happy, as the trimmings fly and
// fall.

import { MomentDraft, type StageAtTap } from "../build";
import { eased } from "../easing";
import type { FeelTuning } from "../feel";
import type { Moment } from "../moment";

/** The angles trimmings fly between, in degrees clockwise from straight up: every way. */
const EVERY_WAY = [0, 360] as const;

/** Returns the moment the fur is given a new cut in. */
export function cutMoment(stage: StageAtTap, feel: FeelTuning): Moment {
  const draft = new MomentDraft(stage.was, feel);
  const inMs = feel.cutInMs;
  const outMs = feel.cutOutMs;
  const was = stage.was.look.charge;
  const is = stage.is.look.charge;
  draft.charge
    .trace(0, inMs, (ms) =>
      Math.max(0, was - feel.cutPull * eased("in", ms / inMs)),
    )
    .jump(inMs, Math.max(0, is - feel.cutPull))
    .move(inMs, outMs, is, "settle");
  draft.body
    .of("squash")
    .move(0, inMs, 1 - feel.cutSquash, "in")
    .jump(inMs, 1)
    .move(inMs, outMs, 1 + feel.cutSquash, "wobble");
  draft
    .face(0, "blink")
    .face(inMs + feel.cutBlinkFor * outMs, "happy")
    .face(inMs + feel.cutHappyFor * outMs, "rest");
  draft.show(inMs, stage.is);
  draft.effect({
    kind: "fluff",
    atMs: feel.trimmingsAtMs,
    at: [0, feel.trimmingsY],
    dyes: [stage.is.look.dye],
    count: feel.trimmings,
    lifeMs: feel.trimmingsMs,
    speed: feel.trimmingsSpeed,
    rise: 0,
    spread: EVERY_WAY,
    seed: stage.is.look.cut.length * feel.trimmingsSeed,
  });
  return draft.finish();
}
