// The view's parts the shell plays the game with: the moments a tap plays
// as, at the design's feel, the stage's colors and the wardrobe's drawings
// the scene draws it in, and Liana's mark.
// The shell loads this file with import(), and takes it by type alone
// elsewhere, so only a chunk of its own carries the moments' and the art's
// code, as the art's module is the shelf's pictures' and the scene's.

import { type Painting, svgOf } from "@fz/phaser/shapes";
import type { ColorMode } from "@fz/style/themes";
import { LIANA_PICTURES } from "../../view/art/liana";
import { THING_ART } from "../../view/art/things";
import { STAGE_ROLES, stagePalette } from "../../view/colors/palette";
import { stillMoment } from "../../view/moment/build";
import { FEEL } from "../../view/moment/feel";
import { momentOf } from "../../view/moment/moment_of";

/** Returns a painting as an image's address: `svgOf()` written into a `data:` URL. */
function imageOf(painting: Painting): string {
  return `data:image/svg+xml,${encodeURIComponent(svgOf(painting))}`;
}

/** Liana's mark in each mode as an image's address, written once, as the bar shows it. */
const LIANA_MARKS = {
  dark: imageOf(LIANA_PICTURES.dark.mark),
  light: imageOf(LIANA_PICTURES.light.mark),
} as const satisfies Readonly<Record<ColorMode, string>>;

/** The view's parts the shell plays the game with. */
export const VIEW_KIT = {
  FEEL,
  LIANA_MARKS,
  STAGE_ROLES,
  THING_ART,
  momentOf,
  stagePalette,
  stillMoment,
} as const;

/** Describes the view's parts the shell plays the game with, as {@link VIEW_KIT} holds them. */
export type ViewKit = typeof VIEW_KIT;
