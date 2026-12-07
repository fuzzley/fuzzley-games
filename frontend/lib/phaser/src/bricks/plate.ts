import {
  type Area,
  type DrawCommand,
  type Point,
  circle,
  cutAt,
  polygon,
  roundRect,
  turnedAreaIn,
  turnedIn,
} from "../shapes";
import { type SlabShares, bodyOutline } from "./slab";

/**
 * Says where a row of a plate's teeth stands, in device pixels: from how
 * far across, over how wide a span, how many, how far each is cut back from
 * its share of the span on each side, and how far down their feet and
 * their tips lie.
 */
export interface PlateTeeth {
  readonly from: number;
  readonly span: number;
  readonly count: number;
  readonly gap: number;
  readonly foot: number;
  readonly tip: number;
}

/** Says what a plate over a brick's face is drawn in: its gap, its bar and teeth, and its rivets. */
export interface PlateInks {
  readonly gap: number;
  readonly bar: number;
  readonly rivet: number;
}

/** Describes the unturned rivets on a plate's bottom face: their centers and shared radius, in device pixels. */
export interface PlateRivets {
  readonly centers: readonly Point[];
  readonly radius: number;
}

/**
 * Describes a plate's geometry in device pixels on a square cell's bottom
 * (floorward) face, before it is turned to another face and clipped to a
 * reach.
 */
export interface PlateGeometry {
  /** The slab whose body outline is cut to form the plate's gap. */
  readonly slab: SlabShares;
  /** How far down the cell the plate's gap starts (its inner edge) on the bottom face. */
  readonly inner: number;
  /** The plate's steel bar on the bottom face, before turning. */
  readonly bar: Area;
  /** The corner radius of the plate's bar, in device pixels. */
  readonly corner: number;
  /** The teeth pointing out of the bar on the bottom face, before turning. */
  readonly teeth: PlateTeeth;
  /** The rivets on the bottom face; omit at small scales where detail is hidden. */
  readonly rivets?: PlateRivets;
}

/**
 * Returns the teeth a plate points out of its edge, as a polygon's points
 * each: from its left foot, by its tip, to its right foot, each tooth a
 * like share of the span: pointing down where their tips lie below their
 * feet, as a plate along a brick's foot has them, which a plate on another
 * face turns.
 *
 * @throws {RangeError} for a count of teeth that isn't a whole number from
 *   one.
 */
export function plateTeeth(teeth: PlateTeeth): readonly (readonly Point[])[] {
  if (!Number.isInteger(teeth.count) || teeth.count < 1) {
    throw new RangeError(
      `A plate points out one tooth or more, not ${String(teeth.count)}`,
    );
  }
  const pitch = teeth.span / teeth.count;
  return Array.from({ length: teeth.count }, (_, i) => {
    const left = teeth.from + pitch * i + teeth.gap;
    const right = teeth.from + pitch * (i + 1) - teeth.gap;
    return [
      { x: left, y: teeth.foot },
      { x: (left + right) / 2, y: teeth.tip },
      { x: right, y: teeth.foot },
    ];
  });
}

/**
 * Returns a steel plate drawn over one face of a brick in a square cell:
 * its gap cut from the slab's body outline, its rounded bar extended under a
 * later plate's gap by its corner radius so that gap cuts it square, its
 * teeth clipped to `reach`, and its rivets at or above `reach` when provided.
 *
 * @param turns Whole quarter turns clockwise from the cell's bottom face.
 * @param reach Furthest y coordinate down the cell the turned plate may reach.
 * @throws {RangeError} for a non-square cell, a non-integer turn count, or an
 *   invalid tooth count.
 */
export function plateCommands(
  cell: Area,
  geometry: PlateGeometry,
  turns: number,
  reach: number,
  inks: PlateInks,
): readonly DrawCommand[] {
  const point = (shape: Point): Point => turnedIn(cell, shape, turns);
  const gapPoints = cutAt(
    bodyOutline(cell, geometry.slab),
    geometry.inner,
    "below",
  ).map(point);
  const bar = turnedAreaIn(cell, geometry.bar, turns);
  const { rivets } = geometry;
  return [
    ...(gapPoints.length >= 3 ? [polygon(gapPoints, { color: inks.gap })] : []),
    roundRect(
      {
        ...bar,
        height: Math.min(bar.y + bar.height, reach + geometry.corner) - bar.y,
      },
      geometry.corner,
      { color: inks.bar },
    ),
    ...plateTeeth(geometry.teeth)
      .map((tooth) => cutAt(tooth.map(point), reach, "above"))
      .filter((tooth) => tooth.length >= 3)
      .map((tooth) => polygon(tooth, { color: inks.bar })),
    ...(rivets
      ? rivets.centers
          .map(point)
          .filter(({ y }) => y <= reach)
          .map((middle) => circle(middle, rivets.radius, { color: inks.rivet }))
      : []),
  ];
}
