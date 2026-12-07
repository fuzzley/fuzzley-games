// Surprise me: each slot a visit leaves free rolled from what a player
// owns, by a seeded random handed in, each thing in its own dye or, by a
// share, one drawn from the dyes. `rollSlots()` is generic over its slots,
// things and dyes so a look and a room roll theirs alike; `rollSpots()`
// rolls a look's clingers.

import { drawFrom } from "@fz/core/random";
import type { DyeId } from "../catalog/dyes";
import type { ThingId } from "../catalog/wardrobe";
import type { ClingSpot, Clung } from "../look/look";
import {
  type Catalog,
  type Dressable,
  type Placed,
  type SlotRulesOf,
  clearSlot,
  withDye,
} from "./slots";

/** Describes what a roll draws from: what a player owns, each thing's slot and own dye, and the dyes a thing may be given. */
export interface Draws<T extends string, D extends string> {
  /**
   * What a player owns, in the order a roll draws from: the order they were
   * owned in, as `ownedOf()` keeps it, or another, such as the catalog's.
   */
  readonly owned: Iterable<T>;
  readonly catalog: Catalog<T, string, D>;
  /** The dyes a thing may be given, its own among them. */
  readonly dyes: readonly D[];
  /** The share of things, from 0 to 1, given a dye drawn from the dyes, the rest keeping their own. */
  readonly dyed: number;
}

/** Describes the slots a roll dresses: those it rolls, in turn, which of them must hold something, and the share of the rest it fills. */
export interface SlotsRoll<L, S extends keyof L & string> {
  /** The slots rolled, in turn; every other is left as it is, as one a visit keeps. */
  readonly slots: readonly S[];
  readonly rules: SlotRulesOf<L, S>;
  /** The share of slots that may be bare, from 0 to 1, given a thing. */
  readonly filled: number;
}

/** Describes how many clingers a roll sticks and where they go, in the order the places fill. */
export interface SpotsRoll {
  readonly places: readonly ClingSpot[];
  /** The most clingers a roll sticks: it draws how many from none up to it, and sticks no more than there are places. */
  readonly most: number;
}

/** The slots of a dressable whose things must have more than a roll's things have, which it can't roll. */
type Unrollable<L, S extends keyof L, P> = S extends unknown
  ? P extends NonNullable<L[S]>
    ? never
    : S
  : never;

/**
 * Returns a dressable with each slot a roll names rolled from what is owned
 * of that slot, every other slot left as it is: a slot that must hold
 * something given a thing, where any is owned, and any other given one by
 * the roll's share, else left bare.
 *
 * It draws, for each slot in turn: whether it is filled, where it may be
 * bare; the thing, where any is owned; whether the thing takes a dye drawn
 * from the dyes; and that dye. So the rolls follow the random handed in,
 * draw for draw.
 *
 * A thing it rolls is its id and maybe a dye, so its type refuses a
 * dressable whose slots' things must have more.
 */
export function rollSlots<
  S extends string,
  T extends string,
  D extends string,
  L extends Dressable<S, Placed<T, D>>,
>(
  dressable: L &
    ([Unrollable<L, S, Placed<T, D>>] extends [never] ? unknown : never),
  roll: SlotsRoll<NoInfer<L>, S>,
  draws: Draws<T, D>,
  random: () => number,
): L {
  const owned = [...draws.owned];
  let rolled: L = dressable;
  for (const slot of roll.slots) {
    const must = roll.rules[slot].must;
    const things = ownedIn(owned, draws.catalog, slot);
    if ((must || random() < roll.filled) && things.length > 0) {
      rolled = { ...rolled, [slot]: drawThing(things, draws, random) };
    } else {
      rolled = clearSlot(rolled, slot, roll.rules)?.dressable ?? rolled;
    }
  }
  return rolled;
}

/**
 * Returns the clingers a roll sticks in the fur, drawn from what is owned
 * of them, each in the next of its places: from none up to the most it
 * sticks, a kind maybe more than once.
 *
 * It draws how many, then for each clinger in turn as `rollSlots()` does:
 * the thing, whether it takes a dye drawn from the dyes, and that dye.
 */
export function rollSpots(
  roll: SpotsRoll,
  draws: Draws<ThingId, DyeId>,
  random: () => number,
): readonly Clung[] {
  const count = Math.floor(random() * (roll.most + 1));
  const things = ownedIn([...draws.owned], draws.catalog, "clingers");
  if (things.length === 0) return [];
  return roll.places
    .slice(0, count)
    .map((place) => ({ ...drawThing(things, draws, random), ...place }));
}

/** Returns the things owned of a slot, in the order handed. */
function ownedIn<T extends string>(
  owned: readonly T[],
  catalog: Catalog<T, string, string>,
  slot: string,
): T[] {
  return owned.filter((id) => catalog[id].slot === slot);
}

/** Returns a thing drawn from those owned of a slot, in its own dye or, by the share of things dyed, one drawn from the dyes. */
function drawThing<T extends string, D extends string>(
  things: readonly T[],
  draws: Draws<T, D>,
  random: () => number,
): Placed<T, D> {
  const placed: Placed<T, D> = { id: drawFrom(things, random) };
  if (random() >= draws.dyed) return placed;
  return withDye(placed, drawFrom(draws.dyes, random), draws.catalog);
}
