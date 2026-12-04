// What a player has to dress and decorate with: what the game starts
// with, and the gift each visit leaves the first time it gives a star.

import type { Stars } from "../judge/judged";

/** Describes a visit as `ownedOf()` reads it: the gift it leaves the first time it gives a star, and the most stars it has given. */
export interface GiftOf<I> {
  readonly gift: I;
  readonly stars: Stars;
}

/**
 * Returns what a player has: what the game starts with, then the gift of each
 * visit that has given a star, in the visits' order, each thing once, in
 * the first place it comes.
 *
 * Surprise me picks a thing by its place in the order it is handed, so the
 * game hands it this order, or another, such as its catalog's, kept to
 * what this `has()`.
 */
export function ownedOf<I>(
  start: Iterable<I>,
  visits: Iterable<GiftOf<I>>,
): ReadonlySet<I> {
  const owned = new Set(start);
  for (const { gift, stars } of visits) {
    if (stars > 0) owned.add(gift);
  }
  return owned;
}
