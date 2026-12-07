// Brick Fuzz Pop's own art marks and geometry constants: an eighth of a turn,
// the way along a tile's horizontal edge, and the lightning bolt a brick is
// marked with.

import {
  type FillStyle,
  type Point,
  type PolygonCommand,
  placed,
  polygon,
} from "@fz/phaser/shapes";

/** The cosine and the sine of an eighth of a turn. */
export const EIGHTH = Math.SQRT1_2;

/** The way along a tile's top or bottom edge, which a crack from it is cut along. */
export const ACROSS: Point = { x: 1, y: 0 };

/** The lightning bolt a brick is marked with, about its middle, two units tall. */
const BOLT_MARK: readonly Point[] = [
  { x: -0.08, y: -1 },
  { x: 0.5, y: -1 },
  { x: 0.14, y: -0.2 },
  { x: 0.62, y: -0.2 },
  { x: -0.3, y: 1 },
  { x: -0.04, y: 0.12 },
  { x: -0.56, y: 0.12 },
];

/** Returns the lightning bolt a brick is marked with, about a middle, reaching half its height up and down from it. */
export function boltMark(
  middle: Point,
  half: number,
  style: FillStyle,
): PolygonCommand {
  return polygon(placed(BOLT_MARK, half, middle), style);
}
