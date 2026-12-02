// The 12 dyes fur and felt come in, and the word a player reads for each.
// Each dye's colors, by mode, are the view's.

import { isOneOf } from "@fz/core/records";

/** Every dye, in the order a shelf shows them. */
export const DYE_IDS = [
  "blue",
  "coral",
  "gold",
  "green",
  "violet",
  "pink",
  "teal",
  "orange",
  "lime",
  "cocoa",
  "lint",
  "cotton",
] as const satisfies readonly string[];

/** A dye, such as "teal". */
export type DyeId = (typeof DYE_IDS)[number];

/** The word a player reads for each dye. */
export const DYE_NAMES = {
  blue: "Blue",
  coral: "Coral",
  gold: "Gold",
  green: "Green",
  violet: "Violet",
  pink: "Pink",
  teal: "Teal",
  orange: "Orange",
  lime: "Lime",
  cocoa: "Cocoa",
  lint: "Lint gray",
  cotton: "Cotton white",
} as const satisfies Readonly<Record<DyeId, string>>;

/** Returns whether a value names one of the 12 dyes. */
export function isDyeId(value: unknown): value is DyeId {
  return isOneOf(value, DYE_IDS);
}
