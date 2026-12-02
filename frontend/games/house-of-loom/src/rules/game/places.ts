// Where the player is, as the page shows it: the dressing room, a room or
// the front door, and under the house card, the place it was opened over.

import type { Away, Place } from "./game";

/** The dressing room with the hats' shelf open, where a game begins, and what a house card kept with no place under it was opened over. */
export const DRESSING_ROOM: Away = { kind: "dressingRoom", part: "hat" };

/** Returns the place the page shows: where the player is, or under the house card, the place it was opened over. */
export function placeShown(place: Place): Away {
  return place.kind === "houseCard" ? (place.over ?? DRESSING_ROOM) : place;
}
