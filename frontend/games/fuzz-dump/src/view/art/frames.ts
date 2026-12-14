// Every frame the atlas holds, as the scene bakes them.

import type { ArtFrame, ArtScale } from "@fz/phaser/shapes";
import { FUZZBALL_FACES } from "@fz/style/fuzzball";
import type { ArtPalette } from "../colors/art_palette";
import { bodyFrames } from "./bodies";
import { eyesFrame } from "./frame_names";

/**
 * Returns every frame the atlas holds, in a palette at a scale whose unit
 * is a square's side in device pixels, for the scene to bake.
 *
 * Stand-in (A1): the eyes at every face drawn as nothing, a square across.
 */
export function artFrames(
  palette: ArtPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  const side = Math.ceil(scale.unit);
  return [
    ...bodyFrames(palette, scale),
    ...FUZZBALL_FACES.map((face) => ({
      name: eyesFrame(face),
      width: side,
      height: side,
      commands: [],
    })),
  ];
}
