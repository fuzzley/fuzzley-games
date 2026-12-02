// The 12 dyes fur and felt come in, and Liana's berry, as the game's own
// inks: the design's Midnight blue values in a dark palette and its
// Classic felt values in a light one, the same in every palette of a mode.
// Each dye's dark and light shades are mixed from its main color as the
// design's art/palette.mjs mixes them. They are the game's own, not the
// house's shared inks, being a set of 12 a swatch must match across every
// thing it dyes.

import { recordOf } from "@fz/core/records";
import { mixColors } from "@fz/phaser/color";
import type { ColorMode } from "@fz/style/themes";
import { DYE_IDS, type DyeId } from "../../rules/catalog/dyes";
import type { DyeInks } from "../art/art_palette";

/** Each dye's main color, in each mode. */
export const DYE_MAINS = {
  dark: {
    blue: 0x72aeff,
    coral: 0xff7b70,
    gold: 0xf2cb44,
    green: 0x72d36b,
    violet: 0xb892ff,
    pink: 0xf47fb9,
    teal: 0x45cfc0,
    orange: 0xff9d4d,
    lime: 0xc3e45a,
    cocoa: 0xc08d68,
    lint: 0xaab6c6,
    cotton: 0xf1f5fb,
  },
  light: {
    blue: 0x266ed3,
    coral: 0xe0483f,
    gold: 0xcf9300,
    green: 0x288040,
    violet: 0x8b55d2,
    pink: 0xcc3187,
    teal: 0x0f8f86,
    orange: 0xe06a10,
    lime: 0x7a9a12,
    cocoa: 0x8a5a3c,
    lint: 0x7f8b9b,
    cotton: 0xfbfcfe,
  },
} as const satisfies Readonly<
  Record<ColorMode, Readonly<Record<DyeId, number>>>
>;

/** Liana's berry, the color of her fur and of no dye on the shelf, in each mode. */
export const BERRY = {
  dark: 0xea2066,
  light: 0xc51648,
} as const satisfies Readonly<Record<ColorMode, number>>;

/** What a dye's dark shade leans toward in each mode: the design's dark page and its light text. */
const SHADE_TOWARD = {
  dark: 0x0e1a2b,
  light: 0x17191c,
} as const satisfies Readonly<Record<ColorMode, number>>;

/** How far a dye's dark shade leans from its main color toward {@link SHADE_TOWARD}. */
const SHADE = 0.26;

/** What a dye's light tint leans toward, in every mode. */
const TINT_TOWARD = 0xffffff;

/** How far a dye's light tint leans from its main color toward {@link TINT_TOWARD}. */
const TINT = 0.42;

/** Returns a dye's colors in a mode from its main color: its shade for folds, bands and the far side, and its tint for trims and tips. */
function inksOf(main: number, mode: ColorMode): DyeInks {
  return {
    main,
    dark: mixColors(SHADE_TOWARD[mode], main, SHADE),
    light: mixColors(TINT_TOWARD, main, TINT),
  };
}

/** Returns the 12 dyes' colors in a mode, none of them rimmed: a rim is the palette's to give. */
export function dyeInks(mode: ColorMode): Readonly<Record<DyeId, DyeInks>> {
  return recordOf(DYE_IDS, (dye) => inksOf(DYE_MAINS[mode][dye], mode));
}

/** Returns Liana's berry's colors in a mode, shaded and tinted as a dye is. */
export function berryInks(mode: ColorMode): DyeInks {
  return inksOf(BERRY[mode], mode);
}
