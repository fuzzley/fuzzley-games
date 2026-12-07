import {
  type Area,
  type DrawCommand,
  type Point,
  arcPoints,
  circle,
  polygon,
  star,
  stroke,
  within,
} from "../shapes";
import { pointInBillionths } from "../testing/pure";
import { bombMark } from "./bomb";

const SQUARE: Area = { x: 0, y: 0, width: 62, height: 62 };
const RATIO = 2;
const BOMB_INKS = { cut: 0x110000, shine: 0x220000, spark: 0x330000 };

/** Returns the points of a polygon, and none of any other command. */
function pointsOf(command: DrawCommand | undefined): readonly Point[] {
  return command?.kind === "polygon" ? command.points : [];
}

/** Returns the middle of points, the mean of them. */
function middleOf(points: readonly Point[]): Point {
  return {
    x: points.reduce((sum, { x }) => sum + x, 0) / points.length,
    y: points.reduce((sum, { y }) => sum + y, 0) / points.length,
  };
}

/** Returns the way and the length from one point to another. */
function stepFrom(from: Point | undefined, to: Point | undefined): Point {
  return { x: (to?.x ?? 0) - (from?.x ?? 0), y: (to?.y ?? 0) - (from?.y ?? 0) };
}

describe("bombMark", () => {
  const inks = BOMB_INKS;
  const bomb = bombMark(SQUARE, inks, RATIO);

  it("cuts its round body out first, below and left of its square's middle", () => {
    expect(bomb[0]).toEqual(
      circle({ x: 0.46 * 62, y: 0.56 * 62 }, 0.195 * 62, { color: inks.cut }),
    );
  });

  it("cuts its neck out next, a block 0.14 of its square long and 0.1 thick about its rim, its length rising to the right toward the fuse", () => {
    const [first, second, third] = pointsOf(bomb[1]);
    const side = 0.14 * 62 * Math.SQRT1_2;
    const end = 0.1 * 62 * Math.SQRT1_2;

    expect({
      color: bomb[1]?.color,
      middle: pointInBillionths(middleOf(pointsOf(bomb[1]))),
      side: pointInBillionths(stepFrom(first, second)),
      end: pointInBillionths(stepFrom(second, third)),
    }).toEqual({
      color: inks.cut,
      middle: pointInBillionths({ x: 0.612 * 62, y: 0.408 * 62 }),
      side: pointInBillionths({ x: side, y: -side }),
      end: pointInBillionths({ x: end, y: end }),
    });
  });

  it("cuts its fuse out from its neck to its spark, then shines an arc on its body, up and left of its middle, each round at its ends", () => {
    const middle = { x: 0.46 * 62, y: 0.56 * 62 };

    expect(bomb.slice(2, -2)).toEqual([
      ...stroke(
        within(SQUARE, [
          [0.63, 0.39],
          [0.675, 0.32],
          [0.72, 0.275],
        ]),
        { color: inks.cut, width: 2 },
      ),
      ...stroke(
        arcPoints(
          middle,
          0.125 * 62,
          (196 * Math.PI) / 180,
          (248 * Math.PI) / 180,
        ),
        { color: inks.shine, width: 2 },
      ),
    ]);
  });

  it("lights its spark last, at its fuse's end, on a larger star cut out round it", () => {
    const middle = { x: 0.765 * 62, y: 0.235 * 62 };

    expect(bomb.slice(-2)).toEqual([
      polygon(star(middle, 0.15 * 62, 0.064 * 62, 4), { color: inks.cut }),
      polygon(star(middle, 0.105 * 62, 0.036 * 62, 4), { color: inks.spark }),
    ]);
  });

  it("draws in its own three inks", () => {
    expect(new Set(bomb.map(({ color }) => color))).toEqual(
      new Set([inks.cut, inks.shine, inks.spark]),
    );
  });
});
