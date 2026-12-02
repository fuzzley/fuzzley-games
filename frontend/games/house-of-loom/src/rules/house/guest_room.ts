// The guest room, stripped for each guest to painted walls and floorboards
// (decision 39), so the guest's wishes start ungranted, and kept as the
// last guest left it until the next one rings. Between guests it is a
// room like the rest.

import { stepsOf } from "@fz/core/undo";
import { ROOMS, type RoomId } from "../catalog/rooms";
import { type Game, UNDO_DEPTH } from "../game/game";
import { kindOfKey } from "../visits/visit";

/** The room a guest stays in. */
export const GUEST_ROOM = "guestRoom" satisfies RoomId;

/** Returns a game with the guest room stripped for a guest, as the room starts, and its Undo's steps let go, so Undo can't bring back what was there. */
export function strippedForGuest(game: Game): Game {
  const { house, undo } = game;
  return {
    ...game,
    house: { ...house, [GUEST_ROOM]: ROOMS[GUEST_ROOM].decor },
    undo: {
      ...undo,
      rooms: { ...undo.rooms, [GUEST_ROOM]: stepsOf(UNDO_DEPTH) },
    },
  };
}

/** Returns whether a guest is in play, staying in the guest room. */
export function guestInPlay({ visit }: Game): boolean {
  return visit !== undefined && kindOfKey(visit.visit) === "guest";
}
