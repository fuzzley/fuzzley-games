// A visit begun, as the sketch's hopIn() begins it and its arrive() plays
// it: where a visit was in play, the fuzzball before it hops off first, as
// the sketch's leave() plays it, the visitor's hops played back faster and
// turned about, happy, sounding its goodbye. Then the doorbell rings, the
// visitor says hello and hops in from the side in 3 hops, each shorter,
// lower and quicker than the last, leaning into them, its fur trailing,
// lands with a wobble, happy a while, and its card rises. The stage shows
// the room the visit is played in from the tap, as the sketch's does, so a
// guest hops into the Guest room, past the one before hopping off there.
// The visitor takes the stage as it first shows, the one before gone.
// With Less motion the visitor shows at once, its card with it, and the
// eyes and the sounds play as in Full motion.

import type { Change } from "../../../rules/game/change";
import { MomentDraft, type StageAtTap } from "../build";
import { hopArc } from "../easing";
import type { FeelTuning } from "../feel";
import type { CardShown, Moment } from "../moment";

/** Describes a visit begun. */
export type Beginning = Extract<Change, { readonly kind: "begin" }>;

/** Describes one of the 3 hops a visitor arrives in: how long it takes, how far across it carries the visitor and how high it lifts it. */
interface Hop {
  readonly ms: number;
  readonly far: number;
  readonly high: number;
}

/** Returns the moment a visit begins in: the fuzzball before it hopping off, where one was in play, and the visitor hopping in, then its card rising. */
export function arriveMoment(
  change: Beginning,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const { left } = change;
  const hops = hopsIn(feel);
  if (left === undefined) {
    const draft = new MomentDraft(stage.is, feel).arrives(0);
    hopIn(draft, 0, hops, feel);
    return draft.finish();
  }
  const draft = new MomentDraft({ look: left, decor: stage.is.decor }, feel);
  hopOff(draft, hops, feel);
  draft.show(feel.leaveMs, stage.is).arrives(feel.leaveMs);
  hopIn(draft, feel.leaveMs, hops, feel);
  return draft.finish();
}

/** Returns the moment a visit begins in with Less motion: the visitor and its card at once, the eyes and the sounds as in Full motion. */
export function arrivedAtOnce(
  change: Beginning,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const draft = new MomentDraft(stage.is, feel).arrives(0);
  let atMs = 0;
  if (change.left !== undefined) {
    draft.plays(0, "goodbye");
    atMs = feel.leaveMs;
  }
  greets(draft, atMs, hopsIn(feel), feel);
  draft.card(cardRising(0, 0));
  return draft.finish();
}

/** Returns the 3 hops a visitor arrives in, in order. */
function hopsIn(feel: FeelTuning): readonly Hop[] {
  return [
    {
      ms: feel.hopInFirstMs,
      far: feel.hopInFirstFar,
      high: feel.hopInFirstHigh,
    },
    {
      ms: feel.hopInSecondMs,
      far: feel.hopInSecondFar,
      high: feel.hopInSecondHigh,
    },
    {
      ms: feel.hopInThirdMs,
      far: feel.hopInThirdFar,
      high: feel.hopInThirdHigh,
    },
  ];
}

/** Returns how long a visitor's hops take, all 3. */
function hoppingMs(hops: readonly Hop[]): number {
  return hops.reduce((sum, hop) => sum + hop.ms, 0);
}

/**
 * Returns where a visitor hopping in is a while after it sets off, as the
 * sketch's arrive() places it: how far across from where it lands, and how
 * high it is lifted.
 */
function hoppedAt(
  ms: number,
  hops: readonly Hop[],
): readonly [across: number, lift: number] {
  let across = hops.reduce((sum, hop) => sum + hop.far, 0);
  let lift = 0;
  let startMs = 0;
  for (const hop of hops) {
    const t = (ms - startMs) / hop.ms;
    if (t >= 1) {
      across -= hop.far;
    } else if (t >= 0) {
      across -= hop.far * t;
      lift = hopArc(t, hop.high);
    }
    startMs += hop.ms;
  }
  return [across, lift];
}

/** Writes the fuzzball before a visitor hopping off: the visitor's hops played back faster, turned about, happy, sounding its goodbye. */
function hopOff(
  draft: MomentDraft,
  hops: readonly Hop[],
  feel: FeelTuning,
): void {
  const hopsMs = hoppingMs(hops);
  const at = (ms: number): readonly [number, number] =>
    hoppedAt(hopsMs - ms * feel.leaveSpeed, hops);
  draft.body.of("x").trace(0, feel.leaveMs, (ms) => -at(ms)[0]);
  draft.body.of("y").trace(0, feel.leaveMs, (ms) => -at(ms)[1]);
  draft.body.of("squash").jump(0, 1 + feel.hopInStretch);
  draft.body.of("turn").jump(0, -feel.hopInTurn);
  draft.fur.of("turn").jump(0, feel.hopInSway);
  draft.face(0, "happy").face(feel.leaveMs, "rest");
  draft.plays(0, "goodbye");
}

/** Writes a visitor hopping in from a time: its 3 hops, leaning into them, its fur trailing, a wobble as it lands, happy a while, its card rising, and its doorbell, hello and hops sounding. */
function hopIn(
  draft: MomentDraft,
  atMs: number,
  hops: readonly Hop[],
  feel: FeelTuning,
): void {
  const landsAt = atMs + hoppingMs(hops);
  draft.body.of("x").trace(atMs, landsAt, (ms) => hoppedAt(ms - atMs, hops)[0]);
  draft.body
    .of("y")
    .trace(atMs, landsAt, (ms) => -hoppedAt(ms - atMs, hops)[1]);
  draft.body
    .of("squash")
    .jump(atMs, 1 + feel.hopInStretch)
    .jump(landsAt, 1)
    .move(
      landsAt,
      feel.hopInLandMs,
      1 - feel.hopInLandSquash * feel.landWobble,
      "wobble",
    );
  draft.body.of("turn").jump(atMs, feel.hopInTurn).jump(landsAt, 0);
  draft.fur.of("turn").jump(atMs, feel.hopInSway).jump(landsAt, 0);
  greets(draft, atMs, hops, feel);
  const cardMs = landsAt + feel.cardAfterHopsMs;
  draft.card(cardRising(cardMs, feel.cardRiseMs));
}

/** Writes what a visitor arriving from a time sounds and how its eyes look, in either motion: its doorbell, hello and each hop landing, and happy a while once it has landed. */
function greets(
  draft: MomentDraft,
  atMs: number,
  hops: readonly Hop[],
  feel: FeelTuning,
): void {
  draft.plays(atMs, "bell").plays(atMs + feel.helloAfterMs, "hello");
  let landsAt = atMs;
  for (const hop of hops) {
    landsAt += hop.ms;
    draft.plays(landsAt, "hop");
  }
  draft.face(landsAt, "happy").face(landsAt + feel.hopInHappyMs, "rest");
}

/** Returns a visitor's card, rising from a time over a while, with no stars and no gift. */
function cardRising(fromMs: number, ms: number): CardShown {
  return { fromMs, untilMs: fromMs + ms, litMs: [], giftMs: undefined };
}
