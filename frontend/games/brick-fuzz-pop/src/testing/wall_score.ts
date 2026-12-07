// The measure of a wall the careless player and the solver choose their shots
// by, layering Brick Fuzz Pop's crew and boon bonuses over
// `@fz/brick-wall/testing/wall_score`. The solver's certificates are replayed
// in every browser, so this file is held as the rules are (eslint.config.js),
// to their fence and exact arithmetic.

import { wallScore as sharedWallScore } from "@fz/brick-wall/testing/wall_score";
import type { RoundOutcome, RoundStart } from "../rules/round/round";
import { WALL_RULES } from "../rules/wall/wall";

/** What each friend in the crew adds. */
const FRIEND_WORTH = 6;

/** What a boon earned for the next shot adds. */
const BOON_WORTH = 25;

/** Describes what the measure reads of a round played: how it left its level, and the next round's start. */
export interface MeasuredRound {
  readonly outcome: Pick<RoundOutcome, "result">;
  readonly next: Pick<RoundStart, "wall" | "crew" | "boon">;
}

/**
 * Returns how well a round left its level, the higher the better, given
 * the rounds the level has played, this one among them: `@fz/brick-wall`'s
 * `wallScore()`, plus the crew and a boon earned.
 */
export function wallScore(round: MeasuredRound, rounds: number): number {
  const { crew, boon } = round.next;
  return sharedWallScore(
    round,
    rounds,
    WALL_RULES,
    crew.friends.length * FRIEND_WORTH,
    boon === null ? 0 : BOON_WORTH,
  );
}
