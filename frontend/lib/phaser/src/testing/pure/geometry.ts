import type { Point } from "../../shapes";

/**
 * Returns a number rounded to a billionth, normalizing `-0` to `0`, so values
 * computed via floating-point arithmetic compare equal in specs.
 */
export function billionths(n: number): number {
  // Adding 0 turns -0 into 0, which deep equality distinguishes.
  return Number(n.toFixed(9)) + 0;
}

/** Returns a point with both coordinates rounded to a billionth via {@link billionths}. */
export function pointInBillionths(point: Point): Point {
  return { x: billionths(point.x), y: billionths(point.y) };
}

/** Returns how far a point lies from the nearest point on the line segment between `from` and `to`. */
export function distanceToSegment(
  point: Point,
  from: Point,
  to: Point,
): number {
  const across = to.x - from.x;
  const down = to.y - from.y;
  const squared = across * across + down * down;
  if (squared === 0) {
    return Math.hypot(point.x - from.x, point.y - from.y);
  }
  const along = Math.max(
    0,
    Math.min(
      1,
      ((point.x - from.x) * across + (point.y - from.y) * down) / squared,
    ),
  );
  return Math.hypot(
    point.x - (from.x + along * across),
    point.y - (from.y + along * down),
  );
}
