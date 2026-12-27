/** Describes a place on the sky, in widths. */
export interface Place {
  /** How far right of the sky's left edge it is. */
  x: number;
  /** How far up from the sky's foot it is. */
  y: number;
}

/**
 * Describes a thing that moves over the sky, by its middle's place as of the
 * last step and as of the step before, which a frame draws it between.
 */
export interface Moving extends Place {
  /** Its `x` before the last step, or the same as it where nothing lies between the two. */
  lastX: number;
  /** Its `y` before the last step. */
  lastY: number;
}

/** Returns a thing at a place, with no way behind it. */
export function standingAt({ x, y }: Readonly<Place>): Moving {
  return { x, y, lastX: x, lastY: y };
}

/**
 * Has a thing's last place be its place now, so nothing is drawn between the
 * two: as a step begins, before it moves the thing, and as the field is held
 * still.
 */
export function settle(thing: Moving): void {
  thing.lastX = thing.x;
  thing.lastY = thing.y;
}
