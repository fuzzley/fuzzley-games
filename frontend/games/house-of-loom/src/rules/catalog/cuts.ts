// The 12 cuts of fur, each its own outline.

import { isOneOf } from "@fz/core/records";

/** Every cut, in the order a shelf shows them. */
export const CUT_IDS = [
  "round",
  "spiky",
  "topknot",
  "curly",
  "fringe",
  "tufts",
  "mohawk",
  "shaggy",
  "bunches",
  "smooth",
  "star",
  "swirl",
] as const satisfies readonly string[];

/** A cut of fur, such as "mohawk". */
export type CutId = (typeof CUT_IDS)[number];

/** Returns whether a value names one of the 12 cuts. */
export function isCutId(value: unknown): value is CutId {
  return isOneOf(value, CUT_IDS);
}
