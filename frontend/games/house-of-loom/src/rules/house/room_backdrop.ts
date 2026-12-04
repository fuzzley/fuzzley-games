// A room as a look's backdrop (decision 30), as Dress up and the backdrop's
// shelf stand a look in one: which room of the house it is, and the room
// drawn as the house has it decorated, its lamps lit as they were.

import { isBackdropId } from "../catalog/backdrops";
import type { RoomId } from "../catalog/rooms";
import { type Look, roomOf } from "../look/look";
import type { Decor, House } from "./decor";

/** Returns the room of the house a look stands in, or null where it stands on a backdrop. */
export function roomStoodIn({ backdrop }: Look): RoomId | null {
  return isBackdropId(backdrop) ? null : roomOf(backdrop);
}

/** Returns the room a look stands in, as the house has it decorated, or null where it stands on a backdrop. */
export function decorBehind(look: Look, house: House): Decor | null {
  const room = roomStoodIn(look);
  return room === null ? null : house[room];
}
