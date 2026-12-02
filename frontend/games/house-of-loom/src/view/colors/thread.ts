// The colors the felt is sewn and padded in, as the design's
// sketch/room/trim.mjs works them out (C17): from the fuzzball's dye, a
// patch's running stitch, the trim of felt that hangs under it and the soft
// wave along the foot of its background, and from the palette, the padded
// edge under what can be pressed and the faint weave of the page. Each thread is softened toward the panel
// or a shade deeper where the dye would not show, and the wave is never so
// strong that the panel's dimmer text is hard to read on it.

import type { ColorMode } from "@fz/style/themes";
import type { ArtPalette, DyeInks } from "../art/art_palette";
import { mix } from "../art/kit";
import { contrast } from "./deepen";

/** Describes the colors a patch is sewn in: its running stitch, the trim that hangs under it, and the wave along the foot of its background. */
export interface Thread {
  readonly stitch: number;
  readonly felt: number;
  readonly tint: number;
}

/** Describes the colors of the padded edge under what can be pressed: under a raised thing, and under a main button, which is filled with the accent. */
export interface Padding {
  readonly raised: number;
  readonly main: number;
}

/** The contrast at which a color shows on what it lies on. */
const SHOWS = 1.5;

/** The contrast the panel's dimmer text keeps on the wave along its foot. */
export const READS = 4.5;

/** How far the stitch is softened toward the panel from the dye's main color. */
const SOFT = 0.42;

/** How far the stitch is softened toward the panel from the dye's shade, where the main color would not show. */
const DEEP = 0.2;

/** How far the trim's felt is taken toward the page. */
const FELT_TO_PAGE = 0.12;

/** How much of the felt the wave takes at most, over the panel, in each mode. */
const WAVE = { dark: 0.16, light: 0.13 } as const satisfies Readonly<
  Record<ColorMode, number>
>;

/** How much less of the felt the wave takes at each step where the dimmer text would not read on it. */
const WAVE_STEP = 0.02;

/** The share of the felt below which the wave is made no fainter, however faint the text stays on it: it steps down while its share is above this, so it may end a step under it. */
const FAINTEST = 0.02;

/** How far the padded edge under a raised thing is taken from the edges' color toward the dimmer text, in a light palette. */
const PADDED_LIGHT = 0.3;

/** How far the padded edge under a main button is taken from the accent toward black. */
const PADDED_MAIN = 0.3;

/** The color a main button's padded edge is deepened toward. */
const BLACK = 0x000000;

/** How much of the text the page's weave takes over the page, in each mode. */
const WEAVE_INK = { dark: 0.04, light: 0.045 } as const satisfies Readonly<
  Record<ColorMode, number>
>;

/** Returns the colors a patch is sewn in, in a palette, from a dye. */
export function threadOf(palette: ArtPalette, dye: DyeInks): Thread {
  const { panel, page, dim } = palette;
  const shows = (color: number, on: number): boolean =>
    contrast(color, on) >= SHOWS;
  const soft = mix(dye.main, panel, SOFT);
  const deep = mix(dye.dark, panel, DEEP);
  const felt = shows(dye.main, page)
    ? dye.main
    : shows(dye.dark, page)
      ? dye.dark
      : dim;
  let share = WAVE[palette.mode];
  while (share > FAINTEST && contrast(dim, mix(panel, felt, share)) < READS) {
    share -= WAVE_STEP;
  }
  return {
    stitch: shows(soft, panel) ? soft : shows(deep, panel) ? deep : dim,
    felt: mix(felt, page, FELT_TO_PAGE),
    tint: mix(panel, felt, share),
  };
}

/**
 * Returns the colors of the padded edge in a palette: under a raised thing,
 * the edges' color in a dark palette, so it stands lighter than the page,
 * and a little toward the dimmer text in a light one, so it stands darker;
 * under a main button, a deeper shade of the accent.
 */
export function paddingOf(palette: ArtPalette): Padding {
  const { edge, dim, accent, mode } = palette;
  return {
    raised: mode === "dark" ? edge : mix(edge, dim, PADDED_LIGHT),
    main: mix(accent, BLACK, PADDED_MAIN),
  };
}

/** Returns the color the page's faint weave is printed in, a little of the text over the page. */
export function weaveInkOf(palette: ArtPalette): number {
  return mix(palette.page, palette.text, WEAVE_INK[palette.mode]);
}
