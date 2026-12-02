// The name of each place the house card shows a tile for, as its tile says
// it and the announcer says the player's move to it.

import { ROOMS } from "../../rules/catalog/rooms";
import type { HousePlace } from "../house/house_places";

/** Returns the name of a place on the house card: a room's own, as the catalog names it, "Dressing room" or "Front door". */
export function placeName(place: HousePlace): string {
  switch (place) {
    case "dressingRoom":
      return "Dressing room";
    case "frontDoor":
      return "Front door";
    default:
      return ROOMS[place].name;
  }
}
