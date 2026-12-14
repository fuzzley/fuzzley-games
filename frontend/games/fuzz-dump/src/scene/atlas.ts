// The one atlas every image on the board shows a frame of: the art's
// frames, baked at whole device pixels for the board's square, in the art's
// palette, and again once either changes. `bakeAtlas()` draws it again
// after a lost context.

import type { AtlasBaking } from "@fz/phaser/scene";
import type { ArtScale } from "@fz/phaser/shapes";
import { artFrames } from "../view/art/frames";
import type { ArtPalette } from "../view/colors/art_palette";

/** The atlas's texture key, which every image on the board shows a frame of. */
export const ATLAS = "fuzz-dump-atlas";

/**
 * How the board's atlas is baked: under {@link ATLAS}, every frame the art
 * draws, at the board's own square, so each shows a device pixel to a
 * device pixel.
 */
export const BOARD_ATLAS: AtlasBaking<ArtPalette> = {
  key: ATLAS,
  framesOf: artFrames,
  scaleOf: (layout: ArtScale): ArtScale => layout,
};
