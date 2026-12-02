// The 8 styles a thing can have, which a wish asks for by name.

import { isOneOf } from "@fz/core/records";

/** Every style, in the order the design lists them. */
export const STYLE_IDS = [
  "sunny",
  "cozy",
  "fancy",
  "spooky",
  "sporty",
  "silly",
  "starry",
  "garden",
] as const satisfies readonly string[];

/** A style, such as "starry". */
export type StyleId = (typeof STYLE_IDS)[number];

/** The word a player reads for each style. */
export const STYLE_NAMES = {
  sunny: "Sunny",
  cozy: "Cozy",
  fancy: "Fancy",
  spooky: "Spooky",
  sporty: "Sporty",
  silly: "Silly",
  starry: "Starry",
  garden: "Garden",
} as const satisfies Readonly<Record<StyleId, string>>;

/** Returns whether a value names one of the 8 styles. */
export function isStyleId(value: unknown): value is StyleId {
  return isOneOf(value, STYLE_IDS);
}

/** Returns a thing's styles as a player reads them beside its name, such as "Sunny, Garden". */
export function styleWords(styles: readonly StyleId[]): string {
  return styles.map((style) => STYLE_NAMES[style]).join(", ");
}
