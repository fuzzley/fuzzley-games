// The stage's colors from the palette's roles, as the numbers Phaser takes,
// under the names the design's palette gives them, so each drawing ports
// beside the design's. The stage is the panel, a well on the page as the
// house's light palettes cut one, since pale fur on a stage as white as the
// page could not be deepened into view. The dyes, the felts, the eyes and
// the sparks, the same in every palette of a mode, are dyes.ts's and
// inks.ts's; which dyes wear a rim is the palette's, as rim.ts works it out.

import { colorNumber, mixColors } from "@fz/phaser/color";
import type { ColorMode, PaletteRole } from "@fz/style/themes";
import type { ArtPalette } from "../art/art_palette";
import { dyeInks } from "./dyes";
import { STAGE_INKS } from "./inks";
import { rimmed } from "./rim";

/** Describes the palette roles the stage is drawn in, as the page sets them, in hex. */
export interface StageRoles {
  readonly page: string;
  readonly panel: string;
  readonly panelRaised: string;
  readonly line: string;
  readonly text: string;
  readonly muted: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly warning: string;
}

/** The page's role for each of the colors the stage is drawn in, which the shell reads the roles by. */
export const STAGE_ROLES = {
  page: "page",
  panel: "panel",
  panelRaised: "panel-raised",
  line: "line",
  text: "text",
  muted: "muted",
  accent: "accent",
  onAccent: "on-accent",
  warning: "warning",
} as const satisfies Readonly<Record<keyof StageRoles, PaletteRole>>;

/**
 * How much of the text a tile or a button on a card takes over the card,
 * as the house's `--fz-wash-2` lays it over a surface: a step off the card,
 * darker in a light palette and lighter in a dark one, as the design draws
 * its raised a step off its panel.
 */
const RAISED_WASH = 0.05;

/**
 * Returns the stage's colors in a palette's roles, with the dyes, the felts
 * and the eyes of its mode, each dye rimmed where its fur would not stand
 * out from the Plain backdrop.
 *
 * The design's good, the ring a granted wish widens in, is its Green dye in
 * both its palettes, and no role of the house's is one, so it is the Green
 * dye's main color here too.
 */
export function stagePalette(roles: StageRoles, mode: ColorMode): ArtPalette {
  const dyes = dyeInks(mode);
  const { eye, glint, spark, felt } = STAGE_INKS[mode];
  const panel = colorNumber(roles.panelRaised);
  const text = colorNumber(roles.text);
  const well = colorNumber(roles.panel);
  return {
    mode,
    page: colorNumber(roles.page),
    panel,
    well,
    raised: mixColors(text, panel, RAISED_WASH),
    edge: colorNumber(roles.line),
    text,
    dim: colorNumber(roles.muted),
    accent: colorNumber(roles.accent),
    onAccent: colorNumber(roles.onAccent),
    good: dyes.green.main,
    warning: colorNumber(roles.warning),
    eye,
    glint,
    spark,
    felt,
    dyes: rimmed(dyes, well),
  };
}
