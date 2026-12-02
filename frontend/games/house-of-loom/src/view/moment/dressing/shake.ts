// Shake off, as the sketch's act() plays it: the fuzzball shuts its eyes
// and shakes, leaning one way and the other, dying away, its clingers gone
// partway through.

import { MomentDraft, type StageAtTap } from "../build";
import type { FeelTuning } from "../feel";
import type { Moment } from "../moment";

/** Returns the moment the fuzzball shakes its clingers off in. */
export function shakeMoment(stage: StageAtTap, feel: FeelTuning): Moment {
  const draft = new MomentDraft(stage.was, feel);
  const ms = feel.shakeOffMs;
  draft.show(feel.shakeOffAtMs, stage.is);
  draft.body
    .of("turn")
    .trace(
      0,
      ms,
      (at) =>
        feel.shakeOffTurn *
        Math.sin(at / feel.shakeOffRadianMs) *
        (1 - at / ms),
    );
  draft.face(0, "blink").face(feel.shakeOffBlinkMs, "rest");
  return draft.finish();
}
