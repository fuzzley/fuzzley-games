// The view's parts the shell plays the game with: the moments a tap plays
// as, at the design's feel, the stage's colors and the wardrobe's drawings
// the scene draws it in, the felt's masks and the colors it is sewn and
// padded in, Liana's mark, and the shelves' tiles' pictures.
// The shell loads this file with import(), and takes it by type alone
// elsewhere, so only a chunk of its own carries the moments' and the art's
// code, as the art's module is the shelf's pictures' and the scene's.

import type { ColorMode } from "@fz/style/themes";
import {
  DROP,
  TUCK,
  trimShape,
  waveShape,
  weaveShape,
} from "../../view/art/felt";
import { LIANA_PICTURES } from "../../view/art/liana";
import { THING_ART } from "../../view/art/things";
import { STAGE_ROLES, stagePalette } from "../../view/colors/palette";
import { paddingOf, threadOf, weaveInkOf } from "../../view/colors/thread";
import { movesNothing } from "../../view/moment/aside";
import { stillMoment } from "../../view/moment/build";
import { FEEL } from "../../view/moment/feel";
import { momentOf } from "../../view/moment/moment_of";
import { tileKey, tilePicture } from "../../view/tiles/tile_pictures";
import { cssImageOf, imageOf } from "./image_of";

/** Liana's mark in each mode as an image's address, written once, as the bar shows it. */
const LIANA_MARKS = {
  dark: imageOf(LIANA_PICTURES.dark.mark),
  light: imageOf(LIANA_PICTURES.light.mark),
} as const satisfies Readonly<Record<ColorMode, string>>;

/**
 * The felt's masks as CSS images, `svgOf()` of the view's shapes: a patch's
 * trim and wave, cut to its size, and the page's weave, written once; and
 * how far a trim hangs below its patch and is tucked under it.
 */
const FELT_MASKS = {
  trim: (width: number, corner: number): string =>
    cssImageOf(trimShape(width, corner)),
  wave: (width: number, height: number, corner: number): string =>
    cssImageOf(waveShape(width, height, corner)),
  weave: cssImageOf(weaveShape()),
  drop: DROP,
  tuck: TUCK,
} as const;

/** Returns a tile's picture as an image's address, `svgOf()` of the view's drawing, or null for a room's while the house's drawings load. */
function tileImageOf(...drawn: Parameters<typeof tilePicture>): string | null {
  const picture = tilePicture(...drawn);
  return picture === null ? null : imageOf(picture);
}

/** The view's parts the shell plays the game with. */
export const VIEW_KIT = {
  FEEL,
  FELT_MASKS,
  LIANA_MARKS,
  STAGE_ROLES,
  THING_ART,
  momentOf,
  movesNothing,
  paddingOf,
  stagePalette,
  stillMoment,
  threadOf,
  tileImageOf,
  tileKey,
  weaveInkOf,
} as const;

/** Describes the view's parts the shell plays the game with, as {@link VIEW_KIT} holds them. */
export type ViewKit = typeof VIEW_KIT;
