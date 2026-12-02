// The 6 ways fur takes a second dye.

import { isOneOf } from "@fz/core/records";

/** Every pattern, in the order a shelf shows them. */
export const PATTERN_IDS = [
  "plain",
  "tips",
  "stripes",
  "spots",
  "patch",
  "dipped",
] as const satisfies readonly string[];

/** A pattern of fur, such as "tips". */
export type PatternId = (typeof PATTERN_IDS)[number];

/** Returns whether a value names one of the 6 patterns. */
export function isPatternId(value: unknown): value is PatternId {
  return isOneOf(value, PATTERN_IDS);
}
