// The helpers docs/fuzz-dress-up/art/decor-floor.mjs's drawings of the
// things on a room's floor share beyond the kit, ported line for line on
// it, kept apart from the kit so they load with the room rather than with
// the dressing room's chunk.

import { type Art, shape } from "../kit";

/** Returns a filled shape with its corners rounded off, the rounding some units wide. */
export function soft(d: string, fill: number, round = 5): Art {
  return shape(d, fill, { stroke: { color: fill, width: round } });
}
