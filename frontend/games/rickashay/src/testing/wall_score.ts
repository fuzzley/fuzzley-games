// The measure of a wall the careless player and the solver choose their
// shots by, building on `@fz/brick-wall/testing/wall_score` with Rickashay's
// hot-shot bonus. The solver's certificates are replayed in every browser, so
// it is held as the rules are (eslint.config.js), to their fence and their
// exact arithmetic.

import {
  type MeasuredWallRound,
  wallScore as baseWallScore,
} from "@fz/brick-wall/testing/wall_score";
import { WALL_RULES } from "../rules/bricks/wall_rules";
import type { KindId } from "../rules/catalog/kinds";
import type { RoundStart } from "../rules/flight/events";

/** What a hot shot earned for the next round, by a jump, adds. */
const HOT_WORTH = 25;

/** Describes what the measure reads of a round played: how it left its level, and the next round's start. */
export interface MeasuredRound extends MeasuredWallRound<KindId> {
  readonly next: Pick<RoundStart, "wall" | "hot">;
}

/**
 * Returns how well a round left its level, the higher the better, given
 * the rounds the level has played, this one among them: the shared wall
 * score plus a hot shot earned for the next round.
 */
export function wallScore(round: MeasuredRound, rounds: number): number {
  return baseWallScore(
    round,
    rounds,
    WALL_RULES,
    round.next.hot ? HOT_WORTH : 0,
  );
}
