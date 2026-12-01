// A level's stars (C4): one for clearing it, and the second and third for
// clearing it with as many moves to spare as its own thresholds ask, which
// the sketch set from how its careful player did.

import type { Game } from "../board/board";
import type { Level } from "../levels/level";

/** The most stars a level earns: one for each of its thresholds. */
export const MOST_STARS: Level["stars"]["length"] = 3;

/** Returns how many stars a level earns cleared with so many moves to spare: one for each of its thresholds met, the first at clearing it. */
export function starsEarned(level: Level, spare: number): number {
  return level.stars.filter((threshold) => spare >= threshold).length;
}

/**
 * Returns the most stars a level's game can still come to: those it earned,
 * once cleared, and before that those of clearing it with its very next
 * move, which is none for a game out of moves.
 */
export function starsInReach(
  level: Level,
  { outcome, movesLeft }: Pick<Game, "outcome" | "movesLeft">,
): number {
  return starsEarned(level, outcome === "cleared" ? movesLeft : movesLeft - 1);
}

/**
 * Returns the stars a level can still earn after a move, where the move
 * put one out of reach and left the level in play, or null: for a move
 * that put none out, as a swap refused, and for one that ended the level.
 */
export function starsLeftAfter(
  level: Level,
  before: Pick<Game, "outcome" | "movesLeft">,
  after: Pick<Game, "outcome" | "movesLeft">,
): number | null {
  if (after.outcome !== "playing") return null;
  const left = starsInReach(level, after);
  return left < starsInReach(level, before) ? left : null;
}
