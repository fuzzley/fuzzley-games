// The house's drawings, as the stage draws a room and a room's tile shows
// it. The shell loads this file with import() as a room first shows, and
// takes it by type alone elsewhere, so a chunk of its own carries the
// house's art, shared by the shelves and the scene, and what a demo
// downloads doesn't grow with the house.

import type { RoomPictures } from "../../scene/parts";
import { ROOM_ART } from "../../view/art/room/room_art";

/** The house's drawings, by each room thing's id. */
export const HOUSE_ART = {
  drawings: ROOM_ART,
} as const satisfies RoomPictures;
