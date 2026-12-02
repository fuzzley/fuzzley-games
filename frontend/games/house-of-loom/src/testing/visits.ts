// The visits the specs play, found by their keys, the design's storyboards'
// among them, and a game with a visit in play, for a spec that plays a tap
// while one is.

import { gameBegun } from "../rules/game/act";
import type { Game } from "../rules/game/game";
import { DRESSING_ROOM, roomEntered } from "../rules/game/places";
import { GUEST_ROOM } from "../rules/house/guest_room";
import { NEW_HOUSE } from "../rules/house/new_house";
import { BARE } from "../rules/look/look";
import { type Visit, type VisitKey, kindOfKey } from "../rules/visits/visit";
import { visitEntry } from "../rules/visits/visits";

/**
 * Returns a visit of the game's by its key.
 *
 * @throws {RangeError} For a key the game has no visit of.
 */
export function visitNamed(key: VisitKey): Visit {
  const visit = visitEntry(key)?.data;
  if (visit === undefined) throw new RangeError(`The game has no ${key}.`);
  return visit;
}

/** Request 2, Beach day, which the design's storyboards play. */
export const BEACH_DAY: Visit = visitNamed("request:beach-day");

/** Request 3, Game day, which the design's storyboards play. */
export const GAME_DAY: Visit = visitNamed("request:game-day");

/** Guest 1, First guest, which the design's storyboards play. */
export const FIRST_GUEST: Visit = visitNamed("guest:first-guest");

/**
 * Returns a game begun with a visit in play, which arrived bare, where it
 * is played: a request in the dressing room with the hats' shelf open, a
 * guest staying in the guest room as the room starts, the furniture's
 * shelf open.
 */
export function playing(visit: VisitKey): Game {
  return {
    ...gameBegun(NEW_HOUSE),
    place:
      kindOfKey(visit) === "guest" ? roomEntered(GUEST_ROOM) : DRESSING_ROOM,
    visit: { visit, arrived: BARE },
  };
}
