// Where the player is, as the page shows it: the dressing room or a room,
// and under the house card or the front door, the place it was come to
// over; the room as the player goes into it; and the player moved from one
// place to another.

import type { RoomId } from "../catalog/rooms";
import type { Tapped } from "./change";
import type { Away, Game, Place, ShelfPlace } from "./game";

/** The dressing room as a game begins in it, the hats' shelf open. */
export const DRESSING_ROOM: ShelfPlace = { kind: "dressingRoom", part: "hat" };

/** Returns the dressing room as the player comes to it from a place: with its open shelf kept where the page shows it, under the house card or the front door too, or else as a game begins in it. */
export function dressingRoomFrom(place: Place): ShelfPlace {
  const shown = placeShown(place);
  return shown.kind === "dressingRoom" ? shown : DRESSING_ROOM;
}

/** Returns a room as the player goes into it, the furniture's shelf open. */
export function roomEntered(room: RoomId): ShelfPlace {
  return { kind: "room", room, part: "big" };
}

/** Returns the place the house card or the front door was come to over, which its Close goes back to, the dressing room as a game begins in it where it names none; or null away from both. */
export function overOf(place: Place): Away | null {
  switch (place.kind) {
    case "houseCard":
    case "frontDoor":
      return place.over ?? DRESSING_ROOM;
    case "dressingRoom":
    case "room":
      return null;
  }
}

/** Returns the place the page shows: where the player is, or under the house card or the front door, the place it was come to over. */
export function placeShown(place: Place): ShelfPlace {
  switch (place.kind) {
    case "houseCard":
    case "frontDoor":
      return placeShown(place.over ?? DRESSING_ROOM);
    case "dressingRoom":
    case "room":
      return place;
  }
}

/** Returns the player moved from where they are to another place, the rest of the game as it is handed. */
export function movedTo(game: Game, to: Place): Tapped {
  return {
    game: { ...game, place: to },
    change: { kind: "moved", from: game.place, to },
  };
}
