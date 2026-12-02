// The house's drawings and the dye each room thing comes in, as the stage
// draws a room and a room's tile shows it. The shell loads this file with
// import() as a room first shows, and takes it by type alone elsewhere, so
// a chunk of its own carries the house's art, shared by the shelves and
// the scene, and what a demo downloads doesn't grow with the house.

import { ROOM_THINGS } from "../../rules/catalog/room_things";
import type { RoomPictures } from "../../scene/parts";
import { ROOM_ART } from "../../view/art/room/room_art";

/** The house's drawings, by each room thing's id, and the dye each comes in and how it answers a tap. */
export const HOUSE_ART = {
  drawings: ROOM_ART,
  catalog: ROOM_THINGS,
} as const satisfies RoomPictures;
