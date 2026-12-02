// What the house card does with each place on it: the tap its tile plays,
// and which place the player is at.

import { isRoomId } from "../../rules/catalog/rooms";
import type { Tap } from "../../rules/game/act";
import type { Game } from "../../rules/game/game";
import { placeShown } from "../../rules/game/places";
import type { HousePlace } from "../../view/house/house_places";

/** Returns the tap a place's tile plays: a room gone into, the dressing room, or the front door, where the visits are chosen. */
export function placeTap(place: HousePlace): Tap {
  if (isRoomId(place)) return { kind: "room", room: place };
  return place === "dressingRoom"
    ? { kind: "dressingRoom" }
    : { kind: "frontDoor" };
}

/**
 * Returns the place on the house card the player is at, as the card was
 * opened: the front door where they are there, else the room being
 * decorated, the front door while a visit is in play, or else the dressing
 * room, as the design's card marks it.
 */
export function placeHere({ place, visit }: Game): HousePlace {
  const away = place.kind === "houseCard" ? place.over : place;
  if (away?.kind === "frontDoor") return "frontDoor";
  const shown = placeShown(place);
  if (shown.kind === "room") return shown.room;
  return visit === undefined ? "dressingRoom" : "frontDoor";
}
