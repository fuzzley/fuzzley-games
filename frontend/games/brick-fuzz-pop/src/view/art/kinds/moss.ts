// A moss brick, which grows a hit back after each round it survives: an earthy
// tile under a scalloped cap of moss with a two-leaved sprout cut out of it,
// `@fz/phaser/bricks`' `mossCap()`, and a die's pips below for the hits it has
// left. Its tile is the plain brick's in amber, the moss's body, and its cap
// and its pips are frames over it.

import { cellFrame } from "@fz/brick-wall/view/art";
import { TINT, inkAt } from "@fz/brick-wall/view/inks";
import { itemAt } from "@fz/core/records";
import { TILE_SLAB, mossCap } from "@fz/phaser/bricks";
import { type Area, type DrawCommand, diePips } from "@fz/phaser/shapes";
import type { KindArt } from "../art";
import { FRAMES, type FrameName, THICK_HITS } from "../frames";
import { tileFrame } from "./brick";

/** The tint of the tile under a moss brick's cap, which is the moss's body in every palette. */
export const MOSS_TINT = TINT.amber;

/** Where a die's middle pip sits in its cell, below the cap, and how far apart its pips are, as shares of the cell: a little higher and tighter than the design's, so each pip keeps a device pixel off the tile's lip and the shadows at every scale. */
const DIE = { across: 0.5, down: 0.637, step: 0.14, radius: 0.056 } as const;

/** A moss brick's layers, by its hits left from 1: its tile, its cap, and its pips from 2. Made once, so finding a brick's makes nothing. */
const MOSS_LAYERS: readonly (readonly FrameName[])[] = [
  [tileFrame(MOSS_TINT), FRAMES.mossCap],
  ...THICK_HITS.map((hits) => [
    tileFrame(MOSS_TINT),
    FRAMES.mossCap,
    FRAMES.moss(hits),
  ]),
];

/** Returns a moss brick's die of pips for its hits left, below its cap, cut out in a color. */
function pipsCommands(
  cell: Area,
  hits: number,
  color: number,
): readonly DrawCommand[] {
  return diePips(
    hits,
    {
      x: cell.x + DIE.across * cell.width,
      y: cell.y + DIE.down * cell.height,
    },
    DIE.step * cell.width,
    DIE.radius * cell.width,
    { color },
  );
}

/**
 * How a moss brick is drawn: the amber tile, its cap, and its pips while
 * it has two hits left or more, as a tough brick's die shows them, so a
 * hit grown back reads at every scale. It brings its cap's frame and its
 * pips' to the atlas; the tile is the plain brick's.
 */
export const MOSS_ART: KindArt = {
  layersOf: ({ hits }) => itemAt(MOSS_LAYERS, hits - 1),
  frames: (palette, scale) => {
    const { face, glyph } = palette.kinds.moss;
    const green = inkAt(palette.tints, TINT.green);
    return [
      cellFrame(FRAMES.mossCap, scale, (cell) =>
        mossCap(
          cell,
          TILE_SLAB,
          { cap: face, green, sprout: glyph },
          scale.pixelRatio,
        ),
      ),
      ...THICK_HITS.map((hits) =>
        cellFrame(FRAMES.moss(hits), scale, (cell) =>
          pipsCommands(cell, hits, glyph),
        ),
      ),
    ];
  },
};
