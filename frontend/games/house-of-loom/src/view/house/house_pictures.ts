// What the house card shows (decision 23, C15), as the design's drawCard()
// draws it: the cutaway its tiles lie in, each room's tile the room whole
// as it is decorated, its lamps lit as it keeps them, the Dressing room's
// the fuzzball at rest as it is dressed, and the front door, its bell
// apart for the card to ring; the Gold the door's tile is ringed in; and
// the thread the card is sewn in, Liana's berry (C17). Each is a picture
// for the shell to show as an image. The card's words, its tiles' frames,
// the bell's ring and the stars on the door's mat are the shell's.

import type { Painting } from "@fz/phaser/shapes";
import type { Decor, House } from "../../rules/house/decor";
import { decorBehind } from "../../rules/house/room_backdrop";
import type { Look } from "../../rules/look/look";
import type { ArtPalette } from "../art/art_palette";
import { pictureOf } from "../art/drawing";
import { BELL_PIVOT, cutaway, doorParts, frontDoor } from "../art/house_card";
import { WHOLE_VIEW } from "../art/room/plan";
import { berryInks } from "../colors/dyes";
import { type Thread, threadOf } from "../colors/thread";
import type { FeelTuning } from "../moment/feel";
import {
  type RoomArt,
  roomDrawing,
  stageDrawing,
} from "../stage/stage_drawing";
import { CUTAWAY_BOX, CUTAWAY_PLACE } from "./house_places";

/** Returns the cutaway the house card's tiles lie in, its box the picture's: the roof over the top floor and the walls about the two below it. */
export function cutawayPicture(palette: ArtPalette): Painting {
  return { ...CUTAWAY_BOX, commands: cutaway(palette, CUTAWAY_PLACE) };
}

/** Returns a room whole as it is decorated, each lamp lit as it keeps it, as its tile on the house card shows it. */
export function roomPicture(
  decor: Decor,
  palette: ArtPalette,
  roomArt: RoomArt,
): Painting {
  return pictureOf(WHOLE_VIEW, roomDrawing(decor, palette, roomArt));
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
  roomArt: RoomArt | undefined,
): Painting | null {
  if (roomArt === undefined && decorBehind(look, house) !== null) return null;
  return pictureOf(
    WHOLE_VIEW,
    stageDrawing({ kind: "look", look, house }, palette, {
      rounding: 0,
      feel,
      ...(roomArt === undefined ? {} : { roomArt }),
    }),
  );
}

/** Returns the front door, where requests and guests arrive, as its tile shows it. */
export function doorPicture(palette: ArtPalette): Painting {
  return pictureOf(WHOLE_VIEW, frontDoor(palette));
}

/** Describes the front door's tile as the house card shows it, its bell apart for the card to ring: the door and its mat, the bell's hook and body, and its clapper, each a picture of the tile whole. */
export interface RingingDoor {
  readonly door: Painting;
  readonly bell: Painting;
  readonly clapper: Painting;
}

/** Returns the front door's tile as the house card shows it, its bell apart for the card to ring, the three laid one over another drawing the door whole. */
export function ringingDoorPictures(palette: ArtPalette): RingingDoor {
  const { door, bell, clapper, mat } = doorParts(palette);
  return {
    door: pictureOf(WHOLE_VIEW, [...door, ...mat]),
    bell: pictureOf(WHOLE_VIEW, bell),
    clapper: pictureOf(WHOLE_VIEW, clapper),
  };
}

/** Where the front door's bell turns as it rings, as a share of its tile across and down. */
export const BELL_TURNS_AT = {
  x: (BELL_PIVOT.x - WHOLE_VIEW[0] + WHOLE_VIEW[2]) / (2 * WHOLE_VIEW[2]),
  y: (BELL_PIVOT.y - WHOLE_VIEW[1] + WHOLE_VIEW[2]) / (2 * WHOLE_VIEW[2]),
} as const;

/** Describes the ring the house card puts round the front door's tile: its bell's Gold, and the dark rim outside it that a player tells it from the house's walls by, as a light palette's walls are too pale for the Gold alone. */
export interface DoorRing {
  readonly ring: number;
  readonly rim: number;
}

/** Returns the ring the house card puts round the front door's tile, the first place to play: its bell's Gold, rimmed in its dark shade. */
export function doorRing(palette: ArtPalette): DoorRing {
  const { main, dark } = palette.dyes.gold;
  return { ring: main, rim: dark };
}

/** Returns the colors the house card is sewn in: Liana's berry's, as a fuzzball's dye sews a panel. */
export function houseThread(palette: ArtPalette): Thread {
  return threadOf(palette, berryInks(palette.mode));
}
