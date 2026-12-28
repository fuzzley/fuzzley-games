// Every frame the scene's atlas holds, and the scale it is baked at.

import type { ArtFrame, ArtScale } from "@fz/phaser/shapes";
import type { ArtPalette } from "../colors/art_palette";
import { bodyFrames } from "./bodies";
import { eyesFrames } from "./eyes";
import { markFrames } from "./marks";
import { pictureFrames } from "./pictures";
import { rugFrame } from "./rug";
import { speckFrame } from "./specks";
import { tuftFrames } from "./tufts";

/**
 * The most device pixels a width is baked at, which keeps the rug, the
 * widest frame, and so the atlas, to 2,048 pixels a side.
 *
 * Only a canvas over 3,100 device pixels tall lays the sky out larger.
 */
const MOST_BAKED_WIDTH = 224;

/**
 * Returns the scale the atlas is baked at for a layout's, a width in whole
 * device pixels: its own, up to {@link MOST_BAKED_WIDTH}.
 *
 * On a larger layout the scene draws each frame larger than it was baked, by
 * the layout's width over the baked one.
 */
export function bakedScale(scale: ArtScale): ArtScale {
  return { ...scale, unit: Math.min(scale.unit, MOST_BAKED_WIDTH) };
}

/** Returns every frame the atlas holds, in a palette at a scale whose unit is a width: those the scene draws with, then the pictures the shell shows. */
export function atlasFrames(
  palette: ArtPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return [
    ...bodyFrames(palette, scale),
    ...eyesFrames(scale),
    ...markFrames(palette, scale),
    ...tuftFrames(palette, scale),
    speckFrame(palette, scale),
    rugFrame(palette, scale),
    ...pictureFrames(palette, scale),
  ];
}
