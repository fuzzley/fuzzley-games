// Where the player is, as the page shows it: the dressing room, a room or
// the front door, and under the house card, the place it was opened over;
// and the player moved from one place to another.

import type { Tapped } from "./change";
import type { Away, Game, Place } from "./game";

/** The dressing room as a game begins in it, the hats' shelf open. */
export const DRESSING_ROOM: Away = { kind: "dressingRoom", part: "hat" };

/** Returns the dressing room as the player comes to it from a place: with its open shelf kept where they are in it, or else as a game begins in it. */
export function dressingRoomFrom(place: Place): Away {
  return place.kind === "dressingRoom" ? place : DRESSING_ROOM;
}

/** Returns the place the page shows: where the player is, or under the house card, the place it was opened over. */
export function placeShown(place: Place): Away {
  return place.kind === "houseCard" ? (place.over ?? DRESSING_ROOM) : place;
}

/** Returns the player moved from where they are to another place, the rest of the game as it is handed. */
export function movedTo(game: Game, to: Place): Tapped {
  return {
    game: { ...game, place: to },
    change: { kind: "moved", from: game.place, to },
  };
}
