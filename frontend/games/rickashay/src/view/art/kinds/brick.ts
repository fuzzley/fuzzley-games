// A brick, and the tile most kinds of brick are drawn on: a chunky tile
// with its corners cut at 45°, drawn by `@fz/phaser/bricks` in `CUT_TILE`'s
// shares. Where a tile's corner is cut, a fuzzball turns, so the cut is the
// brick's own edge and not a softened one.

import { cellFrame } from "@fz/brick-wall/view/art";
import { inkAt } from "@fz/brick-wall/view/inks";
import { itemAt } from "@fz/core/records";
import {
  type SlabShares,
  TILE_SLAB,
  slabBody,
  slabCommands,
} from "@fz/phaser/bricks";
import type { Area, DrawCommand } from "@fz/phaser/shapes";
import type { KindArt } from "../art";
import { FRAMES, type FrameName, INKS } from "../frames";

/**
 * The tile's shares of its cell: `TILE_SLAB`'s gap, strip, lip and shades,
 * with each corner of its body cut across at 45°, 0.11 of the cell along
 * each side, and not round.
 */
export const CUT_TILE = {
  ...TILE_SLAB,
  corner: 0,
  cut: 0.11,
} as const satisfies SlabShares;

/** A brick's layers, the plain tile in its tint, by tint, made once, so finding a brick's makes nothing. */
const TILE_LAYERS: readonly (readonly FrameName[])[] = INKS.map((ink) => [
  FRAMES.tile(ink),
]);

/**
 * Returns a tile's body in its cell, lip and all: a whole number of device
 * pixels in from it on each side, which the marks on the tile are laid out
 * in.
 */
export function tileBody(cell: Area): Area {
  return slabBody(cell, CUT_TILE);
}

/**
 * Returns the tile in its cell, in an ink: a darker lip along its foot, its
 * body, and a lighter strip along its top and down the cuts across its top
 * corners, three flat shapes, each with its corners cut across at 45°, the
 * lip's and the strip's straight edges on whole device pixels.
 */
export function tileCommands(cell: Area, ink: number): readonly DrawCommand[] {
  return slabCommands(cell, ink, CUT_TILE);
}

/**
 * How a brick is drawn: the plain tile in its row's ink. It brings the
 * tile in each ink to the atlas, which every kind that stands on a tile in
 * its row's ink shows under its marks.
 */
export const PLAIN_ART = {
  layersOf: ({ tint }) => itemAt(TILE_LAYERS, tint),
  frames: (palette, scale) =>
    INKS.map((ink) =>
      cellFrame(FRAMES.tile(ink), scale, (cell) =>
        tileCommands(cell, inkAt(palette.tints, ink)),
      ),
    ),
} as const satisfies KindArt;
