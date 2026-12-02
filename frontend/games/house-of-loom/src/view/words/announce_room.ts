// What the announcer says of a tap in a room, or one that moves the player
// about the house: a thing put in or taken out of its spot ("Bed in."), a
// spot's thing dyed ("Rug: Coral."), a thing answering ("Hanging lamp:
// lit."), Dress up, and the place a tile on the house card goes to.

import { DYE_NAMES } from "../../rules/catalog/dyes";
import { ROOMS, type RoomId } from "../../rules/catalog/rooms";
import { ROOM_THINGS } from "../../rules/catalog/room_things";
import { SPOT_NAMES } from "../../rules/catalog/spots";
import type { Change } from "../../rules/game/change";
import type { Away, Place } from "../../rules/game/game";
import type { HousePlace } from "../house/house_places";
import { placeName } from "./place_names";

/** Describes a change in a room, or of the place the player is in, which this file has words for. */
export type RoomChange = Extract<
  Change,
  {
    readonly kind: "place" | "tint" | "answer" | "dressedUp" | "moved";
  }
>;

/** Returns a room's name as a sentence says it, in small letters: "the parlor". */
function theRoom(room: RoomId): string {
  return `the ${ROOMS[room].name.toLowerCase()}`;
}

/** Returns what a thing does as it answers a tap, said after its name: "Braided rug. It ripples." */
function answered(name: string, does: string): string {
  return `${name}. ${does}`;
}

/** Returns whether a place is the one the house card was opened over, by what it is, as Close goes back to it. */
function sameAway(over: Away, place: Place): boolean {
  switch (over.kind) {
    case "room":
      return (
        place.kind === "room" &&
        place.room === over.room &&
        place.part === over.part
      );
    case "dressingRoom":
      return place.kind === "dressingRoom" && place.part === over.part;
    case "frontDoor":
      return place.kind === "frontDoor";
  }
}

/** Returns the place on the house card whose tile goes to a place, or null for the house card itself and the front door, whose cards say where the player is. */
function tileTo(place: Place): HousePlace | null {
  switch (place.kind) {
    case "room":
      return place.room;
    case "dressingRoom":
      return "dressingRoom";
    case "houseCard":
    case "frontDoor":
      return null;
  }
}

/**
 * Returns what the announcer says of a change in a room or of the place,
 * or null for a move that doesn't start on the house card (the card's
 * opening, whose dialog says itself, and the moves the visits play, which
 * are theirs to word), or one back to where the card was opened.
 */
export function roomAnnouncement(change: RoomChange): string | null {
  switch (change.kind) {
    case "place":
      if (change.is !== undefined) {
        return `${ROOM_THINGS[change.is.id].name} in.`;
      }
      return change.was === undefined
        ? null
        : `${ROOM_THINGS[change.was.id].name} out.`;
    case "tint":
      return `${SPOT_NAMES[change.spot]}: ${DYE_NAMES[change.is]}.`;
    case "answer": {
      const { name } = ROOM_THINGS[change.thing];
      if (change.lit !== undefined) {
        return `${name}: ${change.lit ? "lit" : "off"}.`;
      }
      return answered(name, change.answer.does);
    }
    case "dressedUp":
      return `${placeName("dressingRoom")}. Standing in ${theRoom(change.room)}.`;
    case "moved": {
      // The house card closed goes back to the place it was opened over,
      // which the player sees again as it was.
      const { from, to } = change;
      if (from.kind !== "houseCard") return null;
      if (from.over !== undefined && sameAway(from.over, to)) return null;
      const tile = tileTo(to);
      return tile === null ? null : `${placeName(tile)}.`;
    }
  }
}
