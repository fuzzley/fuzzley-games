// The helpers docs/fuzz-dress-up/art/decor-shell.mjs's drawings of a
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
