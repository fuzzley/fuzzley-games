// A room in words, for a screen reader: what a spot holds, as its button's
// name, and what the whole room holds, as its picture's alt text.

import { dyeOf } from "@fz/dress-up/rules/slots";
import { DYE_NAMES } from "../catalog/dyes";
import { ROOMS, type RoomId } from "../catalog/rooms";
import { ROOM_THINGS } from "../catalog/room_things";
import { SPOT_IDS, SPOT_NAMES, type SpotId } from "../catalog/spots";
import type { Decor } from "./decor";

/**
 * Returns what a room's spot holds, in words: the spot, its thing, the dye
 * it shows and, where its light is on, "lit", as "Rug: Braided rug, Coral",
 * "Above: Hanging lamp, Gold, lit" or "Corner: nothing".
 */
export function spotWords(decor: Decor, spot: SpotId): string {
  const placed = decor[spot];
  if (placed === undefined) return `${SPOT_NAMES[spot]}: nothing`;
  const words = [
    ROOM_THINGS[placed.id].name,
    DYE_NAMES[dyeOf(placed, ROOM_THINGS)],
    ...(placed.lit === true ? ["lit"] : []),
  ];
  return `${SPOT_NAMES[spot]}: ${words.join(", ")}`;
}

/** Returns what a room holds, in words, its things back to front, as "The guest room: painted walls, floorboards." */
export function decorWords(room: RoomId, decor: Decor): string {
  const things = SPOT_IDS.flatMap((spot) => {
    const placed = decor[spot];
    return placed === undefined
      ? []
      : [ROOM_THINGS[placed.id].name.toLowerCase()];
  });
  return `The ${ROOMS[room].name.toLowerCase()}: ${things.join(", ")}.`;
}
