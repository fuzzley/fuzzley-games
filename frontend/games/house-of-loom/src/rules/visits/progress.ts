// How far a game has come: the most stars each visit has given, raised as
// each is judged, its gift as the result shows it, and the gift woven since
// the house card was last shown, which Liana tells of there and which is
// let go as the player leaves it.

import type { Progress } from "../game/game";
import type { Judged, Stars } from "../judge/judged";
import { type Gift, type Visit, keyOf } from "./visit";
import { starsOf } from "./visits";

/** Describes a visit's gift as its result shows it: new, given by its first star, or the player's already. */
export interface VisitGift {
  readonly gift: Gift;
  /** Whether the result gives it, read "New:", rather than showing it again as the player's, read "Yours:". */
  readonly isNew: boolean;
}

/** Describes a visit's result: the most stars the visit has given now, and its gift, where the result shows it. */
export interface VisitResult {
  readonly best: Stars;
  readonly gift: VisitGift | undefined;
}

/** Describes a visit judged into a game's progress: the progress it leads to, and the visit's result. */
export interface Recorded {
  readonly progress: Progress;
  readonly result: VisitResult;
}

/** The progress of a game begun: no visit judged, and no gift woven. */
export const NO_PROGRESS: Progress = { stars: {}, woven: undefined };

/**
 * Returns a visit's result: its most stars, raised to the judging's where
 * it beats them, and its gift, new where the judging gives the visit its
 * first star, the player's already where every wish is granted again, and
 * not shown otherwise.
 *
 * @param best The most stars the visit had given before, none where it
 *   had never been judged.
 */
export function visitResult(
  judged: Judged,
  best: Stars,
  gift: Gift,
): VisitResult {
  const { granted, stars } = judged;
  const isNew = best === 0 && stars > 0;
  const shown = isNew || granted.every(Boolean);
  return {
    best: stars > best ? stars : best,
    gift: shown ? { gift, isNew } : undefined,
  };
}

/**
 * Returns a game's progress with a visit judged, and the visit's result:
 * its most stars raised to the judging's where it beats them, and its
 * gift woven where the judging gives it its first star, the one Liana
 * tells of next.
 */
export function withJudged(
  progress: Progress,
  visit: Visit,
  judged: Judged,
): Recorded {
  const result = visitResult(
    judged,
    starsOf(progress.stars, visit),
    visit.gift,
  );
  const woven = result.gift?.isNew === true ? result.gift.gift : progress.woven;
  return {
    progress: {
      stars: { ...progress.stars, [keyOf(visit)]: result.best },
      woven,
    },
    result,
  };
}

/** Returns how many stars every visit has given, all told, as the front door's mat counts them. */
export function starsEarned(stars: Progress["stars"]): number {
  return Object.values(stars).reduce<number>((all, each) => all + each, 0);
}

/** Returns a game's progress with the gift woven since the house card was last shown let go, as the player leaves the card, or the same progress where none was. */
export function cardLeft(progress: Progress): Progress {
  return progress.woven === undefined
    ? progress
    : { ...progress, woven: undefined };
}
