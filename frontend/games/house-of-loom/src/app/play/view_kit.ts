// The view's parts the shell plays the game with: the moments a tap plays
// as, at the design's feel, the stage's colors and the wardrobe's drawings
// the scene draws it in, the felt's masks and the colors it is sewn and
// padded in, the colors a granted wish's mark is drawn in and House is,
// Liana's mark, the shelves' tiles' pictures, the house card's, Liana's at
// her welcome, the album's looks', the picture the player takes, and where
// a tile dragged lands on the fuzzball.
// The shell loads this file with import(), and takes it by type alone
// elsewhere, so only a chunk of its own carries the moments' and the art's
// code, as the art's module is the shelf's pictures' and the scene's.

import { recordOf } from "@fz/core/records";
import { svgCssImageOf, svgImageOf } from "@fz/phaser/shapes";
import type { ColorMode } from "@fz/style/themes";
import {
  DROP,
  TUCK,
  trimShape,
  waveShape,
  weaveShape,
} from "../../view/art/felt";
import type { ArtPalette } from "../../view/art/art_palette";
import {
  LIANA_PICTURES,
  WELCOME_FACES,
  type WelcomeFace,
  lianaWelcoming,
} from "../../view/art/liana";
import { THING_ART } from "../../view/art/things";
import { STAGE_ROLES, stagePalette } from "../../view/colors/palette";
import {
  cutawayPicture,
  doorPicture,
  dressedPicture,
  houseThread,
  roomPicture,
} from "../../view/house/house_pictures";
import {
  CUTAWAY_BOX,
  HOUSE_PLACES,
  HOUSE_TILES,
  MAT_ON_DOOR,
  NAME_REACH,
  TILE_ROUNDING,
} from "../../view/house/house_places";
import { houseButtonInks } from "../../view/colors/house_button";
import { paddingOf, threadOf, weaveInkOf } from "../../view/colors/thread";
import { wishInks } from "../../view/colors/wish_inks";
import { movesNothing } from "../../view/moment/aside";
import { stillMoment } from "../../view/moment/build";
import { FEEL } from "../../view/moment/feel";
import { momentOf } from "../../view/moment/moment_of";
import { roomTileKey, roomTilePicture } from "../../view/house/room_tiles";
import { PICTURE_SIDE, yourPicture } from "../../view/stage/picture";
import { tileKey, tilePicture } from "../../view/tiles/tile_pictures";
import { fuzzballDrop } from "../../view/drag/drop";

/** Liana's mark in each mode as an image's address, written once, as the bar shows it. */
const LIANA_MARKS = {
  dark: svgImageOf(LIANA_PICTURES.dark.mark),
  light: svgImageOf(LIANA_PICTURES.light.mark),
} as const satisfies Readonly<Record<ColorMode, string>>;

/**
 * The felt's masks as CSS images, `svgOf()` of the view's shapes: a patch's
 * trim and wave, cut to its size, and the page's weave, written once; and
 * how far a trim hangs below its patch and is tucked under it.
 */
const FELT_MASKS = {
  trim: (width: number, corner: number): string =>
    svgCssImageOf(trimShape(width, corner)),
  wave: (width: number, height: number, corner: number): string =>
    svgCssImageOf(waveShape(width, height, corner)),
  weave: svgCssImageOf(weaveShape()),
  drop: DROP,
  tuck: TUCK,
} as const;

/** Returns a tile's picture as an image's address, `svgOf()` of the view's drawing, or null for a room's while the house's drawings load. */
function tileImageOf(...drawn: Parameters<typeof tilePicture>): string | null {
  const picture = tilePicture(...drawn);
  return picture === null ? null : svgImageOf(picture);
}

/**
 * Returns the fuzzball at rest as it is dressed, on its backdrop or in the
 * room of the house it stands in, as the Dressing room's tile and a look
 * kept in the album show it, as an image's address, `svgOf()` of the
 * view's drawing, or null for one in a room while the house's drawings
 * load.
 */
function lookImageOf(
  ...drawn: Parameters<typeof dressedPicture>
): string | null {
  const picture = dressedPicture(...drawn);
  return picture === null ? null : svgImageOf(picture);
}

/** Returns a room thing's tile's picture as an image's address, `svgOf()` of the view's drawing. */
function roomTileImageOf(...drawn: Parameters<typeof roomTilePicture>): string {
  return svgImageOf(roomTilePicture(...drawn));
}

/**
 * The house card's parts (C15, C24): where it lays its places' tiles in its
 * cutaway and the stars on the door's mat; its pictures as images'
 * addresses, `svgOf()` of the view's drawings, the cutaway's as the CSS
 * image its background takes, each room's and the dressing room's once
 * the house's drawings have arrived, or null for a fuzzball dressed in a
 * room before; Liana glad; and the thread it is sewn in, her berry.
 */
const HOUSE_CARD = {
  box: CUTAWAY_BOX,
  places: HOUSE_PLACES,
  tiles: HOUSE_TILES,
  rounding: TILE_ROUNDING,
  nameReach: NAME_REACH,
  mat: MAT_ON_DOOR,
  cutaway: (palette: ArtPalette): string =>
    svgCssImageOf(cutawayPicture(palette)),
  room: (...drawn: Parameters<typeof roomPicture>): string =>
    svgImageOf(roomPicture(...drawn)),
  dressed: lookImageOf,
  door: (palette: ArtPalette): string => svgImageOf(doorPicture(palette)),
  liana: (mode: ColorMode): string => svgImageOf(LIANA_PICTURES[mode].glad),
  thread: houseThread,
} as const;

/** Liana at her welcome in each mode, making each of its faces, as images' addresses, `svgOf()` of the view's drawings, written once a mode as the welcome first asks. */
const WELCOME_LIANA = new Map<
  ColorMode,
  Readonly<Record<WelcomeFace, string>>
>();

/** Returns Liana at her welcome in a mode, each of its faces as an image's address, written once. */
function welcomeLiana(mode: ColorMode): Readonly<Record<WelcomeFace, string>> {
  const made = WELCOME_LIANA.get(mode);
  if (made !== undefined) return made;
  const pictures = recordOf(WELCOME_FACES, (face) =>
    svgImageOf(lianaWelcoming(mode, face)),
  );
  WELCOME_LIANA.set(mode, pictures);
  return pictures;
}

/** The picture the player takes (C16): how many pixels a side it is painted, and the stage at rest it shows, for the shell to paint on the device. */
const PICTURE = { side: PICTURE_SIDE, of: yourPicture } as const;

/** The view's parts the shell plays the game with. */
export const VIEW_KIT = {
  FEEL,
  FELT_MASKS,
  HOUSE_CARD,
  LIANA_MARKS,
  PICTURE,
  STAGE_ROLES,
  THING_ART,
  fuzzballDrop,
  houseButtonInks,
  lookImageOf,
  momentOf,
  movesNothing,
  paddingOf,
  roomTileImageOf,
  roomTileKey,
  stagePalette,
  stillMoment,
  threadOf,
  tileImageOf,
  tileKey,
  weaveInkOf,
  welcomeLiana,
  wishInks,
} as const;

/** Describes the view's parts the shell plays the game with, as {@link VIEW_KIT} holds them. */
export type ViewKit = typeof VIEW_KIT;
