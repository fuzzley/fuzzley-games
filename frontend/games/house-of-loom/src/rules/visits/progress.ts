// How far a game has come: the most stars each visit has given, raised as
// each is judged, and the gift woven since the house card was last shown,
// which Liana tells of there and which is let go as the player leaves it.

import { type VisitResult, visitResult } from "@fz/dress-up/rules/visits";
import type { Judged } from "@fz/dress-up/rules/wishes";
import type { Progress } from "../game/game";
import { type Gift, type Visit, keyOf } from "./visit";
import { starsOf } from "./visits";

/** Describes a visit judged into a game's progress: the progress it leads to, and the visit's result. */
export interface Recorded {
  readonly progress: Progress;
  readonly result: VisitResult<Gift>;
}

/** The progress of a game begun: no visit judged, and no gift woven. */
export const NO_PROGRESS: Progress = { stars: {}, woven: undefined };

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
