import type { AtlasBaking } from "@fz/phaser/scene";
import { atlasFrames } from "../view/art/art";
import type { BricksPalette } from "../view/colors/palette";

/** The atlas's texture key, which every image on the field shows a frame of. */
export const ATLAS = "bricks-atlas";

/** Says how the field's atlas is baked, at the layout's own scale. */
export const BRICKS_ATLAS: AtlasBaking<BricksPalette> = {
  key: ATLAS,
  framesOf: atlasFrames,
  scaleOf: (scale) => scale,
};
