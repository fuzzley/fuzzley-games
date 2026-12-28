// The few still specks of the sky: where they lie, and the frame that each of
// them shows.

import {
  type ArtFrame,
  type ArtScale,
  ORIGIN,
  type Point,
  centered,
  circle,
} from "@fz/phaser/shapes";
import type { ArtPalette } from "../colors/art_palette";

/** How large each of the sky's still specks is, its radius in widths. */
export const SPECK_RADIUS = 0.045;

/**
 * Where the sky's still specks lie, in widths from its bottom left corner,
 * `y` up, as the rules measure it: a few, spread over all of it and clear
 * of the rug. The flock and all else pass in front of them.
 */
export const SPECKS: readonly Point[] = [
  { x: 0.7, y: 13 },
  { x: 2, y: 11.5 },
  { x: 3.7, y: 13.3 },
  { x: 5.7, y: 12.3 },
  { x: 7.7, y: 13.2 },
  { x: 8.5, y: 10.4 },
  { x: 0.45, y: 8.7 },
  { x: 2.8, y: 8.1 },
  { x: 4.95, y: 9.7 },
  { x: 7, y: 7.7 },
  { x: 1.35, y: 5.6 },
  { x: 4.2, y: 5.2 },
  { x: 6.4, y: 4.6 },
  { x: 8.3, y: 5.9 },
  { x: 2.5, y: 3.1 },
  { x: 5.4, y: 2.5 },
];

/** Returns a speck about its middle, in a palette at a scale whose unit is a width: baked, since Phaser works a live circle's corners out anew every frame. */
export function speckFrame(
  { speck: color }: ArtPalette,
  { unit }: ArtScale,
): ArtFrame {
  return centered("speck", [circle(ORIGIN, SPECK_RADIUS * unit, { color })]);
}
