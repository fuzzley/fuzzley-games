// What is behind a pale thing deepens, in a light palette, by the owner's
// decision: the Plain backdrop behind pale fur, a wall or a floor behind a
// pale thing or pale fur, and a tile's plate behind a pale thing shown
// alone, each taken toward the text in steps of 5% until the pale thing
// stands out. Each is worked out from the palette in use, as the design's
// art/kit.mjs works it out from its own two, so it holds in every palette
// of the house. A dark palette's text is lighter than what it lies on, so
// there nothing deepens.

import type { ColorMode } from "@fz/style/themes";
import type { SpotId } from "../../rules/catalog/spots";
import type { ArtPalette, DyeInks } from "../art/art_palette";
import { mix } from "../art/kit";

/** How light a color must be, as WCAG reckons it, to count as pale. */
export const PALE = 0.5;

/** The contrast a fuzzball's fur must reach against the Plain backdrop behind it. */
export const FUR_STANDS_OUT = 3;

/**
 * The contrast a pale thing, or a fuzzball's pale fur, must reach against
 * the wall or the floor behind it, and a pale thing shown alone against its
 * tile's plate: 2:1 and not 3:1, which would turn every wall near-black
 * behind a white fuzzball.
 */
export const THING_STANDS_OUT = 2;

/** How much of the way toward the text a surface goes at each step deeper. */
const STEP = 0.05;

/** How far toward the text a surface goes at most, however faint a pale thing stays on it. */
const DEEPEST = 0.9;

/** How much of the palette's background a wall's dye is mixed into. */
export const WALL = 0.62;

/** How much of the palette's background a floor's dye is mixed into. */
export const GROUND = 0.46;

/** A part of a room that things stand before: its walls or its floor. */
export type Surface = Extract<SpotId, "walls" | "floor">;

/** How much of the palette's background each surface's dye is mixed into: {@link WALL} for the walls and {@link GROUND} for the floor. */
export const QUIET = {
  walls: WALL,
  floor: GROUND,
} as const satisfies Readonly<Record<Surface, number>>;

/** How far a wall's or a floor's seams are taken from its base toward the page in a dark palette, and toward its dye's dark shade in a light one. */
const SEAM = {
  dark: 0.3,
  light: 0.2,
} as const satisfies Readonly<Record<ColorMode, number>>;

/** How far a wall's or a floor's pattern is taken from its base toward its dye's tint in a dark palette, and toward the panel in a light one. */
const PATTERN = {
  dark: 0.16,
  light: 0.36,
} as const satisfies Readonly<Record<ColorMode, number>>;

/** Describes the quiet colors a wall or a floor is drawn in. */
export interface Shades {
  readonly base: number;
  /** A shade darker, for seams. */
  readonly low: number;
  /** A shade lighter, for a pattern. */
  readonly high: number;
}

/** Returns a channel of sRGB, from 0 to 255, as light, from 0 to 1. */
function linear(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/** Returns how light a color, as the number Phaser takes, is from 0 to 1, as WCAG reckons it. */
export function luminance(color: number): number {
  return (
    0.2126 * linear((color >> 16) & 0xff) +
    0.7152 * linear((color >> 8) & 0xff) +
    0.0722 * linear(color & 0xff)
  );
}

/** Returns the contrast of two colors, from 1 to 21, as WCAG reckons it. */
export function contrast(one: number, other: number): number {
  const [first, second] = [luminance(one), luminance(other)];
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

/**
 * Returns how far a surface must be taken toward a deeper color for the
 * pale things standing on it to show: none where they already do, or where
 * none of them is pale.
 *
 * A mid-tone is left alone however faint it is on the surface: it is no
 * paler than the surface by enough for a deeper tone to help.
 *
 * @param surface The surface's color, a share of the way deeper.
 * @param fronts The colors standing on it.
 * @param ratio The contrast each pale one must reach.
 */
export function deeperFor(
  surface: (share: number) => number,
  fronts: readonly number[],
  ratio: number,
): number {
  const paleOver = Math.max(PALE, luminance(surface(0)));
  const pale = fronts.filter((front) => luminance(front) > paleOver);
  let steps = 0;
  while (
    steps * STEP < DEEPEST &&
    pale.some((front) => contrast(front, surface(steps * STEP)) < ratio)
  ) {
    steps += 1;
  }
  return steps * STEP;
}

/** Returns a color taken a share of the way toward a palette's text. */
function deepened(color: number, palette: ArtPalette, share: number): number {
  return mix(color, palette.text, share);
}

/** Returns how far a surface deepens in a palette behind things of some colors: as {@link deeperFor} finds in a light palette, and not at all in a dark one. */
function deepIn(
  palette: ArtPalette,
  surface: (share: number) => number,
  fronts: readonly number[],
  ratio: number,
): number {
  return palette.mode === "light" ? deeperFor(surface, fronts, ratio) : 0;
}

/** Returns the color of the Plain backdrop behind fur of a color: the palette's well, or a tone deeper where pale fur would not stand out from it. */
export function plainBehind(palette: ArtPalette, fur: number): number {
  return wellBehind(palette, fur, FUR_STANDS_OUT);
}

/** Returns the color of the plate a thing of a color is shown on alone, in a tile: the palette's well, or a tone deeper where a pale thing would not show on it. */
export function plateBehind(palette: ArtPalette, thing: number): number {
  return wellBehind(palette, thing, THING_STANDS_OUT);
}

/** Returns the palette's well behind a color, or a tone deeper where the color would not stand out from it by a contrast ratio. */
function wellBehind(palette: ArtPalette, front: number, ratio: number): number {
  const well = (share: number): number =>
    deepened(palette.well, palette, share);
  return well(deepIn(palette, well, [front], ratio));
}

/** Returns a color mixed a share of the way into a palette's background, as a wall's or a floor's dye is: its well in a dark palette and its edge in a light one. */
function quietBase(color: number, palette: ArtPalette, share: number): number {
  const background = palette.mode === "dark" ? palette.well : palette.edge;
  return mix(color, background, share);
}

/**
 * Returns the shades a wall or a floor is drawn in, its dye mixed a share
 * of the way into the palette's background, {@link QUIET}'s for its
 * surface, so a fuzzball of any color reads before it.
 */
export function quiet(
  dye: DyeInks,
  palette: ArtPalette,
  share: number,
): Shades {
  const base = quietBase(dye.main, palette, share);
  const dark = palette.mode === "dark";
  return {
    base,
    low: mix(base, dark ? palette.page : dye.dark, SEAM[palette.mode]),
    high: mix(base, dark ? dye.light : palette.panel, PATTERN[palette.mode]),
  };
}

/**
 * Returns the dye a wall or a floor is drawn in behind things and fur of
 * some colors: its own, or a tone deeper, its shade and its tint with it,
 * where a pale one would not stand out from its base as {@link quiet} mixes it.
 */
export function surfaceBehind(
  dye: DyeInks,
  surface: Surface,
  palette: ArtPalette,
  fronts: readonly number[],
): DyeInks {
  const tone = (share: number): number =>
    quietBase(deepened(dye.main, palette, share), palette, QUIET[surface]);
  const share = deepIn(palette, tone, fronts, THING_STANDS_OUT);
  return share === 0
    ? dye
    : {
        ...dye,
        main: deepened(dye.main, palette, share),
        dark: deepened(dye.dark, palette, share),
        light: deepened(dye.light, palette, share),
      };
}
