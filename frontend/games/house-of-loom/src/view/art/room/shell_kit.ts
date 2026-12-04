// The helpers docs/archive/fuzz-dress-up/art/decor-shell.mjs's drawings of a
// room's shell share beyond the kit, ported line for line on it, kept apart
// from the kit so they load with the room rather than with the dressing
// room's chunk.

import { type Art, polar, pts, shape } from "../kit";

/** Returns a crescent moon, its horns to the upper right. */
export function crescent(
  cx: number,
  cy: number,
  radius: number,
  fill: number,
): Art {
  const [ax, ay] = polar(radius, 10);
  const [bx, by] = polar(radius, 110);
  const inner = radius * 0.81;
  return shape(
    `M${pts(cx + ax, cy + ay)} A${pts(radius, radius)} 0 1 0 ${pts(cx + bx, cy + by)} A${pts(inner, inner)} 0 1 1 ${pts(cx + ax, cy + ay)} Z`,
    fill,
  );
}

/** Describes a place along a hanging string: where it lies, and how steeply the string runs there. */
export interface Along {
  readonly x: number;
  readonly y: number;
  readonly slope: number;
}

/**
 * Returns a place along a string that hangs from two ends at one height,
 * and how steeply the string runs there.
 *
 * @param t How far along it, from 0 to 1.
 * @param from Its left end.
 * @param to Its right end.
 * @param top The height of its ends.
 * @param sag How far its middle hangs below its ends.
 */
export function along(
  t: number,
  from: number,
  to: number,
  top: number,
  sag: number,
): Along {
  return {
    x: from + (to - from) * t,
    y: top + 4 * sag * t * (1 - t),
    slope: (4 * sag * (1 - 2 * t)) / (to - from),
  };
}
