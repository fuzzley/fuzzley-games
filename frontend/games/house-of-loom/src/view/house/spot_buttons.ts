// Which of a room's spots are pressed on the stage, and where: every spot
// of a room being decorated, and in the dressing room each spot of the room
// the look stands in whose thing answers a tap; each at its box, grown
// about its middle to a finger's tap where it is smaller, as it is on a
// small stage, and kept on the stage.

import { clamp } from "@fz/core/math";
import { recordOf } from "@fz/core/records";
import type { Area } from "@fz/phaser/shapes";
import { SPOT_IDS, type SpotId } from "../../rules/catalog/spots";
import type { Decor } from "../../rules/house/decor";
import { answersTap } from "../../rules/house/decorate";
import { decorBehind } from "../../rules/house/room_backdrop";
import { FINGER_CSS_PX } from "../stage/stage_layout";
import type { OnStage } from "../stage/stage_view";

/** Describes the spots pressed on the stage: the room that holds them, as it is decorated, and the spots, back to front. */
export interface PressedSpots {
  readonly decor: Decor;
  readonly spots: readonly SpotId[];
}

/**
 * Returns the spots pressed on the stage: every spot of a room being
 * decorated, where a tap opens its shelf, or in the dressing room each
 * spot of the room the look stands in whose thing answers a tap; or null
 * where a backdrop of the wardrobe's stands behind the fuzzball.
 */
export function pressedSpots(on: OnStage): PressedSpots | null {
  if (on.kind === "room") return { decor: on.decor, spots: SPOT_IDS };
  const decor = decorBehind(on.look, on.house);
  if (decor === null) return null;
  return { decor, spots: SPOT_IDS.filter((spot) => answersTap(decor, spot)) };
}

/** Returns a length grown to a finger's tap, about its middle, and kept within a span, as a start and a length. */
function grownWithin(
  start: number,
  length: number,
  span: { readonly start: number; readonly length: number },
): readonly [start: number, length: number] {
  const grown = clamp(length, FINGER_CSS_PX, span.length);
  const middle = start + length / 2;
  const first = clamp(
    middle - grown / 2,
    span.start,
    span.start + span.length - grown,
  );
  return [first, grown];
}

/**
 * Returns each spot's button, in CSS pixels, from the spots' boxes as the
 * stage lays them out: each at least a finger's tap a side, grown about
 * its middle, and kept within the stage, against its edge where it would
 * reach past it.
 */
export function spotButtons(
  spots: Readonly<Record<SpotId, Area>>,
  stage: Area,
): Readonly<Record<SpotId, Area>> {
  return recordOf(SPOT_IDS, (spot) => {
    const { x, y, width, height } = spots[spot];
    const [left, wide] = grownWithin(x, width, {
      start: stage.x,
      length: stage.width,
    });
    const [top, tall] = grownWithin(y, height, {
      start: stage.y,
      length: stage.height,
    });
    return { x: left, y: top, width: wide, height: tall };
  });
}
