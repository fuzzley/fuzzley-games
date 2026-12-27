// The rug along the sky's foot, one frame as wide as the sky and as tall as
// the rules have the rug: a plain strip, a band along its top and its
// bottom, a row of zigzags between them, and a fringe at each end.

import {
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  type Point,
  rect,
  stroke,
  widthOf,
} from "@fz/phaser/shapes";
import { RUG_HEIGHT, SKY_WIDTH } from "../../rules/field/sky";
import type { ArtPalette } from "../colors/art_palette";

// Every length is in widths, a place across from the rug's left end, and a
// height up from its foot.

/** The strip: how far in from either end of the rug it stops, for the fringe, and from what height to what height it lies. */
const STRIP = { inset: 0.14, from: 0.04, to: 0.9 } as const;

/** The bands: how far in from either end of the rug they stop, the height of each, and how wide they are. */
const BANDS = { inset: 0.3, heights: [0.2, 0.74], width: 0.04 } as const;

/** The zigzags: how many there are, how far apart, how far across each goes, the heights its corners take in turn, and how wide its line is. */
const ZIGZAGS = {
  count: 14,
  every: 0.6,
  across: 0.45,
  heights: [0.4, 0.54, 0.4, 0.54],
  width: 0.05,
} as const;

/** The fringe's threads at either end: how far in from the end of the rug each starts, on its way to the strip, their heights, and how wide each is. */
const FRINGE = {
  inset: 0.06,
  heights: [0.1, 0.23, 0.36, 0.49, 0.62, 0.75, 0.88],
  width: 0.035,
} as const;

/** The path of each band, end to end. */
const BAND_PATHS: readonly (readonly Point[])[] = BANDS.heights.map((y) => [
  { x: BANDS.inset, y },
  { x: SKY_WIDTH - BANDS.inset, y },
]);

/** The path of each zigzag, from the left, the row of them as far from either end of the rug. */
const ZIGZAG_PATHS: readonly (readonly Point[])[] = Array.from(
  { length: ZIGZAGS.count },
  (_, i) => {
    const { count, every, across, heights } = ZIGZAGS;
    const start = (SKY_WIDTH - (count - 1) * every - across) / 2 + i * every;
    return heights.map((y, corner) => ({
      x: start + (across * corner) / (heights.length - 1),
      y,
    }));
  },
);

/** The path of each of the fringe's threads, at the left end and then at the right. */
const FRINGE_PATHS: readonly (readonly Point[])[] = FRINGE.heights.flatMap(
  (y) => [
    [
      { x: FRINGE.inset, y },
      { x: STRIP.inset, y },
    ],
    [
      { x: SKY_WIDTH - STRIP.inset, y },
      { x: SKY_WIDTH - FRINGE.inset, y },
    ],
  ],
);

/** Returns the rug, a frame exactly as large as the rules' rug, in a palette at a scale whose unit is a width in whole device pixels. */
export function rugFrame(palette: ArtPalette, scale: ArtScale): ArtFrame {
  const { unit } = scale;
  const drawn = (
    paths: readonly (readonly Point[])[],
    color: number,
    width: number,
  ): readonly DrawCommand[] =>
    paths.flatMap((path) =>
      stroke(
        path.map(({ x, y }) => ({ x: x * unit, y: (RUG_HEIGHT - y) * unit })),
        { color, width: widthOf(width, scale) },
      ),
    );
  const strip = {
    x: STRIP.inset * unit,
    y: (RUG_HEIGHT - STRIP.to) * unit,
    width: (SKY_WIDTH - 2 * STRIP.inset) * unit,
    height: (STRIP.to - STRIP.from) * unit,
  };
  return {
    name: "rug",
    width: SKY_WIDTH * unit,
    height: RUG_HEIGHT * unit,
    commands: [
      rect(strip, { color: palette.rug }),
      ...drawn(BAND_PATHS, palette.rugBand, BANDS.width),
      ...drawn(ZIGZAG_PATHS, palette.rugBand, ZIGZAGS.width),
      ...drawn(FRINGE_PATHS, palette.rugFringe, FRINGE.width),
    ],
  };
}
