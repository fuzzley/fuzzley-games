// Surprise me in the dressing room: the look rolled from what the player
// owns, by a random the game hands in, as the design's randomLook() rolls
// it: the fur, then each slot, then the clingers, then the backdrop, a
// part the request in play keeps left as it arrived. Its slots and its
// clingers are @fz/dress-up's rolls, each thing in its own dye or, by a
// share, one drawn from the 12.

import { drawFrom, rollSlots, rollSpots } from "@fz/dress-up/rules/surprise";
import { isBackdropId } from "../catalog/backdrops";
import { CHARGE_LEVELS } from "../catalog/charges";
import { isCutId } from "../catalog/cuts";
import { DYE_IDS } from "../catalog/dyes";
import { type PatternId, isPatternId } from "../catalog/patterns";
import { WORN_SLOTS } from "../catalog/slots";
import { WARDROBE, type WardrobeId, isThingId } from "../catalog/wardrobe";
import type { Kept } from "../visits/visit";
import { SECOND_DYE } from "./fur";
import { CLING_SPOTS, type Look } from "./look";
import type { Restyled } from "./restyled";
import { WORN_RULES } from "./wear";

/** The share of rolled fur that is plain, the rest given a pattern drawn from those owned. */
const FUR_PLAIN = 0.5;

/** The share of the slots a roll fills. */
const SLOTS_FILLED = 0.6;

/** The share of the things a roll puts on that it gives a dye drawn from the 12, the rest keeping their own. */
const THINGS_DYED = 0.3;

/** The most clingers a roll sticks in the fur. */
const MOST_CLINGERS = 4;

/** Describes what Surprise me rolls a look from: what the player owns, the request in play, and the random it draws from. */
export interface LookRoll {
  /**
   * The wardrobe's tiles the player owns, in the order a roll draws from:
   * the order they were owned in, as `ownedOf()` keeps them.
   */
  readonly owned: Iterable<WardrobeId>;
  /** The look the request in play arrived in, none where no request is in play. */
  readonly arrived: Look | undefined;
  /** What the request in play keeps, none where no request is in play. */
  readonly keeps: readonly Kept[];
  /** The random a roll draws from, a number from 0 up to 1 each call. */
  readonly random: () => number;
}

/**
 * Returns a look made over by Surprise me, rolled from what the player owns:
 * a cut, a dye, a pattern, plain at a half, a second dye and a charge; each
 * slot filled by a share; up to 4 clingers, each in the next place in the
 * fur; and a backdrop.
 *
 * In a request it rolls the look the request arrived in, leaving the fur
 * and each slot it keeps as they came, as the design does. A roll may land
 * on the look it makes over.
 *
 * @throws {RangeError} Where it rolls a cut, a pattern or a backdrop and the
 *   player owns none of that kind, which no game does, every game starting
 *   with some of each.
 */
export function surpriseLook(look: Look, roll: LookRoll): Restyled {
  const { keeps, random } = roll;
  const owned = [...roll.owned];
  const from = roll.arrived ?? look;
  const furred = keeps.includes("fur") ? from : rollFur(from, owned, random);
  const draws = {
    owned: owned.filter(isThingId),
    catalog: WARDROBE,
    dyes: DYE_IDS,
    dyed: THINGS_DYED,
  };
  const worn = rollSlots(
    furred,
    {
      slots: WORN_SLOTS.filter((slot) => !keeps.includes(slot)),
      rules: WORN_RULES,
      filled: SLOTS_FILLED,
    },
    draws,
    random,
  );
  const clingers = rollSpots(
    { slot: "clingers", places: CLING_SPOTS, most: MOST_CLINGERS },
    draws,
    random,
  );
  const backdrop = drawFrom(idsOwned(owned, "backdrop", isBackdropId), random);
  const is: Look = { ...worn, clingers, backdrop };
  return { look: is, change: { kind: "look", how: "surprise", was: look, is } };
}

/**
 * Returns a look with its fur rolled from what is owned: a cut, a dye, a
 * pattern, plain at a half or else one owned, a second dye, left out where
 * it is Cotton white, and a charge.
 */
function rollFur(
  look: Look,
  owned: readonly WardrobeId[],
  random: () => number,
): Look {
  const { second: _rolledAgain, ...rest } = look;
  const cut = drawFrom(idsOwned(owned, "cut", isCutId), random);
  const dye = drawFrom(DYE_IDS, random);
  const pattern: PatternId =
    random() < FUR_PLAIN
      ? "plain"
      : drawFrom(idsOwned(owned, "pattern", isPatternId), random);
  const second = drawFrom(DYE_IDS, random);
  const charge = drawFrom(CHARGE_LEVELS, random);
  return {
    ...rest,
    cut,
    dye,
    pattern,
    ...(second === SECOND_DYE ? {} : { second }),
    charge,
  };
}

/** Returns the ids of the tiles of a kind owned, such as the cuts, in the order owned. */
export function idsOwned<I extends string>(
  owned: readonly WardrobeId[],
  kind: "cut" | "pattern" | "backdrop",
  isId: (id: unknown) => id is I,
): I[] {
  return owned.flatMap((tile) => {
    const [of, id] = tile.split(":");
    return of === kind && isId(id) ? [id] : [];
  });
}
