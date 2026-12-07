// A moss brick, which grows a hit back after each round it survives: an
// earthy tile under a scalloped cap of moss with a two-leaved sprout cut
// out of it (`@fz/phaser/bricks`' `mossCap()`), and a die's pips below for
// the hits it has left. Its tile is the amber ink's, which a brick in an
// amber row shows too, and its cap and its pips are frames of their own over
// it.

import { cellFrame } from "@fz/brick-wall/view/art";
import { TINT, inkAt } from "@fz/brick-wall/view/inks";
import { itemAt } from "@fz/core/records";
import { mossCap } from "@fz/phaser/bricks";
import { type Area, type DrawCommand, diePips } from "@fz/phaser/shapes";
import type { KindArt } from "../art";
import { FRAMES, type FrameName, MOSS_HITS } from "../frames";
import { CUT_TILE } from "./brick";

/**
 * Where a die's middle pip sits in its cell, below the cap, how far apart
 * its pips are and how round each is, as shares of the cell, keeping each
 * pip a device pixel off the tile's lip and the scallops' shadows at every
 * scale.
 */
const DIE = { across: 0.5, down: 0.637, step: 0.14, radius: 0.056 } as const;

/** A moss brick's layers, by its hits left from 1: the amber tile and its cap, and its pips from 2 hits left. Made once, so finding a brick's makes nothing. */
const MOSS_LAYERS: readonly (readonly FrameName[])[] = [
  [FRAMES.tile(TINT.amber), FRAMES.mossCap],
  ...MOSS_HITS.map((hits) => [
    FRAMES.tile(TINT.amber),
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
 * How a moss brick is drawn: the amber tile, whatever its row, its cap,
 * and its pips while it has two hits left or more, as a tough brick's die
 * shows them, so a hit grown back shows. It brings its cap's frame and its
 * pips' to the atlas, each drawn at every scale, since they are what tell
 * the kind and its hits.
 *
 * It finds no layers for no hits left, or for more than 3, throwing a
 * `RangeError`.
 */
export const MOSS_ART = {
  layersOf: ({ hits }) => itemAt(MOSS_LAYERS, hits - 1),
  frames: (palette, scale) => [
    cellFrame(FRAMES.mossCap, scale, (cell) =>
      mossCap(
        cell,
        CUT_TILE,
        {
          cap: palette.mossCap,
          green: inkAt(palette.tints, TINT.green),
          sprout: palette.mark,
        },
        scale.pixelRatio,
      ),
    ),
    ...MOSS_HITS.map((hits) =>
      cellFrame(FRAMES.moss(hits), scale, (cell) =>
        pipsCommands(cell, hits, palette.mark),
      ),
    ),
  ],
} as const satisfies KindArt;
