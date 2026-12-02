// Every visit a game has, found by its key or as the visit in play, the one
// after it in its list, the most stars it has given and whether it may be
// begun.

import { isOpen } from "@fz/core/levels";
import { isOneOf } from "@fz/core/records";
import type { Stars } from "@fz/dress-up/rules/wishes";
import type { Game, Progress } from "../game/game";
import { type GuestEntry, GUESTS } from "./guests";
import { type RequestEntry, REQUESTS } from "./requests";
import { type Visit, type VisitKey, keyOf } from "./visit";

/** Describes a visit in its list: a request among the requests, or a guest among the guests. */
export type VisitEntry = RequestEntry | GuestEntry;

/** Every visit in its list: the requests, then the guests. */
export const VISITS: readonly VisitEntry[] = [...REQUESTS, ...GUESTS];

/** Every visit in its list, by its key. */
const ENTRIES: ReadonlyMap<VisitKey, VisitEntry> = new Map(
  VISITS.map((entry) => [keyOf(entry.data), entry]),
);

/** Every visit's key. */
const KEYS: readonly VisitKey[] = [...ENTRIES.keys()];

/** Returns a visit in its list by its key, or none for a key the game has no visit of, as one kept before its file changed may be. */
export function visitEntry(key: VisitKey): VisitEntry | undefined {
  return ENTRIES.get(key);
}

/** Returns whether a value read back from storage is the key of a visit the game has. */
export function isVisitKey(value: unknown): value is VisitKey {
  return isOneOf(value, KEYS);
}

/** Returns the visit in play in its list, or none where no visit is in play. */
export function visitInPlay({ visit }: Game): VisitEntry | undefined {
  return visit === undefined ? undefined : visitEntry(visit.visit);
}

/** Returns the visit after one in its list, or none after the last. */
export function nextOf({ number, data }: VisitEntry): VisitEntry | undefined {
  return listOf(data)[number];
}

/** Returns the most stars a visit has given: none where it has never been judged. */
export function starsOf(stars: Progress["stars"], visit: Visit): Stars {
  return stars[keyOf(visit)] ?? 0;
}

/** Returns whether a visit may be begun: the first of its list, one that has given a star, and the one after one that has, as `@fz/core/levels`' `isOpen()` opens a level, over the visit's own list, with a star read as the level cleared. */
export function isVisitOpen(
  stars: Progress["stars"],
  { number, data }: VisitEntry,
): boolean {
  const list = listOf(data);
  const starred = list
    .filter((entry) => starsOf(stars, entry.data) > 0)
    .map((entry) => entry.data.id);
  return isOpen(list, new Set(starred), number);
}

/** Returns the list a visit is in: the requests, or the guests. */
function listOf({ kind }: Visit): readonly VisitEntry[] {
  return kind === "request" ? REQUESTS : GUESTS;
}
