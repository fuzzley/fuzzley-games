// A thing put in its spot of a room, as the sketch's furnish() and
// landing() play it once its tile has dipped: walls or a floor washing in,
// a rug spreading past its size and back, a thing hung sliding down and
// swinging, and furniture dropping in and squashing as it settles, the
// fuzzball bumped up as it lands beside it, and happy where it grants a
// wish; with Less motion, the thing in its spot at once, sounding, the eyes
// happy as long; and in either motion a thing taken out of its spot, at
// once, sounding.

import type { SpotId } from "../../../rules/catalog/spots";
import type { SoundName } from "../../sounds/sounds";
import { MomentDraft, type StageAtTap, type TrackDraft } from "../build";
import type { FeelTuning } from "../feel";
import type { Moment } from "../moment";

/** A way a thing comes into its spot: washing in, spreading out, hung and sliding down, or dropped. */
type Landing = "wash" | "spread" | "hang" | "drop";

/** How a thing comes into each spot, as the sketch's landing() has it: walls and a floor wash in, a rug spreads, what its HUNG spots hold hangs, and furniture drops. */
const LANDS_BY = {
  walls: "wash",
  floor: "wash",
  window: "hang",
  hanging: "hang",
  above: "hang",
  rug: "spread",
  big: "drop",
  corner: "drop",
} as const satisfies Readonly<Record<SpotId, Landing>>;

/** The sound a thing makes as it lands in each spot, as the sketch's LANDS has it. */
export const LANDING_SOUNDS = {
  walls: "paint",
  floor: "floor-on",
  window: "window-on",
  hanging: "hang",
  above: "above-on",
  rug: "rug-on",
  big: "place",
  corner: "place",
} as const satisfies Readonly<Record<SpotId, SoundName>>;

/** Returns whether a spot's thing lies flat on the wall or the floor, as walls, a floor and a rug do. */
export function liesFlat(spot: SpotId): boolean {
  return LANDS_BY[spot] === "wash" || LANDS_BY[spot] === "spread";
}

/**
 * Writes a spot's thing landing from a time, as the sketch's landing()
 * plays it, each about its middle: before then, from the tap, walls or a
 * floor shown faintly, and anything else hidden, above its place where it
 * slides or drops, or small where it spreads.
 */
export function landIn(
  draft: MomentDraft,
  spot: SpotId,
  fromMs: number,
  feel: FeelTuning,
): void {
  const track = draft.spot(spot, "middle");
  switch (LANDS_BY[spot]) {
    case "wash":
      track
        .of("fade")
        .jump(0, 1 - feel.washFrom)
        .move(fromMs, feel.washMs, 0, "out");
      return;
    case "spread":
      track
        .of("scale")
        .jump(0, feel.rugFrom)
        .move(fromMs, feel.rugMs, 1, "settle");
      showsFrom(track, fromMs, feel.landFadeInMs);
      return;
    case "hang":
      track
        .of("y")
        .jump(0, -feel.dropHeight)
        .move(fromMs, feel.dropMs, 0, "out");
      track
        .of("turn")
        .move(
          fromMs + feel.dropMs,
          feel.roomSettleMs,
          spot === "above" ? feel.hangSwingAbove : feel.hangSwing,
          "wobbleTwice",
        );
      showsFrom(track, fromMs, feel.hangFadeInMs);
      return;
    case "drop":
      track
        .of("y")
        .jump(0, -feel.dropHeight)
        .move(fromMs, feel.dropMs, 0, "in");
      track
        .of("scale")
        .move(
          fromMs + feel.dropMs,
          feel.roomSettleMs,
          1 - feel.dropSquash,
          "wobble",
        );
      showsFrom(track, fromMs, feel.landFadeInMs);
      return;
  }
}

/** Writes a thing hidden from the tap until a time, then showing over a while. */
function showsFrom(track: TrackDraft, fromMs: number, ms: number): void {
  track.of("fade").jump(0, 1).move(fromMs, ms, 0, "linear");
}

/** Returns when, from the tap, a thing put in a spot starts to come in: once its tile has dipped. */
function comesInAtMs(feel: FeelTuning): number {
  return feel.pressMs;
}

/** Returns when, from the tap, a thing put in a spot has had a drop's while to come in: when furniture has dropped, a thing hung has come down, and any thing put in settles from. */
function droppedAtMs(feel: FeelTuning): number {
  return comesInAtMs(feel) + feel.dropMs;
}

/** Returns when, from the tap, a thing put in a spot has landed, which its sound and a visit's cheer play from: as it starts to come in where it lies flat, and once it has dropped where not, as the sketch's denTile() has it. */
export function landedAtMs(spot: SpotId, feel: FeelTuning): number {
  return liesFlat(spot) ? comesInAtMs(feel) : droppedAtMs(feel);
}

/**
 * Returns the moment a thing is put in its spot in, in place of what the
 * spot held, which is gone at the tap: landing once its tile has dipped,
 * sounding as it shows where it lies flat and as it lands where not, the
 * fuzzball bumped up where furniture lands beside it, and happy from then
 * until the moment ends where it grants a wish.
 */
export function furnishMoment(
  spot: SpotId,
  liked: boolean,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const draft = new MomentDraft(stage.is, feel);
  const fromMs = comesInAtMs(feel);
  const landsAt = droppedAtMs(feel);
  const endsAt = landsAt + feel.roomSettleMs + feel.furnishRestMs;
  landIn(draft, spot, fromMs, feel);
  draft.plays(landedAtMs(spot, feel), LANDING_SOUNDS[spot]);
  if (LANDS_BY[spot] === "drop") {
    draft.body.of("y").move(landsAt, feel.bumpMs, -feel.bumpUp, "bump");
  }
  if (liked) {
    draft.face(landsAt, "happy").face(endsAt, "rest");
  }
  return draft.restsAt(endsAt).finish();
}

/** Returns the moment a thing is put in its spot in with Less motion: there at once, sounding as it lands, and happy as long as in Full motion where it grants a wish. */
export function placedAtOnce(
  spot: SpotId,
  liked: boolean,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const draft = new MomentDraft(stage.is, feel).plays(0, LANDING_SOUNDS[spot]);
  if (liked) {
    draft.face(0, "happy").face(feel.roomSettleMs + feel.furnishRestMs, "rest");
  }
  return draft.finish();
}

/** Returns the moment a spot's thing is taken out in, at once, a rug rolled up and anything else lifted out. */
export function takenOutMoment(
  spot: SpotId,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const draft = new MomentDraft(stage.is, feel);
  return draft.plays(0, spot === "rug" ? "rug-off" : "place-off").finish();
}
