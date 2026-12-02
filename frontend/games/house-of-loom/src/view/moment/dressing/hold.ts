// A finger held on the fuzzball, as the sketch's hold() plays it while the
// finger is down: the fur charging a level at a time up to Frizzy, squashed
// under the finger and trembling, crackling past a level, the fuzzball
// leaning one way and the other past Fluffy and its eyes wide past a little
// more, the sparks about Frizzy fur flickering at a charge's pace, until
// the finger lifts.
//
// The lean and the crackles start as the charge passes their levels, the
// lean from straight, where the sketch's swing and crackle on the touch's
// clock and pop in partway through.

import type { Charge } from "../../../rules/catalog/charges";
import { MomentDraft, type StageAtTap } from "../build";
import type { FeelTuning } from "../feel";
import type { Moment } from "../moment";
import { FLUFFY, FRIZZY } from "./charge";

/**
 * Returns the moment a finger held on the fuzzball plays while it stays
 * down, from the charge the fur had, for as long as a hold plays at the
 * most; the finger lifting lands it, its charge springing in the moment
 * that follows.
 */
export function holdMoment(
  from: Charge,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const draft = new MomentDraft(stage.is, feel);
  const untilMs = feel.holdMostMs;
  const reaches = (charge: number): number =>
    Math.max(0, (charge - from) * feel.holdALevelMs);
  if (from < FRIZZY) {
    draft.charge.move(0, reaches(FRIZZY), FRIZZY, "linear");
  }
  draft.body
    .of("squash")
    .swing(
      0,
      untilMs,
      2 * Math.PI * feel.holdTrembleRadianMs,
      feel.holdSquash,
      () => feel.holdTremble,
    );
  draft.body
    .of("turn")
    .swing(
      reaches(FLUFFY),
      untilMs,
      2 * Math.PI * feel.holdTiltRadianMs,
      0,
      () => feel.holdTilt,
    );
  for (
    let atMs = reaches(feel.holdCrackleAbove);
    atMs + feel.crackleMs <= untilMs;
    atMs += feel.holdCrackleEveryMs
  ) {
    draft.effect({ kind: "crackle", atMs, at: [0, feel.holdCrackleY] });
  }
  draft.effect({ kind: "sparks", atMs: 0, untilMs });
  draft.face(reaches(feel.holdWideAbove), "wide");
  draft.restsAt(untilMs);
  return draft.finish();
}
