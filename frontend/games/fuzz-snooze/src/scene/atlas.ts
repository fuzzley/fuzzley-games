// The scene's one atlas: all the art's frames, baked for the width the sky is
// laid out at, in the shell's palette, and again once either changes.
// `bakeAtlas()` draws it again after a lost context.

import type { AtlasBaking } from "@fz/phaser/scene";
import { atlasFrames, bakedScale } from "../view/art/frames";
import type { ArtPalette } from "../view/colors/art_palette";

/** The atlas's texture key, which an image of the scene is made with. */
export const ATLAS = "fuzz-snooze-atlas";

/** How the atlas is baked: under {@link ATLAS}, with every frame of the art, at the scale `bakedScale()` gives for the width the sky is laid out at. */
export const SKY_ATLAS: AtlasBaking<ArtPalette> = {
  key: ATLAS,
  framesOf: atlasFrames,
  scaleOf: bakedScale,
};
