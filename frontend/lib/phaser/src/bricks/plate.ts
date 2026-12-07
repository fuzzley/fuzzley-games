import type { Point } from "../shapes";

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
