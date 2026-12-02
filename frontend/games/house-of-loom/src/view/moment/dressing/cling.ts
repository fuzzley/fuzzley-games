// A clinger tossed into the fur, as the sketch's cling() plays it: pressed
// on its tile, flown to its place in the fur on a lower arc, spinning and
// growing, the eyes wide and following it, then stuck with a crackle, the
// fur swaying and the clinger wobbling twice, the eyes on it a while and,
// where it grants a wish, happy.

import type { Clung } from "../../../rules/look/look";
import { MomentDraft, type StageAtTap } from "../build";
import type { FeelTuning } from "../feel";
import type { At, Moment } from "../moment";
import { flyIn } from "./flight";
import { clungAt, gazeAt } from "./places";

/**
 * Returns the moment a clinger sticks in: flown from the tapped tile, or,
 * with no tile to fly from, stuck at once with its crackle.
 *
 * @throws {RangeError} for a clinger the look after the tap doesn't wear.
 */
export function clingMoment(
  clinger: Clung,
  liked: boolean,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const { tile } = stage;
  const to = clungAt(clinger);
  const index = stage.is.look.clingers.findIndex(
    (clung) => clung.at === clinger.at,
  );
  if (index < 0) {
    throw new RangeError(
      "A clinger sticks in the look the stage shows after the tap.",
    );
  }
  if (tile === undefined) {
    const draft = new MomentDraft(stage.is, feel).plays(0, "cling");
    stick(draft, index, to, liked, 0, feel);
    return draft.finish();
  }
  const draft = new MomentDraft(stage.was, feel);
  const sticksAt = feel.pressMs + feel.clingFlyMs;
  flyIn(
    draft,
    clinger,
    tile,
    to,
    {
      ms: feel.clingFlyMs,
      arc: feel.clingArc,
      scale: feel.clingFlyFrom / feel.clingerSize,
      turn: feel.clingSpin - clinger.turn,
    },
    feel,
  );
  draft.show(sticksAt, stage.is).plays(sticksAt, "cling");
  stick(draft, index, to, liked, sticksAt, feel);
  return draft.finish();
}

/** Writes a clinger sticking at a time: a crackle where it touches, the fur swaying, the clinger wobbling, the eyes on it a while, then happy where it grants a wish. */
function stick(
  draft: MomentDraft,
  index: number,
  to: At,
  liked: boolean,
  atMs: number,
  feel: FeelTuning,
): void {
  const ms = feel.clingWobbleMs;
  draft.effect({ kind: "crackle", atMs, at: to });
  draft.fur.of("turn").move(atMs, ms, feel.clingSway, "wobbleTwice");
  const clung = draft.clinger(index);
  clung.of("turn").move(atMs, ms, feel.clingWobbleTurn, "wobbleTwice");
  clung.of("scale").move(atMs, ms, 1 + feel.clingWobbleSwell, "wobbleTwice");
  const [gazeX, gazeY] = gazeAt(to, feel);
  draft
    .gaze(atMs, 0, gazeX, gazeY, "linear")
    .gaze(atMs + feel.clingGlanceMs, 0, 0, 0, "linear");
  if (liked) {
    draft.face(atMs, "happy").face(atMs + feel.happyMs, "rest");
  } else {
    draft.face(atMs, "rest");
  }
}
