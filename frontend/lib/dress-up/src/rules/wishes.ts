// What a visit's 3 wishes come to: which a look or a room grants, its stars,
// and what one tap did to them. Each knows nothing of what a wish asks.

import { itemAt } from "@fz/core/records";

/** Describes a visit's 3 wishes, or one thing of each, in their order. */
export type Wishes<T> = readonly [T, T, T];

/** A wish's place among a visit's 3. */
export type WishIndex = 0 | 1 | 2;

/** A visit's stars: one for each wish granted. */
export type Stars = 0 | 1 | 2 | 3;

/** Describes a visit judged: which of its wishes are granted, and its stars. */
export interface Judged {
  readonly granted: Wishes<boolean>;
  readonly stars: Stars;
}

/** Describes what one tap did to a visit's wishes: those it granted, those it broke, and whether the visitor minds. */
export interface WishTurn {
  /** The wishes it granted, in their order. */
  readonly ticked: readonly WishIndex[];
  /** The wishes it broke, in their order. */
  readonly unticked: readonly WishIndex[];
  /**
   * Whether the visitor minds: it granted none, and the first it broke is
   * of a kind the visitor minds seeing broken, as a thing it won't wear.
   */
  readonly minded: boolean;
}

/** The turn of a tap that granted and broke no wish, as one played with no visit in play does. */
export const NO_TURN: WishTurn = { ticked: [], unticked: [], minded: false };

/** The most stars a visit gives, one for each of its wishes. */
export const MOST_STARS = 3 satisfies Stars;

/** Every count of stars a visit may give, from none to all 3: how many of its wishes are granted. */
export const STARS = [0, 1, 2, 3] as const satisfies readonly Stars[];

/** The places of a visit's 3 wishes, in their order. */
const WISH_INDEXES = [0, 1, 2] as const satisfies readonly WishIndex[];

/** Returns a visit's 3 wishes, or one thing of each, each made into another, in their order. */
export function eachWish<T, U>(
  wishes: Wishes<T>,
  make: (wish: T) => U,
): Wishes<U> {
  const [first, second, third] = wishes;
  return [make(first), make(second), make(third)];
}

/** Returns a visit judged from which of its wishes are granted: those, and a star for each. */
export function judged(granted: Wishes<boolean>): Judged {
  return { granted, stars: itemAt(STARS, granted.filter(Boolean).length) };
}

/**
 * Returns what a change did to a visit's wishes, from which were granted
 * before it and after: those it granted and those it broke, each in their
 * order, and whether the visitor minds, as it does where the change granted
 * none and the first it broke is of a kind the visitor minds seeing broken.
 *
 * @param kinds Each wish's kind, in the game's words, in their order.
 * @param minds The kinds of wish the visitor minds seeing broken, such as a
 *   wish for nothing of a style.
 */
export function wishTurn<K extends string>(
  was: Wishes<boolean>,
  is: Wishes<boolean>,
  kinds: Wishes<K>,
  minds: readonly K[],
): WishTurn {
  const ticked = WISH_INDEXES.filter((at) => is[at] && !was[at]);
  const unticked = WISH_INDEXES.filter((at) => was[at] && !is[at]);
  const [first] = unticked;
  return {
    ticked,
    unticked,
    minded:
      ticked.length === 0 &&
      first !== undefined &&
      minds.includes(kinds[first]),
  };
}
