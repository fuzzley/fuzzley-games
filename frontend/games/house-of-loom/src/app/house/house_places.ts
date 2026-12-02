// What the house card says of each place on it, and does: its name, the tap
// its tile plays, and which place the player is at.

import { ROOMS, isRoomId } from "../../rules/catalog/rooms";
import type { Tap } from "../../rules/game/act";
import type { Game } from "../../rules/game/game";
import { placeShown } from "../../rules/game/places";
import type { HousePlace } from "../../view/house/house_places";

/** Returns the name of a place on the house card, as its tile says it. */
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

/** Returns the tap a place's tile plays: a room gone into, or the dressing room, or null for the front door, which opens no card yet. */
export function placeTap(place: HousePlace): Tap | null {
  if (isRoomId(place)) return { kind: "room", room: place };
  return place === "dressingRoom" ? { kind: "dressingRoom" } : null;
}

/**
 * Returns the place on the house card the player is at, as the card was
 * opened: the room being decorated, the front door while a visit is in
 * play or there, or else the dressing room, as the design's card marks it.
 */
export function placeHere({ place, visit }: Game): HousePlace {
  const shown = placeShown(place);
  if (shown.kind === "room") return shown.room;
  return shown.kind === "frontDoor" || visit !== undefined
    ? "frontDoor"
    : "dressingRoom";
}
