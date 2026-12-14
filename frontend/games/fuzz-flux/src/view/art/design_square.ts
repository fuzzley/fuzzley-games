// The square the design draws its art on, the one `@fz/phaser/fuzzball`
// draws the six kinds on, 100 units across, a fuzzball's body a disc 58 of
// them across about its middle; and what turns a drawing on it into a
// frame's device pixels. Every frame is drawn on it, so the art keeps the
// design's proportions at every size a square takes.

import { KIND_BODY, KIND_SQUARE } from "@fz/phaser/fuzzball";
import { type ArtScale, type DrawCommand, scaledBy } from "@fz/phaser/shapes";

/** How many units across the design draws a square: the kinds' own, so every frame lines up with them. */
export const SQUARE = KIND_SQUARE;

/** A fuzzball's body's radius, in the design's units: the kinds' own, a disc 58% of its square across. */
export const BODY = KIND_BODY;

/** Returns a drawing on the design's square in device pixels, at a scale whose unit is a square. */
export function inPixels(
  commands: readonly DrawCommand[],
  scale: ArtScale,
): readonly DrawCommand[] {
  const by = scale.unit / SQUARE;
  return commands.map((command) => scaledBy(command, by));
}

/** Returns a width in the design's units, or a CSS pixel's whole device pixels where it would draw less at a scale. */
export function atLeastAPixel(units: number, scale: ArtScale): number {
  return Math.max(units, (Math.ceil(scale.pixelRatio) * SQUARE) / scale.unit);
}
