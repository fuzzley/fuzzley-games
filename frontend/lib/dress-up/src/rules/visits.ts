// What a visit's result comes to: the most stars the visit has given,
// raised by the result's, and its gift as the result shows it, new where
// this is its first star, or the player's already where every wish is
// granted, since the visitor's thanks is said over it. It is generic over
// the game's gifts, so the library knows nothing of what is given.

import type { Judged, Stars } from "./wishes";

/** Describes a visit's gift as its result shows it: new, given by its first star, or the player's already. */
export interface VisitGift<G> {
  readonly gift: G;
  /** Whether the result gives it, read "New:", rather than showing it again as the player's, read "Yours:". */
  readonly isNew: boolean;
}

/** Describes a visit's result: the most stars the visit has given now, and its gift, where the result shows it. */
export interface VisitResult<G> {
  readonly best: Stars;
  readonly gift: VisitGift<G> | undefined;
}

/**
 * Returns a visit's result: its most stars, raised to the judging's where
 * it beats them, and its gift, new where the judging gives the visit its
 * first star, the player's already where every wish is granted again, and
 * not shown otherwise.
 *
 * @param best The most stars the visit had given before, none where it
 *   had never been judged.
 */
export function visitResult<G>(
  judged: Judged,
  best: Stars,
  gift: G,
): VisitResult<G> {
  const { granted, stars } = judged;
  const isNew = best === 0 && stars > 0;
  const shown = isNew || granted.every(Boolean);
  return {
    best: stars > best ? stars : best,
    gift: shown ? { gift, isNew } : undefined,
  };
}
