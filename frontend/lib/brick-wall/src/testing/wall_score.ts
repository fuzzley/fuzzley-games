// The shared measure of a wall that a wall game's solver and careless player
// choose their shots by, each weight named so floors and certificates stay
// reproducible. Certificates are replayed in every browser, so this file is
// held as the rules are (eslint.config.js), to their fence and exact
// arithmetic.

import { fieldRowOf } from "../rules/grid";
import {
  DANGER_ROW,
  type Wall,
  type WallRules,
  inDanger,
  isNeeded,
  lowestNeededRow,
} from "../rules/wall";
import type { LineResult, WallStart } from "./solver";

/** What a lost level measures: less than any wall still standing. */
export const LOST_SCORE = -1_000_000_000;

/** What a cleared level measures before its rounds are taken off: more than any wall still standing. */
export const CLEARED_SCORE = 1_000_000_000;

/** What each round a cleared level took takes off its measure, so fewer rounds score higher. */
export const ROUND_COST = 1000;

/** What each needed brick weighs on top of its hits left, so breaking a brick counts for more than wearing a hit off one. */
export const BRICK_WEIGHT = 1.5;

/** How much more a brick weighs for standing low: its weight times `1 + LOW_WEIGHT / (row * row)`, 15 times in row 1. */
export const LOW_WEIGHT = 14;

/** What a needed brick in the danger row or lower takes off: one step from losing the level. */
export const DANGER_COST = 500;

/** What the lowest needed brick standing in row 2 takes off: two steps from losing the level. */
export const NEAR_DANGER_COST = 60;

/** Says what {@link wallScore} reads of a round played: its result and the wall standing next. */
export interface MeasuredWallRound<K extends string> {
  readonly outcome: { readonly result: LineResult };
  readonly next: WallStart<K>;
}

/**
 * Returns how well a round left its level, the higher the better, given the
 * rounds played so far (this one among them) and which brick kinds the level
 * needs broken: a lost level scores least and a cleared one scores most (less
 * for each round taken); otherwise each needed brick is weighed by its hits
 * left and how low it stands, minus danger penalties, plus any game-specific
 * `bonuses` added in order.
 */
export function wallScore<K extends string>(
  { outcome, next }: MeasuredWallRound<K>,
  rounds: number,
  rules: Pick<WallRules<K>, "needed">,
  ...bonuses: readonly number[]
): number {
  if (outcome.result === "lost") return LOST_SCORE;
  if (outcome.result === "cleared") return CLEARED_SCORE - rounds * ROUND_COST;
  const { wall } = next;
  let weight = 0;
  for (const [cell, brick] of wall.bricks.entries()) {
    if (brick === null || !isNeeded(brick, rules)) continue;
    const row = fieldRowOf(wall, cell);
    weight += (brick.hits + BRICK_WEIGHT) * (1 + LOW_WEIGHT / (row * row));
  }
  let score = -weight - dangerOf(wall, rules);
  for (const bonus of bonuses) {
    score += bonus;
  }
  return score;
}

/** Returns what the lowest needed brick takes off for its row: the most in danger, less a row above it, else nothing. */
function dangerOf<K extends string>(
  wall: Wall<K>,
  rules: Pick<WallRules<K>, "needed">,
): number {
  if (inDanger(wall, rules)) return DANGER_COST;
  return lowestNeededRow(wall, rules) === DANGER_ROW + 1 ? NEAR_DANGER_COST : 0;
}
