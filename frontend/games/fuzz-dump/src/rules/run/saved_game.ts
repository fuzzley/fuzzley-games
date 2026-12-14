// A game as storage keeps it under way (C15) and as a bug report keeps it,
// its fields the game's own, by name, so a field a game gains joins what is
// kept only where it is listed here.

import type { Game } from "../game/game";

/**
 * The fields of a game kept under way: the tray, each fuzzball's kind and
 * id, the clump in play and its place, the crowd and the hidden next shape,
 * the pocket and whether it was used, the score, rows, level, static and
 * counts, the seed and the draws, and the relaxed flag (C15).
 *
 * Nothing of the busy pile is kept: a game is taken up at rest.
 */
export const SAVED_KEYS = [
  "tray",
  "clump",
  "crowd",
  "next",
  "pocket",
  "pocketUsed",
  "score",
  "rows",
  "level",
  "static",
  "clumps",
  "shakes",
  "holesShaken",
  "nextId",
  "seed",
  "draws",
  "relaxed",
] as const satisfies readonly (keyof Game)[];

/** A field of a game kept under way, such as "pocket". */
export type SavedKey = (typeof SAVED_KEYS)[number];

/** The fields of a game a bug report keeps: those kept under way, and whether it is over. */
export const REPORTED_KEYS = [
  ...SAVED_KEYS,
  "over",
] as const satisfies readonly (keyof Game)[];

/** A field of a game a bug report keeps, such as "over". */
export type ReportedKey = (typeof REPORTED_KEYS)[number];

/** Holds a game's field as it is kept: a list as one no reader may change. */
type Kept<T> = T extends readonly (infer Item)[] ? readonly Item[] : T;

/** Describes a game as storage keeps it under way (C15). */
export type SavedGame = { readonly [K in SavedKey]: Kept<Game[K]> };

/** Describes a game as a bug report keeps it: as it is kept under way, and whether it is over. */
export type ReportedGame = { readonly [K in ReportedKey]: Kept<Game[K]> };
