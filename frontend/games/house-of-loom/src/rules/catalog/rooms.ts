// The 6 rooms of the house a player decorates.

import { isOneOf } from "@fz/core/records";

/** Every room of the house, in the order the design lists them. */
export const ROOM_IDS = [
  "loomRoom",
  "bedroom",
  "bath",
  "guestRoom",
  "parlor",
  "kitchen",
] as const satisfies readonly string[];

/** A room of the house, such as "parlor". */
export type RoomId = (typeof ROOM_IDS)[number];

/** Returns whether a value names one of the 6 rooms. */
export function isRoomId(value: unknown): value is RoomId {
  return isOneOf(value, ROOM_IDS);
}
