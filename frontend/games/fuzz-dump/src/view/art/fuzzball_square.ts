// The square `@fz/phaser/fuzzball` draws the six kinds on, 100 units
// across, and what turns a drawing on it into a frame's device pixels: the
// kinds' square fills 0.985 of a square, the most at which no kind, its fur
// on end, spans more than its square. It is the bake's scale, one for all
// six kinds, not a new drawing.

import { KIND_BODY, KIND_SQUARE } from "@fz/phaser/fuzzball";
import { type ArtScale, type DrawCommand, scaledBy } from "@fz/phaser/shapes";
import { FUZZBALL } from "@fz/style/fuzzball";

/**
 * How much of a square the kinds' square fills: the most at which no kind
 * with its fur on end spans more than a square across or down, red the
 * tallest.
 *
 * The house's kinds stand further out on end, for their size at rest, than
 * the design's, so at this scale blue at rest spans 0.77 of its square,
 * where the design's spans 0.87.
 */
export const FILL = 0.985;

/**
 * How many squares a unit of the house fuzzball's grid is, on a fuzzball
 * as the atlas bakes it: the unit its eyes, a look's shift of them and
 * static's sparks are drawn in.
 */
export const HOUSE_GRID = (FILL * KIND_BODY) / FUZZBALL.body.r / KIND_SQUARE;

/** Returns a drawing on the kinds' square in a frame's device pixels, at a scale whose unit is a square, the kinds' square filling {@link FILL} of it. */
export function fuzzballPixels(
  commands: readonly DrawCommand[],
  scale: ArtScale,
): readonly DrawCommand[] {
  const by = (scale.unit * FILL) / KIND_SQUARE;
  return commands.map((command) => scaledBy(command, by));
}
