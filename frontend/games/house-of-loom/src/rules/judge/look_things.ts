// What a look's wishes count: the different things it wears, each with the
// dye it shows and its styles, and every dye the look shows.

import { dyeOf } from "@fz/dress-up/rules/slots";
import type { DyeId } from "../catalog/dyes";
import { WORN_SLOTS } from "../catalog/slots";
import type { StyleId } from "../catalog/styles";
import { type ThingId, WARDROBE } from "../catalog/wardrobe";
import { secondOf } from "../look/fur";
import type { Look, Worn } from "../look/look";

/** Describes one different thing a look wears: its id, the dye it shows and its styles. */
export interface ThingShown {
  readonly id: ThingId;
  readonly dye: DyeId;
  readonly styles: readonly StyleId[];
}

/** Returns what a look wears in its slots, in their order, then its clingers, in the order they stuck. */
function wornIn(look: Look): readonly Worn[] {
  return [...WORN_SLOTS.flatMap((slot) => look[slot] ?? []), ...look.clingers];
}

/**
 * Returns the different things a look wears, those in its slots in their
 * order, then its clingers: each kind of clinger once, in the dye the first
 * of its kind shows.
 */
export function thingsWorn(look: Look): readonly ThingShown[] {
  const things: ThingShown[] = [];
  for (const worn of wornIn(look)) {
    if (things.some(({ id }) => id === worn.id)) continue;
    const { styles } = WARDROBE[worn.id];
    things.push({ id: worn.id, dye: dyeOf(worn, WARDROBE), styles });
  }
  return things;
}

/** Returns every dye a look shows: its fur's, its pattern's second where it has a pattern, and each thing's it wears, every clinger's too. */
export function dyesShown(look: Look): readonly DyeId[] {
  return [
    look.dye,
    ...(look.pattern === "plain" ? [] : [secondOf(look)]),
    ...wornIn(look).map((worn) => dyeOf(worn, WARDROBE)),
  ];
}
