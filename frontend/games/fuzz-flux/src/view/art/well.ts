// A square's well, the rounded square a fuzzball sits in, a shade off the
// page and inset from its square, so the page shows between one well and
// the next. A board's gap is a square with no well: the page shows through
// it, edged by its neighbors' wells and their round corners, as the design
// draws it, so no frame draws a gap or its edge.

import {
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  type Point,
  centered,
  roundRect,
} from "@fz/phaser/shapes";
import type { BoardPalette } from "../colors/palette";
import { SQUARE, inPixels } from "./design_square";
import { FRAMES } from "./frame_names";

/** How far a well is inset from its square's edge all round, in the design's units. */
const INSET = 3;

/** The radius of a well's corners, in the design's units. */
const CORNER = 17;

/** Half a well's width, in the design's units. */
const HALF = SQUARE / 2 - INSET;

/** Returns a square's well in a color, on the design's square about its middle. */
export function wellOf(color: number): DrawCommand {
  return roundRect(
    { x: -HALF, y: -HALF, width: 2 * HALF, height: 2 * HALF },
    CORNER,
    { color },
  );
}

/** Returns whether a point on the design's square, about its middle, lies inside its well, at least a margin in from the well's edge. */
export function withinWell({ x, y }: Point, margin: number): boolean {
  const half = HALF - margin;
  const corner = Math.max(0, CORNER - margin);
  const across = Math.abs(x) - (half - corner);
  const down = Math.abs(y) - (half - corner);
  return (
    Math.abs(x) <= half &&
    Math.abs(y) <= half &&
    Math.hypot(Math.max(0, across), Math.max(0, down)) <= corner
  );
}

/** Returns a square's well in a palette at a scale, drawn about its square's middle. */
export function wellFrame(palette: BoardPalette, scale: ArtScale): ArtFrame {
  return centered(FRAMES.square, inPixels([wellOf(palette.square)], scale));
}
