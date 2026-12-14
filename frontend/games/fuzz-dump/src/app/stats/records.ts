import type { StoredAt } from "@fz/ui/storage";

/** Where the records are kept, and the shape they are kept in. */
export const RECORDS: StoredAt = { key: "fuzz-dump-records", version: 1 };

/**
 * Describes the player's records (C14): the best score, the relaxed best
 * apart from it, and the games played.
 *
 * A game relaxed for any part of it is a relaxed game, so its score counts
 * only toward the relaxed best.
 */
export interface Records {
  /** The best score of a game never relaxed, 0 before the first. */
  readonly best: number;
  /** The best score of a relaxed game, 0 before the first. */
  readonly relaxedBest: number;
  /** How many games the player has played. */
  readonly played: number;
}
