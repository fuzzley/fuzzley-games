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

/** Describes a pattern, as the catalog lists it, with the words a player reads of it. */
export interface Pattern {
  readonly id: PatternId;
  /** The word a player reads on its tile. */
  readonly name: string;
  /** The line a player reads of it on its shelf. */
  readonly line: string;
}

/** Every pattern, by its id, in the order a shelf shows them. */
export const PATTERNS = {
  plain: { id: "plain", name: "Plain", line: "One color all over." },
  tips: { id: "tips", name: "Tips", line: "The fur's ends in a second color." },
  stripes: { id: "stripes", name: "Stripes", line: "3 stripes across." },
  spots: { id: "spots", name: "Spots", line: "6 spots." },
  patch: { id: "patch", name: "Patch", line: "A patch on the tummy." },
  dipped: {
    id: "dipped",
    name: "Dipped",
    line: "The bottom half in a second color.",
  },
} as const satisfies Readonly<Record<PatternId, Pattern>>;

/** Returns whether a value names one of the 6 patterns. */
export function isPatternId(value: unknown): value is PatternId {
  return isOneOf(value, PATTERN_IDS);
}
