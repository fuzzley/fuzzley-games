// The stage's line: what a look is, in words, which follows every change
// as the dressing room's subtitle, and is a picture's alt text.

import { DYE_NAMES } from "../catalog/dyes";
import { WORN_SLOTS } from "../catalog/slots";
import { WARDROBE } from "../catalog/wardrobe";
import type { Look } from "./look";

/**
 * Returns what a look is, in words: its fur's dye, then each thing it
 * wears, slot by slot, and each clinger, in the order they stuck, as "A
 * violet fuzzball, wearing: crown, round glasses, bow tie."
 */
export function lookWords(look: Look): string {
  const worn = WORN_SLOTS.flatMap((slot) => {
    const thing = look[slot];
    return thing === undefined ? [] : [thing];
  });
  const things = [...worn, ...look.clingers].map(({ id }) =>
    WARDROBE[id].name.toLowerCase(),
  );
  const dye = DYE_NAMES[look.dye].toLowerCase();
  const fuzzball = `${/^[aeiou]/.test(dye) ? "An" : "A"} ${dye} fuzzball`;
  return things.length === 0
    ? `${fuzzball}.`
    : `${fuzzball}, wearing: ${things.join(", ")}.`;
}
