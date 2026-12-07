// A tough brick: its row's tile under a die's pips for the hits it has left and
// a crack for each hit it has taken, drawn through `@fz/brick-wall/view/tough`.
// The pips and the cracks are frames of their own, which the kinds that count
// their hits stack over a tile too.

import { toughFrames } from "@fz/brick-wall/view/tough";
import { itemAt } from "@fz/core/records";
import type { KindArt } from "../art";
import { CRACKS, FRAMES, type FrameName, INKS, PIPS } from "../frames";
import { tileBody, tileFrame } from "./brick";

/** The pips' frames, from 2 pips: a brick with a hit left shows none. */
const PIPS_FRAMES: readonly FrameName[] = PIPS.map((pips) => FRAMES.pips(pips));

/** The cracks' frames, from 1 crack. */
const CRACKS_FRAMES: readonly FrameName[] = CRACKS.map((cracks) =>
  FRAMES.cracks(cracks),
);

/**
 * Returns the name of the frame of a brick's pips for the hits it has left,
 * 2 to 6.
 *
 * @throws {RangeError} for a count no pips frame shows.
 */
export function pipsFrame(hits: number): FrameName {
  return itemAt(PIPS_FRAMES, hits - 2);
}

/**
 * Returns the name of the frame of a brick's cracks for the hits it has
 * taken, 1 to 5.
 *
 * @throws {RangeError} for a count no cracks frame shows.
 */
export function cracksFrame(taken: number): FrameName {
  return itemAt(CRACKS_FRAMES, taken - 1);
}

/** The hits a tough brick may have when whole or left, 1 to the most a die shows. */
const HITS = [1, ...PIPS];

/**
 * A tough brick's layers, by tint, then by its hits when whole and left,
 * each from 1: its tile, its pips while it has two hits left or more, and
 * its cracks once it has taken one. Made once, so finding a brick's makes
 * nothing.
 */
const TOUGH_LAYERS: readonly (readonly (readonly (readonly FrameName[])[])[])[] =
  INKS.map((tint) =>
    HITS.map((full) =>
      HITS.filter((hits) => hits <= full).map((hits) => [
        tileFrame(tint),
        ...(hits > 1 ? [pipsFrame(hits)] : []),
        ...(full > hits ? [cracksFrame(full - hits)] : []),
      ]),
    ),
  );

/**
 * How a tough brick is drawn: its row's tile, its pips while it has two
 * hits left or more, and its cracks once it has taken one. It brings the
 * pips' and the cracks' frames to the atlas, the cracks drawn only at a
 * scale that shows the finest detail.
 */
export const TOUGH_ART: KindArt = {
  layersOf: ({ tint, hits, full }) =>
    itemAt(itemAt(itemAt(TOUGH_LAYERS, tint), full - 1), hits - 1),
  frames: (palette, scale) => toughFrames(palette, scale, tileBody, FRAMES),
};
