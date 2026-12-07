// A tough brick: its row's tile under a die's pips for the hits it has
// left and a crack from an edge for each hit it has taken, drawn through
// `@fz/brick-wall/view/tough`'s `toughFrames()`.

import { toughFrames } from "@fz/brick-wall/view/tough";
import { itemAt } from "@fz/core/records";
import type { KindArt } from "../art";
import { CRACKS, FRAMES, type FrameName, INKS, PIPS } from "../frames";
import { tileBody } from "./brick";

/** The pips' frames, from 2 pips: a brick with a hit left shows none. */
const PIPS_FRAMES: readonly FrameName[] = PIPS.map((pips) => FRAMES.pips(pips));

/** The cracks' frames, from 1 crack. */
const CRACKS_FRAMES: readonly FrameName[] = CRACKS.map((cracks) =>
  FRAMES.cracks(cracks),
);

/**
 * A tough brick's layers, by tint, then by its hits when whole, from 2,
 * then by its hits left, from 1: its tile, its pips while it has two hits
 * left or more, and its cracks once it has taken one. Made once, so
 * finding a brick's makes nothing.
 */
const TOUGH_LAYERS: readonly (readonly (readonly (readonly FrameName[])[])[])[] =
  INKS.map((ink) =>
    PIPS.map((full) =>
      Array.from({ length: full }, (_, i) => i + 1).map((hits) => [
        FRAMES.tile(ink),
        ...(hits > 1 ? [itemAt(PIPS_FRAMES, hits - 2)] : []),
        ...(full > hits ? [itemAt(CRACKS_FRAMES, full - hits - 1)] : []),
      ]),
    ),
  );

/**
 * How a tough brick is drawn: its row's tile, its pips while it has two
 * hits left or more, and its cracks once it has taken one. It brings the
 * pips' and the cracks' frames to the atlas, the cracks drawn only at a
 * scale that shows the finest detail.
 */
export const TOUGH_ART = {
  layersOf: ({ tint, hits, full }) =>
    itemAt(itemAt(itemAt(TOUGH_LAYERS, tint), full - 2), hits - 1),
  frames: (palette, scale) =>
    toughFrames(palette, scale, tileBody, {
      pips: FRAMES.pips,
      cracks: FRAMES.cracks,
    }),
} as const satisfies KindArt;
