// The design's own palettes as the art takes one, for the specs and the
// parity tool to draw the game's art in the colors the design's files were
// drawn in.

import { recordOf } from "@fz/core/records";
import { colorNumber } from "@fz/phaser/color";
import type { ColorMode } from "@fz/style/themes";
import { ART_COLORS, type ArtPalette } from "../view/art/art_palette";
import { stagePalette } from "../view/colors/palette";
import { designColors } from "./design_files";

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
