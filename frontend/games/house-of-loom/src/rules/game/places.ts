// Where the player is, as the page shows it: the dressing room or a room,
// and under the house card or the front door, the place it was come to
// over; and the player moved from one place to another.

import type { Tapped } from "./change";
import type { Game, Place, ShelfPlace } from "./game";

/** The dressing room as a game begins in it, the hats' shelf open. */
export const DRESSING_ROOM: ShelfPlace = { kind: "dressingRoom", part: "hat" };

/** Returns the dressing room as the player comes to it from a place: with its open shelf kept where they are in it, or else as a game begins in it. */
export function dressingRoomFrom(place: Place): ShelfPlace {
  return place.kind === "dressingRoom" ? place : DRESSING_ROOM;
}

/** Returns the place the page shows: where the player is, or under the house card or the front door, the place it was come to over. */
export function placeShown(place: Place): ShelfPlace {
  const away =
    place.kind === "houseCard" ? (place.over ?? DRESSING_ROOM) : place;
  return away.kind === "frontDoor" ? (away.over ?? DRESSING_ROOM) : away;
}

/** Returns the player moved from where they are to another place, the rest of the game as it is handed. */
export function movedTo(game: Game, to: Place): Tapped {
  return {
    game: { ...game, place: to },
    change: { kind: "moved", from: game.place, to },
  };
}
