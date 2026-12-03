import { ROOMS, type RoomId } from "../../rules/catalog/rooms";
import type { PanelWords } from "../panel/panel_words";

/** Returns what the top panel says in a room: "The house", the room's name and its line, with Dress up. */
export function roomPanel(room: RoomId): PanelWords {
  const { name, line } = ROOMS[room];
  return {
    place: "The house",
    name,
    line,
    dressUp: true,
    looks: false,
    picture: false,
  };
}
