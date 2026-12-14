// Every frame the atlas holds, as the scene bakes them.

import type { ArtFrame, ArtScale } from "@fz/phaser/shapes";
import type { ArtPalette } from "../colors/art_palette";
import { bodyFrames } from "./bodies";
import { eyesFrames } from "./eyes";
import { staticFrames } from "./static";
import { trayFrames } from "./tray";
import { tuftFrames } from "./tufts";

/**
 * Returns every frame the atlas holds, in a palette at a scale whose unit
 * is a square's side in device pixels, for the scene to bake.
 */
export function artFrames(
  palette: ArtPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return [
    ...bodyFrames(palette, scale),
    ...eyesFrames(scale),
    ...trayFrames(palette, scale),
    ...staticFrames(palette, scale),
    ...tuftFrames(palette, scale),
  ];
}
