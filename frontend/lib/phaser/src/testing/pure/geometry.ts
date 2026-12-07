import type { DrawCommand, Point } from "../../shapes";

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

/**
 * Returns a draw command with every geometric coordinate, dimension, radius
 * and line width rounded to a billionth via {@link billionths}, preserving
 * colors, optional alpha and non-finite values.
 */
export function commandInBillionths(command: DrawCommand): DrawCommand {
  switch (command.kind) {
    case "rect":
      return {
        ...command,
        x: billionths(command.x),
        y: billionths(command.y),
        width: billionths(command.width),
        height: billionths(command.height),
      };
    case "roundRect":
      return {
        ...command,
        x: billionths(command.x),
        y: billionths(command.y),
        width: billionths(command.width),
        height: billionths(command.height),
        radius: billionths(command.radius),
      };
    case "circle":
      return {
        ...command,
        x: billionths(command.x),
        y: billionths(command.y),
        radius: billionths(command.radius),
      };
    case "ring":
      return {
        ...command,
        x: billionths(command.x),
        y: billionths(command.y),
        radius: billionths(command.radius),
        width: billionths(command.width),
      };
    case "line":
      return {
        ...command,
        from: pointInBillionths(command.from),
        to: pointInBillionths(command.to),
        width: billionths(command.width),
      };
    case "polyline":
      return {
        ...command,
        points: command.points.map(pointInBillionths),
        width: billionths(command.width),
      };
    case "polygon":
      return {
        ...command,
        points: command.points.map(pointInBillionths),
      };
  }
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
