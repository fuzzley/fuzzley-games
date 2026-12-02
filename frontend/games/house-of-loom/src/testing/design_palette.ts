// The design's own palettes as the art takes one, for the specs and the
// parity tool to draw the game's art in the colors the design's files were
// drawn in.

import { isRecord } from "@fz/core/json";
import { recordOf } from "@fz/core/records";
import { colorNumber } from "@fz/phaser/color";
import type { ColorMode } from "@fz/style/themes";
import { ART_COLORS, type ArtPalette } from "../view/art/art_palette";
import { stagePalette } from "../view/colors/palette";
import type { DyeId } from "../rules/catalog/dyes";
import { designColors, designExport } from "./design_files";

/**
 * Returns the design's palette of a mode, Midnight blue's or Classic
 * felt's, as the stage's palette would be in the house's palette that had
 * its roles: each color the art takes by role the design's own, and its
 * dyes, felts and rims as the stage works them out.
 *
 * @throws {RangeError} Where the design's palette lacks a role the art
 *   takes, so a spec whose design changed fails rather than drawing black.
 */
export function designPalette(mode: ColorMode): ArtPalette {
  const listed = new Map(designColors(mode, 2));
  const role = (name: string): string => {
    const color = listed.get(name);
    if (color === undefined) {
      throw new RangeError(`The design's ${mode} palette has no ${name}.`);
    }
    return color;
  };
  const stage = stagePalette(
    {
      page: role("page"),
      panel: role("well"),
      panelRaised: role("panel"),
      line: role("edge"),
      text: role("text"),
      muted: role("dim"),
      accent: role("accent"),
      onAccent: role("onAccent"),
      warning: role("warning"),
    },
    mode,
  );
  return {
    ...stage,
    ...recordOf(ART_COLORS, (name) => colorNumber(role(name))),
  };
}

/** The design's name for its palette of each mode, as art/palette.mjs's `PALETTES` keeps them. */
const DESIGN_PALETTE_IDS = {
  dark: "midnight",
  light: "felt",
} as const satisfies Readonly<Record<ColorMode, string>>;

/**
 * Returns the design's own palette of a mode, as its drawings take one,
 * for a spec to hand them beside the port's.
 *
 * @throws {RangeError} Where art/palette.mjs has no such palette.
 */
export async function paletteForDesign(mode: ColorMode): Promise<unknown> {
  const palettes = await designExport("art/palette.mjs", "PALETTES");
  const palette = isRecord(palettes)
    ? palettes[DESIGN_PALETTE_IDS[mode]]
    : undefined;
  if (palette === undefined) {
    throw new RangeError(`The design has no ${mode} palette.`);
  }
  return palette;
}

/**
 * Returns the design's own dye of an id in its palette of a mode, as its
 * drawings take one, for a spec to hand them beside the port's.
 *
 * @throws {RangeError} Where the design's palette has no such dye.
 */
export async function dyeForDesign(
  id: DyeId,
  mode: ColorMode,
): Promise<unknown> {
  const palette = await paletteForDesign(mode);
  const dyes = isRecord(palette) ? palette["dyes"] : undefined;
  const dye = isRecord(dyes) ? dyes[id] : undefined;
  if (dye === undefined) {
    throw new RangeError(`The design's ${mode} palette has no ${id} dye.`);
  }
  return dye;
}

/**
 * Returns the fur of a dye in the design's own palette of a mode, as its
 * room takes a fuzzball's fur: the dye's main color.
 *
 * @throws {RangeError} Where the design's palette has no such dye.
 */
export async function furForDesign(
  id: DyeId,
  mode: ColorMode,
): Promise<unknown> {
  const dye = await dyeForDesign(id, mode);
  return isRecord(dye) ? dye["main"] : undefined;
}
