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

/** Describes a cut, as the catalog lists it, with the words a player reads of it. */
export interface Cut {
  readonly id: CutId;
  /** The word a player reads on its tile. */
  readonly name: string;
  /** The line a player reads of it on its shelf. */
  readonly line: string;
}

/** Every cut, by its id, in the order a shelf shows them. */
export const CUTS = {
  round: {
    id: "round",
    name: "Round",
    line: "Short and even all the way round.",
  },
  spiky: {
    id: "spiky",
    name: "Spiky",
    line: "11 points, long and short in turn.",
  },
  topknot: {
    id: "topknot",
    name: "Top-knot",
    line: "Round, with 3 strands tied up on one side.",
  },
  curly: { id: "curly", name: "Curly", line: "8 big curls." },
  fringe: {
    id: "fringe",
    name: "Fringe",
    line: "Round on top, with a long fringe below.",
  },
  tufts: {
    id: "tufts",
    name: "Two tufts",
    line: "Round, with a tuft standing up on each side.",
  },
  mohawk: {
    id: "mohawk",
    name: "Mohawk",
    line: "Short at the sides, with a crest over the top.",
  },
  shaggy: {
    id: "shaggy",
    name: "Shaggy",
    line: "Long, loose and parted on top.",
  },
  bunches: {
    id: "bunches",
    name: "Bunches",
    line: "Round, with a bunch tied up on each side.",
  },
  smooth: { id: "smooth", name: "Smooth", line: "Brushed almost flat." },
  star: { id: "star", name: "Star", line: "5 soft points." },
  swirl: { id: "swirl", name: "Swirl", line: "Round, with one curl on top." },
} as const satisfies Readonly<Record<CutId, Cut>>;

/** Returns whether a value names one of the 12 cuts. */
export function isCutId(value: unknown): value is CutId {
  return isOneOf(value, CUT_IDS);
}
