import { mixColors } from "../color";
import {
  type Area,
  type DrawCommand,
  ORIGIN,
  circle,
  ellipsePoints,
  placed,
  pointAt,
  polygon,
  stroke,
  turned,
  within,
} from "../shapes";
import { type SlabShares, slabBody, topCap } from "./slab";
import { BLACK, requireSquare, widthIn } from "./square_mark";

/** Says how a cap's foot is scalloped, in device pixels: how many scallops, each how round, and how far under each its shadow lies. */
export interface Scallops {
  readonly count: number;
  readonly radius: number;
  readonly drop: number;
}

/** Says what a cap is drawn in: the cap and its scallops, and the shadow under each scallop. */
export interface CapInks {
  readonly cap: number;
  readonly shadow: number;
}

/**
 * Returns a cap over a slab's body in its cell, as moss grows on a brick:
 * over its top, round and cut across its corners as the slab's shares say,
 * to a foot of scallops, the first and last flush with the body's sides,
 * each over a shadow.
 *
 * @throws {RangeError} for a count of scallops that isn't a whole number,
 *   or is under two, which can't reach from one side to the other.
 */
export function scallopedCap(
  cell: Area,
  shares: SlabShares,
  foot: number,
  scallops: Scallops,
  inks: CapInks,
): readonly DrawCommand[] {
  if (!Number.isInteger(scallops.count) || scallops.count < 2) {
    throw new RangeError(
      `A cap's foot takes two scallops or more, not ${String(scallops.count)}`,
    );
  }
  const body = slabBody(cell, shares);
  const middles = Array.from({ length: scallops.count }, (_, at) => ({
    x:
      body.x +
      scallops.radius +
      ((body.width - 2 * scallops.radius) * at) / (scallops.count - 1),
    y: foot,
  }));
  return [
    ...middles.map((middle) =>
      circle({ x: middle.x, y: middle.y + scallops.drop }, scallops.radius, {
        color: inks.shadow,
      }),
    ),
    polygon(topCap(cell, shares, foot), { color: inks.cap }),
    ...middles.map((middle) =>
      circle(middle, scallops.radius, { color: inks.cap }),
    ),
  ];
}

/** A sprout's stem, from its foot up to its leaves, as shares of its square, its top as much lower than the design's as its leaves. */
const STEM = [
  [0.5, 0.3],
  [0.5, 0.179],
] as const;

/** How wide a sprout's stem is, as a share of its square. */
const STEM_WIDTH = 0.034;

/**
 * A sprout's two leaves, each an ellipse about its middle, as shares of its
 * square, turned from lying flat: a little lower than the design's, so each
 * keeps a device pixel under Brick Fuzz Pop's tile's top at every scale.
 */
const LEAVES = [
  { middle: [0.405, 0.141], degrees: 32 },
  { middle: [0.595, 0.141], degrees: -32 },
] as const;

/** How far a leaf reaches along itself and across, either side of its middle, as shares of its square. */
const LEAF = { along: 0.082, across: 0.044 } as const;

/**
 * Returns a sprout drawn in a square, as a cap of moss carries it: a stem
 * standing at 0.3 of the square down its middle, and two leaves rising away
 * from its top.
 *
 * @throws {RangeError} for an area that isn't square.
 */
export function sproutMark(
  square: Area,
  color: number,
  pixelRatio: number,
): readonly DrawCommand[] {
  requireSquare(square);
  return [
    ...stroke(within(square, STEM), {
      color,
      width: widthIn(square, STEM_WIDTH, pixelRatio),
    }),
    ...LEAVES.map(({ middle: [across, down], degrees }) =>
      polygon(
        placed(
          ellipsePoints(
            ORIGIN,
            LEAF.along * square.width,
            LEAF.across * square.width,
          ).map((point) => turned(point, degrees)),
          1,
          pointAt(square, across, down),
        ),
        { color },
      ),
    ),
  ];
}

/** Says what a moss cap is drawn in: the cap, the green ink darkened for its scallop shadows, and the sprout cut out of it. */
export interface MossCapInks {
  readonly cap: number;
  readonly green: number;
  readonly sprout: number;
}

/**
 * A square brick's moss cap proportions, as shares of its cell: how far down
 * its scallops' middles lie, how many scallops span the body, each scallop's
 * radius, how far under each its shadow drops, and how much black the shadow
 * mixes over the green ink.
 */
const MOSS_CAP = {
  foot: 0.27,
  scallops: 6,
  radius: 0.092,
  drop: 0.034,
  shadowDark: 0.38,
} as const;

/**
 * Returns a brick's moss cap drawn in a square cell: a {@link scallopedCap}
 * over the slab's top with six scallops and darkened-green shadows, followed
 * by a {@link sproutMark} cut out in its sprout ink.
 *
 * @throws {RangeError} for an area that isn't square.
 */
export function mossCap(
  cell: Area,
  shares: SlabShares,
  inks: MossCapInks,
  pixelRatio: number,
): readonly DrawCommand[] {
  requireSquare(cell);
  const shadow = mixColors(BLACK, inks.green, MOSS_CAP.shadowDark);
  return [
    ...scallopedCap(
      cell,
      shares,
      cell.y + MOSS_CAP.foot * cell.height,
      {
        count: MOSS_CAP.scallops,
        radius: MOSS_CAP.radius * cell.width,
        drop: MOSS_CAP.drop * cell.height,
      },
      { cap: inks.cap, shadow },
    ),
    ...sproutMark(cell, inks.sprout, pixelRatio),
  ];
}
