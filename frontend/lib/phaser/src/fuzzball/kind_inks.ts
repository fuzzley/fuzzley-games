// Each kind's ink among the house's fuzzball inks, which `@fz/phaser/color`
// holds for light palettes and for dark, the same in every palette of a
// mode: blue, coral for the red kind, gold for amber, green, violet and
// pink.

import type { FuzzballKind } from "./kinds";

/** Each kind's place among a mode's `FUZZBALL_INKS`. */
const KIND_INK_PLACES = {
  blue: 5,
  red: 0,
  amber: 2,
  green: 3,
  violet: 6,
  pink: 7,
} as const satisfies Readonly<Record<FuzzballKind, number>>;

/**
 * Returns each kind's ink from a mode's `FUZZBALL_INKS`, which a game hands
 * in, by the kind's place among them, or throws where they are too few to
 * hold one.
 */
export function kindInks(
  inks: readonly number[],
): Readonly<Record<FuzzballKind, number>> {
  const inkOf = (kind: FuzzballKind): number => {
    const ink = inks[KIND_INK_PLACES[kind]];
    if (ink === undefined) {
      throw new RangeError(`No ink lies at the ${kind} kind's place.`);
    }
    return ink;
  };
  return {
    blue: inkOf("blue"),
    red: inkOf("red"),
    amber: inkOf("amber"),
    green: inkOf("green"),
    violet: inkOf("violet"),
    pink: inkOf("pink"),
  };
}
