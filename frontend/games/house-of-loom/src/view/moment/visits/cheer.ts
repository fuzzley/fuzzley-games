// A wish granted, as the sketch's wish() plays it and its cheer() spaces
// them: a while after the change lands, the fuzzball crouches a little,
// its wish's bell ringing, hops, a ring widening from it, and lands with a
// wobble, its eyes happy. Each wish one change grants is cheered a gap
// after the one before, its hop going on from where the last left the
// fuzzball, where the sketch's starts again from the ground, and the chord
// sounds once all 3 are granted.

import { valueAt } from "@fz/core/keyframes";
import { lerp } from "@fz/core/math";
import { itemAt } from "@fz/core/records";
import type { Judged } from "../../../rules/judge/judged";
import type { SoundName } from "../../sounds/sounds";
import { eased, hopArc } from "../easing";
import type { FeelTuning } from "../feel";
import type { Motion } from "../less_motion";
import type { Moment } from "../moment";
import { LayerDraft, laidOver, startedBefore } from "./layer";

/** The bell each wish granted rings, by how many of the visit's wishes it leaves granted: a ladder rising from the first. */
const WISH_BELLS = [
  "wish-1",
  "wish-2",
  "wish-3",
] as const satisfies readonly SoundName[];

/**
 * Returns a moment with the wishes a change granted cheered over it, from
 * when the change lands: each a gap after the one before, ringing the bell
 * of how many it leaves granted, and the chord where they leave all 3; in
 * Full motion a hop with a ring, and with Less motion the eyes alone.
 *
 * @throws {RangeError} Where the visit judged grants fewer wishes than the
 *   change does.
 */
export function cheered(
  moment: Moment,
  ticked: number,
  judged: Judged,
  landedMs: number,
  feel: FeelTuning,
  motion: Motion,
): Moment {
  let played = moment;
  for (let index = 0; index < ticked; index++) {
    const atMs = landedMs + feel.cheerAfterMs + index * feel.cheerGapMs;
    const bell = itemAt(WISH_BELLS, judged.stars - ticked + index);
    const draft = cheer(played, atMs, feel, motion).plays(atMs, bell);
    if (index === ticked - 1 && judged.granted.every(Boolean)) {
      draft.plays(atMs + feel.cheerGapMs + feel.perfectAfterMs, "perfect");
    }
    played = laidOver(played, draft.layer(), feel);
  }
  return played;
}

/** Returns a layer being written that cheers one wish over a moment from a time: the eyes happy, and in Full motion a crouch, a hop from wherever the moment left the fuzzball, a ring and a landing. */
function cheer(
  moment: Moment,
  atMs: number,
  feel: FeelTuning,
  motion: Motion,
): LayerDraft {
  const draft = new LayerDraft()
    .face(atMs, "happy")
    .face(atMs + feel.happyMs + feel.cheerHappyMoreMs, "rest");
  if (motion === "less") {
    return draft;
  }
  const hopsAt = atMs + feel.cheerCrouchMs;
  const landsAt = hopsAt + feel.hopMs;
  draft.body
    .of("squash")
    .move(atMs, feel.cheerCrouchMs, 1 - feel.cheerCrouch, "linear")
    .jump(hopsAt, 1)
    .move(landsAt, feel.cheerLandMs, 1 + feel.cheerLandSquash, "wobble");
  const from = yAt(moment, hopsAt);
  draft.body.of("y").trace(hopsAt, landsAt, (ms) => {
    const t = (ms - hopsAt) / feel.hopMs;
    return lerp(from, 0, t) - hopArc(t, feel.hopHeight);
  });
  draft.effect({
    kind: "ring",
    atMs: hopsAt,
    at: [0, 0],
    from: feel.ringFrom,
    to: feel.ringTo,
    lifeMs: feel.ringMs,
  });
  return draft;
}

/** Returns how far down a moment has moved the fuzzball at a time by the keys started before it, which a hop beginning then takes it on from. */
function yAt(moment: Moment, ms: number): number {
  return valueAt(0, startedBefore(moment.body.y ?? [], ms), ms, eased);
}
