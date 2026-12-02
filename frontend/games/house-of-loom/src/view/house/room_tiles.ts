// What each tile of a room's shelves shows (C15), as the design's
// drawTile() draws it: a room thing, on its plate, in the dye the room
// shows it in where it is in its spot, or else its own.

import { dyeOf } from "@fz/dress-up/rules/slots";
import type { Painting } from "@fz/phaser/shapes";
import type { DyeId } from "../../rules/catalog/dyes";
import { ROOM_THINGS, type RoomThingId } from "../../rules/catalog/room_things";
import type { Decor } from "../../rules/house/decor";
import type { ArtPalette } from "../art/art_palette";
import { platedPicture } from "../art/plates";
import type { RoomArtOf } from "../stage/stage_drawing";

/** Returns the dye a room thing's tile shows it in: the one the room shows it in, where it is in its spot, or else its own. */
function dyeOnTile(id: RoomThingId, decor: Decor): DyeId {
  const placed = decor[ROOM_THINGS[id].slot];
  return placed?.id === id ? dyeOf(placed, ROOM_THINGS) : ROOM_THINGS[id].dye;
}

/** Returns what a room thing's tile's picture shows beside the palette, as a key it is kept by: the thing and its dye. */
export function roomTileKey(id: RoomThingId, decor: Decor): string {
  return `roomThing:${id} ${dyeOnTile(id, decor)}`;
}

/** Returns a room thing's tile's picture in a palette: the house's drawing of it, on its plate, in the dye its tile shows it in. */
export function roomTilePicture(
  id: RoomThingId,
  decor: Decor,
  palette: ArtPalette,
  roomArt: RoomArtOf,
): Painting {
  return platedPicture(
    roomArt(id),
    palette.dyes[dyeOnTile(id, decor)],
    palette,
  );
}
