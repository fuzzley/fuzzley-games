// Where each of a room's spots is pressed on the stage: its box, grown
// about its middle to a finger's tap where it is smaller, as it is on a
// small stage, and kept on the stage.

import { recordOf } from "@fz/core/records";
import type { Area } from "@fz/phaser/shapes";
import { SPOT_IDS, type SpotId } from "../../rules/catalog/spots";

/** The least a spot's button is a side, in CSS px: a finger's tap. */
export const LEAST_SPOT = 44;

/** Returns a length grown to the least it may be, about its middle, and kept within a span, as a start and a length. */
function grownWithin(
  start: number,
  length: number,
  least: number,
  span: { readonly start: number; readonly length: number },
): readonly [start: number, length: number] {
  const grown = Math.min(Math.max(length, least), span.length);
  const middle = start + length / 2;
  const first = Math.min(
    Math.max(middle - grown / 2, span.start),
    span.start + span.length - grown,
  );
  return [first, grown];
}

/**
 * Returns each spot's button, in CSS pixels, from the spots' boxes as the
 * stage lays them out: each at least `least` a side, grown about its
 * middle, and kept within the stage, against its edge where it would
 * reach past it.
 */
export function spotButtons(
  spots: Readonly<Record<SpotId, Area>>,
  stage: Area,
  least: number,
): Readonly<Record<SpotId, Area>> {
  return recordOf(SPOT_IDS, (spot) => {
    const { x, y, width, height } = spots[spot];
    const [left, wide] = grownWithin(x, width, least, {
      start: stage.x,
      length: stage.width,
    });
    const [top, tall] = grownWithin(y, height, least, {
      start: stage.y,
      length: stage.height,
    });
    return { x: left, y: top, width: wide, height: tall };
  });
}
