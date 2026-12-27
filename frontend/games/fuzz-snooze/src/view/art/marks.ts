// What moves over the sky besides the fuzzballs and their tufts, a frame of
// each about its middle: a spark, a short zigzag of static; a yawn, a soft
// ring with its breath over it; and the rings that spread at a wake and
// where a yawn is popped, which the scene draws larger as they do. No two of
// them are shaped alike, so none is told by its color alone.

import {
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  ORIGIN,
  arcPoints,
  centered,
  placed,
  ring,
  stroke,
  widthOf,
} from "@fz/phaser/shapes";
import type { ArtPalette } from "../colors/art_palette";
import { MARKS, type Mark, RING_RADII } from "./frame_names";

/** A spark: its zigzag from its foot up, in widths from its middle, and how wide its line is. */
const SPARK = {
  points: [
    { x: 0.02, y: 0.26 },
    { x: -0.07, y: 0.08 },
    { x: 0.06, y: 0.02 },
    { x: -0.05, y: -0.14 },
    { x: 0.03, y: -0.27 },
  ],
  width: 0.075,
} as const;

/** A yawn, in widths: its ring's radius and how wide the ring's line is, then its breath, a short line up for each, how far across from its middle, from how far up to how far up, and how wide each is, and how wide the rim is around it all. */
const YAWN = {
  radius: 0.2,
  width: 0.06,
  breath: [
    { x: -0.12, from: 0.34, to: 0.42 },
    { x: 0, from: 0.37, to: 0.48 },
    { x: 0.12, from: 0.34, to: 0.42 },
  ],
  breathWidth: 0.045,
  rim: 0.04,
} as const;

/**
 * How wide each ring's line is, in widths at a scale of 1, where the ring is
 * as large as it spreads: wider than it looks over most of its spread, since
 * a ring drawn smaller has a thinner line.
 */
const RING_WIDTHS = { ring: 0.05, pop: 0.075 } as const;

/** The broken ring where a yawn is popped: how many pieces it is in, how far round the first starts, in radians clockwise from the right, and how far round each runs. */
const POP = { pieces: 4, from: 0.4, runs: 0.7 } as const;

/** Returns a spark in the static's color. */
function sparkDrawing(
  { static: color }: ArtPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  return stroke(placed(SPARK.points, scale.unit), {
    color,
    width: widthOf(SPARK.width, scale),
  });
}

/** Returns a yawn about its ring's middle, where the rules have it, in a rim of the sky's color, by which it shows over the fuzzballs it drifts down past. */
function yawnDrawing(
  { ground, yawn }: ArtPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  const drawnIn = (color: number, rim: number): readonly DrawCommand[] => {
    const breath = { color, width: widthOf(YAWN.breathWidth, scale) + 2 * rim };
    return [
      ring(ORIGIN, YAWN.radius * scale.unit, {
        color,
        width: widthOf(YAWN.width, scale) + 2 * rim,
      }),
      ...YAWN.breath.flatMap(({ x, from, to }) =>
        stroke(
          placed(
            [
              { x, y: -from },
              { x, y: -to },
            ],
            scale.unit,
          ),
          breath,
        ),
      ),
    ];
  };
  return [...drawnIn(ground, widthOf(YAWN.rim, scale)), ...drawnIn(yawn, 0)];
}

/** Returns the ring that spreads at a wake, a stir or a landing. */
function ringDrawing(
  { static: color }: ArtPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  return [
    ring(ORIGIN, RING_RADII.ring * scale.unit, {
      color,
      width: widthOf(RING_WIDTHS.ring, scale),
    }),
  ];
}

/** Returns the broken ring that spreads where a yawn is popped. */
function popDrawing(
  { yawn: color }: ArtPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  const style = { color, width: widthOf(RING_WIDTHS.pop, scale) };
  return Array.from({ length: POP.pieces }, (_, piece) => {
    const from = POP.from + (piece / POP.pieces) * 2 * Math.PI;
    return stroke(
      arcPoints(ORIGIN, RING_RADII.pop * scale.unit, from, from + POP.runs),
      style,
    );
  }).flat();
}

/** What draws each mark about its middle. */
const DRAWINGS: Readonly<
  Record<Mark, (palette: ArtPalette, scale: ArtScale) => readonly DrawCommand[]>
> = {
  spark: sparkDrawing,
  yawn: yawnDrawing,
  ring: ringDrawing,
  pop: popDrawing,
};

/** Returns the frame of each mark, in a palette at a scale whose unit is a width. */
export function markFrames(
  palette: ArtPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return MARKS.map((mark) => centered(mark, DRAWINGS[mark](palette, scale)));
}
