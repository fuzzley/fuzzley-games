// The 8 spots of a room, each a box its things are drawn in, back to front.

import { isOneOf } from "@fz/core/records";
import type { SlotRules } from "@fz/dress-up/rules/slots";

/** Every spot of a room, in the order a room is drawn, back to front. */
export const SPOT_IDS = [
  "walls",
  "floor",
  "window",
  "hanging",
  "above",
  "rug",
  "big",
  "corner",
] as const satisfies readonly string[];

/** A spot of a room, such as "rug". */
export type SpotId = (typeof SPOT_IDS)[number];

/** Which spots must always hold something: a room's walls and its floor. */
export const SPOT_RULES = {
  walls: { must: true },
  floor: { must: true },
  window: { must: false },
  hanging: { must: false },
  above: { must: false },
  rug: { must: false },
  big: { must: false },
  corner: { must: false },
} as const satisfies SlotRules<SpotId>;

/** The spots that may be left bare: all but the walls and the floor, back to front. */
export const LOOSE_SPOTS: readonly SpotId[] = SPOT_IDS.filter(
  (spot) => !SPOT_RULES[spot].must,
);

/** The word a player reads for each spot, as its shelf names it. */
export const SPOT_NAMES = {
  walls: "Walls",
  floor: "Floor",
  window: "Window",
  hanging: "Wall",
  above: "Above",
  rug: "Rug",
  big: "Furniture",
  corner: "Corner",
} as const satisfies Readonly<Record<SpotId, string>>;

/** Returns whether a value names one of the 8 spots. */
export function isSpotId(value: unknown): value is SpotId {
  return isOneOf(value, SPOT_IDS);
}
