// What the house card shows (decision 23, C15), as the design's drawCard()
// draws it: the cutaway its tiles lie in, each room's tile the room whole
// as it is decorated, its lamps lit as it keeps them, the Dressing room's
// the fuzzball at rest as it is dressed, and the front door; and the
// thread the card is sewn in, Liana's berry (C17). Each is a picture for
// the shell to show as an image. The card's words, its tiles' frames and
// the stars on the door's mat are the shell's.

import type { Painting } from "@fz/phaser/shapes";
import type { Decor, House } from "../../rules/house/decor";
import { decorBehind } from "../../rules/house/room_backdrop";
import type { Look } from "../../rules/look/look";
import type { ArtPalette } from "../art/art_palette";
import { pictureOf } from "../art/drawing";
import { cutaway, frontDoor } from "../art/house_card";
import { ROOM_SIDE } from "../art/room/plan";
import { berryInks } from "../colors/dyes";
import { type Thread, threadOf } from "../colors/thread";
import type { FeelTuning } from "../moment/feel";
import {
  type RoomArtOf,
  roomDrawing,
  stageDrawing,
} from "../stage/stage_drawing";
import { CUTAWAY_BOX, CUTAWAY_PLACE } from "./house_places";

/** The view of a room's picture, or the stage's, the whole of its square about its middle. */
const WHOLE: readonly [x: number, y: number, half: number] = [
  0,
  0,
  ROOM_SIDE / 2,
];

/** Returns the cutaway the house card's tiles lie in, its box the picture's: the roof over the top floor and the walls about the two below it. */
export function cutawayPicture(palette: ArtPalette): Painting {
  return { ...CUTAWAY_BOX, commands: cutaway(palette, CUTAWAY_PLACE) };
}

/** Returns a room whole as it is decorated, each lamp lit as it keeps it, as its tile on the house card shows it. */
export function roomPicture(
  decor: Decor,
  palette: ArtPalette,
  artOf: RoomArtOf,
): Painting {
  return pictureOf(WHOLE, roomDrawing(decor, palette, artOf));
}

/**
 * Returns the fuzzball at rest as it is dressed, on its backdrop or in the
 * room of the house it stands in, as the Dressing room's tile shows it, or
 * null for one in a room while the house's drawings haven't been handed in.
 */
export function dressedPicture(
  look: Look,
  house: House,
  palette: ArtPalette,
  feel: FeelTuning,
  artOf: RoomArtOf | undefined,
): Painting | null {
  if (artOf === undefined && decorBehind(look, house) !== null) return null;
  return pictureOf(
    WHOLE,
    stageDrawing({ kind: "look", look, house }, palette, {
      rounding: 0,
      feel,
      ...(artOf === undefined ? {} : { roomArt: artOf }),
    }),
  );
}

/** Returns the front door, where requests and guests arrive, as its tile shows it. */
export function doorPicture(palette: ArtPalette): Painting {
  return pictureOf(WHOLE, frontDoor(palette));
}

/** Returns the colors the house card is sewn in: Liana's berry's, as a fuzzball's dye sews a panel. */
export function houseThread(palette: ArtPalette): Thread {
  return threadOf(palette, berryInks(palette.mode));
}
