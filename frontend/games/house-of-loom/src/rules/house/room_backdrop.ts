// A room as a look's backdrop (decision 30): Dress up stands a look in the
// room it was decorated in, and the backdrop's shelf has every room, each
// drawn as the house has it decorated, its lamps lit as they were.

import { ROOM_IDS, type RoomId } from "../catalog/rooms";
import type { Look, Setting } from "../look/look";
import type { Decor, House } from "./decor";

/** Returns where a look stands in a room of the house, as Dress up and the backdrop's shelf name it. */
export function roomSetting(room: RoomId): Setting {
  return `room:${room}`;
}

/** Returns the room a look stands in, as the house has it decorated, or null where it stands on a backdrop. */
export function decorBehind(look: Look, house: House): Decor | null {
  const room = ROOM_IDS.find((id) => roomSetting(id) === look.backdrop);
  return room === undefined ? null : house[room];
}
