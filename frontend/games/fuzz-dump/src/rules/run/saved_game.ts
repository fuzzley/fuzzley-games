// A game as storage keeps it under way (C15) and as a bug report keeps it,
// its fields the game's own, by name, so a field a game gains joins what is
// kept only where it is listed here; and the events that change what is kept.

import { isCount, isRecord, isWhole, listOf } from "@fz/core/json";
import { isOneOf, pick } from "@fz/core/records";
import { type Clump, TURNS } from "../clumps/clump";
import { KIND_IDS, type ShapeId } from "../clumps/shapes";
import { shapesAt } from "../crowd/deal";
import type { Game } from "../game/game";
import { levelFor } from "../game/levels";
import { SHAKE_COST } from "../game/scoring";
import type { PlayEvent } from "../play/events";
import { fits } from "../tray/landing";
import { fullRows } from "../tray/pile";
import { type Cell, COLUMNS, ROWS } from "../tray/tray";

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

/** The kinds of event that are save points, as {@link isSavePoint} says. */
const SAVE_POINTS: ReadonlySet<PlayEvent["type"]> = new Set([
  "rested",
  "pocketed",
  "shook",
]);

/**
 * Returns whether an event changes what a saved game keeps beyond where
 * the clump in play stands, as a rest, a pocketing or a shake does.
 */
export function isSavePoint({ type }: Pick<PlayEvent, "type">): boolean {
  return SAVE_POINTS.has(type);
}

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

/** Returns a game under way as storage keeps it, or null for one that is over, which nothing keeps. */
export function savedGameOf(game: Game): SavedGame | null {
  return game.over ? null : pick(reportedGameOf(game), SAVED_KEYS);
}

/** Returns a game as a bug report carries it, over or under way, its tray and crowd copied. */
export function reportedGameOf(game: Game): ReportedGame {
  return {
    ...pick(game, REPORTED_KEYS),
    tray: [...game.tray],
    crowd: [...game.crowd],
  };
}

/**
 * Returns the game storage kept, to be taken up with the pile at rest, or
 * null where what was kept can't be trusted, as `readGame()` reads it.
 */
export function readSavedGame(value: unknown): Game | null {
  if (!isRecord(value)) {
    return null;
  }
  const game = readGame(value, false);
  return typeof game === "string" ? null : game;
}

/**
 * Returns a game read from its fields as kept, over or under way, or the
 * first field that can't be trusted, such as "tray".
 *
 * A field can't be trusted where it isn't of its kind, or where it doesn't
 * fit what the rules could have made of the rest: a level its rows haven't
 * reached, a shape that hasn't come in by it, static past a full meter,
 * draws other than one for each shape dealt, ids other than 3 or 4 for
 * each clump at rest, fuzzballs in a full row or sharing an id, or a clump
 * with no room, or none in a game under way.
 */
export function readGame(
  kept: Readonly<Record<string, unknown>>,
  over: boolean,
): Game | SavedKey {
  const { seed, score, rows, level, clumps, shakes, holesShaken } = kept;
  const { next, pocket, pocketUsed, nextId, draws, relaxed } = kept;
  const meter = kept["static"];
  if (!isWhole(seed)) return "seed";
  if (!isCount(score)) return "score";
  if (!isCount(rows)) return "rows";
  if (level !== levelFor(rows)) return "level";
  if (!isCount(meter) || meter > SHAKE_COST) return "static";
  if (!isCount(clumps)) return "clumps";
  if (!isCount(shakes)) return "shakes";
  if (!isCount(holesShaken)) return "holesShaken";
  if (typeof relaxed !== "boolean") return "relaxed";
  const shapes = shapesAt(level);
  const crowd = listOf(kept["crowd"], (shape) => shapeOf(shape, shapes));
  if (crowd === null) return "crowd";
  if (!isOneOf(next, shapes)) return "next";
  if (pocket !== null && !isOneOf(pocket, shapes)) return "pocket";
  if (typeof pocketUsed !== "boolean" || (pocketUsed && pocket === null)) {
    return "pocketUsed";
  }
  if (draws !== 2 + clumps + (pocket === null ? 0 : 1)) return "draws";
  if (!isCount(nextId) || nextId < 1 + 3 * clumps || nextId > 1 + 4 * clumps) {
    return "nextId";
  }
  const tray = trayOf(kept["tray"], nextId);
  if (tray === null) return "tray";
  const clump = clumpOf(kept["clump"], shapes);
  if (clump === undefined || (clump === null ? !over : !fits(tray, clump))) {
    return "clump";
  }
  return {
    tray,
    clump,
    crowd,
    next,
    pocket,
    pocketUsed,
    score,
    rows,
    level,
    static: meter,
    clumps,
    shakes,
    holesShaken,
    nextId,
    seed,
    draws,
    relaxed,
    over,
  };
}

/** Returns a shape read from JSON, or null for one that isn't among those given. */
function shapeOf(value: unknown, shapes: readonly ShapeId[]): ShapeId | null {
  return isOneOf(value, shapes) ? value : null;
}

/**
 * Returns a tray read from JSON, or null for one that isn't 128 places,
 * each a fuzzball or none, with a fuzzball in a full row, or with two alike
 * or one not yet given in its ids.
 */
function trayOf(value: unknown, nextId: number): (Cell | null)[] | null {
  const places = listOf(value, (place) =>
    place === null ? { place: null } : placeOf(place),
  );
  if (places?.length !== COLUMNS * ROWS) {
    return null;
  }
  const tray = places.map(({ place }) => place);
  const ids = tray.flatMap((cell) => (cell === null ? [] : [cell.id]));
  const fresh = ids.every((id) => id < nextId);
  if (!fresh || new Set(ids).size !== ids.length || fullRows(tray).length > 0) {
    return null;
  }
  return tray;
}

/**
 * Returns a place of the tray read from JSON, a fuzzball of a kind with an
 * id from 1, wrapped so a place with none reads apart from one that doesn't
 * read at all, or null for one that doesn't.
 */
function placeOf(value: unknown): { place: Cell } | null {
  if (!isRecord(value)) {
    return null;
  }
  const { kind, id } = value;
  if (!isOneOf(kind, KIND_IDS) || !isCount(id) || id < 1) {
    return null;
  }
  return { place: { kind, id } };
}

/**
 * Returns a clump read from JSON: one of the shapes given, at a turn, its
 * box's top left a square; or null for none; or undefined for a value that
 * is neither.
 */
function clumpOf(
  value: unknown,
  shapes: readonly ShapeId[],
): Clump | null | undefined {
  if (value === null) {
    return null;
  }
  if (!isRecord(value) || !isRecord(value["at"])) {
    return undefined;
  }
  const { shape, turn } = value;
  const { x, y } = value["at"];
  if (!isOneOf(shape, shapes) || !isOneOf(turn, TURNS)) {
    return undefined;
  }
  return isWhole(x) && isWhole(y) ? { shape, turn, at: { x, y } } : undefined;
}
