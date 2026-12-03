// The plan every room is drawn to: a square 400 units a side about its
// middle, y down, the wall meeting the floor at its floor line, and the box
// each of its spots' things is drawn inside. The stage's layout, the art
// and the moments all place by it.

import type { Area } from "@fz/phaser/shapes";
import type { SpotId } from "../../../rules/catalog/spots";
import type { View } from "../drawing";

/** How wide and tall a room is, in its units. */
export const ROOM_SIDE = 400;

/** The view the stage's whole square is drawn in, a room, a backdrop or the front door: its middle, and half its side each way. */
export const WHOLE_VIEW: View = [0, 0, ROOM_SIDE / 2];

/** The stage's whole square as an area, in its units about its middle: all of it the stage shows. */
export const WHOLE_AREA: Area = {
  x: -ROOM_SIDE / 2,
  y: -ROOM_SIDE / 2,
  width: ROOM_SIDE,
  height: ROOM_SIDE,
};

/** How far below a room's middle its wall meets its floor. */
export const FLOOR_LINE = 90;

/** The box each spot's thing is drawn inside, in a room's units from its middle: its left edge, its top, its width and its height. */
export const SPOT_BOXES = {
  walls: { x: -200, y: -200, width: 400, height: 290 },
  floor: { x: -200, y: 90, width: 400, height: 110 },
  window: { x: -170, y: -160, width: 124, height: 124 },
  hanging: { x: 52, y: -158, width: 116, height: 104 },
  above: { x: -70, y: -200, width: 140, height: 84 },
  rug: { x: -130, y: 118, width: 260, height: 72 },
  big: { x: -198, y: -40, width: 128, height: 196 },
  corner: { x: 100, y: 0, width: 96, height: 156 },
} as const satisfies Readonly<Record<SpotId, Area>>;
