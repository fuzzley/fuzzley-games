import { mixColors } from "../color";
import {
  type Area,
  type CircleCommand,
  type DrawCommand,
  type FillStyle,
  circle,
  pointAt,
  stroke,
  within,
} from "../shapes";
import { WHITE, requireSquare, widthIn } from "./square_mark";

/** How wide a stroke of sheen is, as a share of its square. */
const SHEEN_WIDTH = 0.046;

/** How much white the sheen takes over the steel. */
const SHEEN_LIGHT = 0.5;

/** The two strokes of sheen, each from one end to the other, as shares of its square. */
const SHEEN = [
  [
    [0.38, 0.57],
    [0.56, 0.39],
  ],
  [
    [0.5, 0.61],
    [0.63, 0.48],
  ],
] as const;

/**
 * Returns the sheen on steel of an ink drawn in a square: two strokes
 * rising to the right, half white over the steel, round at their ends.
 *
 * @throws {RangeError} for an area that isn't square.
 */
export function sheen(
  square: Area,
  steel: number,
  pixelRatio: number,
): readonly DrawCommand[] {
  requireSquare(square);
  const style = {
    color: mixColors(WHITE, steel, SHEEN_LIGHT),
    width: widthIn(square, SHEEN_WIDTH, pixelRatio),
  };
  return SHEEN.flatMap((points) => stroke(within(square, points), style));
}

/**
 * Returns rivets in an area, a rivet at each share across it on each share
 * down it, row by row from the top: four in the corners of a steel brick's
 * frame, or two along a plate.
 */
export function rivets(
  area: Area,
  across: readonly number[],
  down: readonly number[],
  radius: number,
  style: FillStyle,
): readonly CircleCommand[] {
  return down.flatMap((y) =>
    across.map((x) => circle(pointAt(area, x, y), radius, style)),
  );
}
