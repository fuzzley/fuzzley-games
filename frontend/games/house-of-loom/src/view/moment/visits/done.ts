// A visit done, as the sketch's taDa() plays it and its count() times its
// sounds: the fuzzball crouches, trembling, its eyes wide, then jumps in a
// burst of fluff where a wish is granted, happy, and lands with a wobble;
// the visit's card rises, and its stars are counted one at a time, each
// lighting as its sound plays. A first star brings a gift: the loom
// clacks, and then the gift shows on the card. A gift the player has
// already, shown again where every wish is granted, is on the card as it
// rises, and the loom is still. With Less motion the card shows at once
// and the stars are counted the same.

import type { DyeId } from "../../../rules/catalog/dyes";
import type { Change } from "../../../rules/game/change";
import type { SoundName } from "../../sounds/sounds";
import { MomentDraft, type StageAtTap } from "../build";
import { eased, hopArc } from "../easing";
import { EVERY_WAY } from "../dressing/places";
import type { FeelTuning } from "../feel";
import type { CardShown, Moment } from "../moment";

/** Describes a visit judged as the player says it is done. */
export type Judging = Extract<Change, { readonly kind: "judged" }>;

/** The sound each of a visit's 3 stars plays as it is counted, lit, rising from the first. */
const STAR_SOUNDS = [
  "star-1",
  "star-2",
  "star-3",
] as const satisfies readonly SoundName[];

/** The dyes of the fluff a visit done flings, as the sketch's count() hands its taDa(). */
export const DONE_FLUFF_DYES = [
  "gold",
  "coral",
  "teal",
  "violet",
] as const satisfies readonly DyeId[];

/** Returns the moment a visit is done in: a crouch, a jump with fluff where a wish is granted, and the card rising as its stars are counted. */
export function doneMoment(
  change: Judging,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const draft = new MomentDraft(stage.is, feel);
  const { stars } = change.judged;
  const jumpsAt = feel.drumRollMs;
  const landsAt = jumpsAt + feel.jumpMs;
  draft.body.of("squash").trace(0, jumpsAt, (ms) => {
    return (
      1 -
      feel.crouchSquash * eased("out", ms / jumpsAt) +
      feel.crouchTremble * Math.sin(ms / feel.crouchTrembleRadianMs)
    );
  });
  draft.body
    .of("squash")
    .jump(jumpsAt, 1)
    .move(jumpsAt, feel.jumpMs, 1 + feel.jumpStretch, "bump")
    .jump(landsAt, 1)
    .move(
      landsAt,
      feel.jumpLandMs,
      1 - feel.jumpLandSquash * feel.landWobble,
      "wobble",
    );
  draft.body.of("y").trace(jumpsAt, landsAt, (ms) => {
    const t = (ms - jumpsAt) / feel.jumpMs;
    return -hopArc(t, feel.jumpHeight);
  });
  if (stars > 0) {
    flingFluff(draft, stars, feel);
  }
  draft.card(cardOf(change, feel.cardAfterMs, feel.cardRiseMs, feel));
  countStars(draft, change, feel);
  return draft.finish();
}

/** Returns the moment a visit is done in with Less motion: the card at once, the eyes and the sounds as in Full motion. */
export function doneAtOnce(
  change: Judging,
  stage: StageAtTap,
  feel: FeelTuning,
): Moment {
  const draft = new MomentDraft(stage.is, feel);
  draft.card(cardOf(change, 0, 0, feel));
  countStars(draft, change, feel);
  return draft.finish();
}

/** Writes the 2 bursts of fluff flung as the fuzzball jumps, more for each star. */
function flingFluff(draft: MomentDraft, stars: number, feel: FeelTuning): void {
  draft.effect({
    kind: "fluff",
    atMs: feel.drumRollMs,
    at: [0, feel.doneFluffY],
    dyes: DONE_FLUFF_DYES,
    count: feel.doneFluff + stars * feel.doneFluffPerStar,
    lifeMs: feel.doneFluffMs,
    speed: feel.doneFluffSpeed,
    rise: feel.doneFluffRise,
    spread: EVERY_WAY,
    seed: feel.doneFluffSeed,
  });
  draft.effect({
    kind: "fluff",
    atMs: feel.drumRollMs + feel.doneLateFluffAfterMs,
    at: [0, feel.doneLateFluffY],
    dyes: DONE_FLUFF_DYES,
    count: feel.doneLateFluff + stars * feel.doneLateFluffPerStar,
    lifeMs: feel.doneLateFluffMs,
    speed: feel.doneLateFluffSpeed,
    rise: feel.doneLateFluffRise,
    spread: EVERY_WAY,
    seed: feel.doneLateFluffSeed,
  });
}

/**
 * Writes the eyes and the sounds of a visit done: wide as it crouches,
 * then happy where a wish is granted until a while after the last star;
 * the ta-da, each star's sound as it is counted, or a miss for a star not
 * earned, and the loom's clack and the gift where one is woven.
 */
function countStars(
  draft: MomentDraft,
  change: Judging,
  feel: FeelTuning,
): void {
  const { stars } = change.judged;
  draft.face(0, "wide");
  if (stars > 0) {
    draft
      .face(feel.drumRollMs, "happy")
      .face(starsDueAt(feel) + feel.doneHappyAfterStarsMs, "rest");
  } else {
    draft.face(feel.drumRollMs, "rest");
  }
  draft.plays(0, "ta-da");
  STAR_SOUNDS.forEach((sound, index) => {
    draft.plays(starAt(index, feel), index < stars ? sound : "no-star");
  });
  if (change.gift?.isNew === true) {
    const wovenMs = wovenAt(feel);
    draft.plays(wovenMs - feel.giftAfterLoomMs, "loom").plays(wovenMs, "gift");
  }
}

/** Returns a visit's card as a visit done shows it: rising from a time over a while, each star earned lit as its sound plays, and its gift, where it shows one. */
function cardOf(
  change: Judging,
  fromMs: number,
  ms: number,
  feel: FeelTuning,
): CardShown {
  return {
    fromMs,
    untilMs: fromMs + ms,
    litMs: STAR_SOUNDS.slice(0, change.judged.stars).map((_, index) =>
      starAt(index, feel),
    ),
    giftMs: giftAt(change, fromMs, feel),
  };
}

/** Returns when a visit's star at a place in its 3 is counted, sounding: a while into its turn, each a turn after the card is up. */
function starAt(index: number, feel: FeelTuning): number {
  return (
    feel.cardAfterMs +
    feel.cardRiseMs +
    index * feel.starEveryMs +
    feel.starSoundAfterMs
  );
}

/** Returns when the last of a visit's stars is due to light, the card risen and each counted a while apart. */
function starsDueAt(feel: FeelTuning): number {
  return (
    feel.cardAfterMs + feel.cardRiseMs + STAR_SOUNDS.length * feel.starEveryMs
  );
}

/** Returns when a visit done's gift shows on its card: a new one after the loom's clack, one the player has already as the card starts to rise, or none where its result shows none. */
function giftAt(
  change: Judging,
  fromMs: number,
  feel: FeelTuning,
): number | undefined {
  if (change.gift === undefined) {
    return undefined;
  }
  return change.gift.isNew ? wovenAt(feel) : fromMs;
}

/** Returns when a gift woven by a visit's first star shows on its card, a while after the loom clacks. */
function wovenAt(feel: FeelTuning): number {
  return starsDueAt(feel) + feel.loomAfterMs + feel.giftAfterLoomMs;
}
