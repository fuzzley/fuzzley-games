import {
  type Area,
  type DrawCommand,
  arcPoints,
  circle,
  pointAt,
  polygon,
  star,
  stroke,
  within,
} from "../shapes";
import { EIGHTH, requireSquare, widthIn } from "./square_mark";

/** Says what a bomb is drawn in: what is cut out of its slab, the shine on its body, and its spark. */
export interface BombInks {
  readonly cut: number;
  readonly shine: number;
  readonly spark: number;
}

/** The bomb's round body, its middle and its radius, as shares of its square. */
const BOMB_BODY = { across: 0.46, down: 0.56, radius: 0.195 } as const;

/**
 * The bomb's neck, a block 0.14 of its square long and 0.1 thick turned an
 * eighth of a turn back from lying across it, toward the fuse, about a
 * middle on the bomb's rim: its corners, as shares of its square.
 */
const BOMB_NECK: readonly (readonly [number, number])[] = (
  [
    [-0.07, -0.05],
    [0.07, -0.05],
    [0.07, 0.05],
    [-0.07, 0.05],
  ] as const
).map(
  ([across, down]) =>
    [
      0.612 + (across + down) * EIGHTH,
      0.408 + (down - across) * EIGHTH,
    ] as const,
);

/** The bomb's fuse, from its neck to its spark, as shares of its square. */
const BOMB_FUSE = [
  [0.63, 0.39],
  [0.675, 0.32],
  [0.72, 0.275],
] as const;

/** How wide the bomb's fuse is, as a share of its square. */
const FUSE_WIDTH = 0.036;

/** The shine on the bomb, an arc about its middle: its radius, as a share of its square, and where it runs, in degrees clockwise from the right. */
const BOMB_SHINE = { radius: 0.125, from: 196, to: 248 } as const;

/** How wide the bomb's shine is, as a share of its square. */
const SHINE_WIDTH = 0.034;

/**
 * The spark at the fuse's end, a star of four points about a middle, as
 * shares of its square: cut out of the slab, round a spark lit in its own
 * color.
 */
const BOMB_SPARK = {
  across: 0.765,
  down: 0.235,
  cut: { outer: 0.15, inner: 0.064 },
  lit: { outer: 0.105, inner: 0.036 },
} as const;

/** Returns an angle given in degrees in radians. */
function radians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Returns a bomb drawn in a square: its round body, its neck and its fuse
 * cut out of its slab, the shine on its body, and the spark at its fuse's
 * end, lit on a larger star cut out round it. The dots toward the bricks a
 * bomb reaches are each game's, as its grid is.
 *
 * @throws {RangeError} for an area that isn't square.
 */
export function bombMark(
  square: Area,
  inks: BombInks,
  pixelRatio: number,
): readonly DrawCommand[] {
  requireSquare(square);
  const cut = { color: inks.cut };
  const middle = pointAt(square, BOMB_BODY.across, BOMB_BODY.down);
  const spark = pointAt(square, BOMB_SPARK.across, BOMB_SPARK.down);
  return [
    circle(middle, BOMB_BODY.radius * square.width, cut),
    polygon(within(square, BOMB_NECK), cut),
    ...stroke(within(square, BOMB_FUSE), {
      color: inks.cut,
      width: widthIn(square, FUSE_WIDTH, pixelRatio),
    }),
    ...stroke(
      arcPoints(
        middle,
        BOMB_SHINE.radius * square.width,
        radians(BOMB_SHINE.from),
        radians(BOMB_SHINE.to),
      ),
      { color: inks.shine, width: widthIn(square, SHINE_WIDTH, pixelRatio) },
    ),
    polygon(
      star(
        spark,
        BOMB_SPARK.cut.outer * square.width,
        BOMB_SPARK.cut.inner * square.width,
        4,
      ),
      cut,
    ),
    polygon(
      star(
        spark,
        BOMB_SPARK.lit.outer * square.width,
        BOMB_SPARK.lit.inner * square.width,
        4,
      ),
      { color: inks.spark },
    ),
  ];
}
