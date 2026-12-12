// Pinned Midnight blue (dark) and Classic felt (light) palettes as ArtPalette
// instances, so art and scene specs render against fixed reference colors.

import { recordOf } from "@fz/core/records";
import { colorNumber } from "@fz/phaser/color";
import type { ColorMode } from "@fz/style/themes";
import {
  ART_COLORS,
  type ArtColor,
  type ArtPalette,
} from "../view/art/art_palette";
import { stagePalette } from "../view/colors/palette";

/** Pinned Midnight blue (dark) and Classic felt (light) role hex colors. */
const REFERENCE_ROLES = {
  dark: {
    page: "#0e1a2b",
    panel: "#192b47",
    well: "#16253f",
    raised: "#22375a",
    edge: "#2c426a",
    text: "#e4eef8",
    dim: "#93a6bf",
    accent: "#4ac2ff",
    onAccent: "#06202f",
    good: "#72d36b",
    warning: "#f8c127",
    eye: "#0d1524",
    glint: "#ffffff",
    spark: "#fff3a6",
  },
  light: {
    page: "#f3f5f7",
    panel: "#ffffff",
    well: "#e3e8ef",
    raised: "#eef1f6",
    edge: "#cdd5e0",
    text: "#17191c",
    dim: "#5d6878",
    accent: "#1668c7",
    onAccent: "#ffffff",
    good: "#288040",
    warning: "#b97700",
    eye: "#10151f",
    glint: "#ffffff",
    spark: "#e0a100",
  },
} as const satisfies Readonly<
  Record<ColorMode, Readonly<Record<ArtColor, string>>>
>;

/**
 * Returns the pinned reference palette of a mode (Midnight blue for dark,
 * Classic felt for light) as an ArtPalette, with its dyes, felts and rims
 * computed by the stage palette.
 */
export function referencePalette(mode: ColorMode): ArtPalette {
  const roles = REFERENCE_ROLES[mode];
  const stage = stagePalette(
    {
      page: roles.page,
      panel: roles.well,
      panelRaised: roles.panel,
      line: roles.edge,
      text: roles.text,
      muted: roles.dim,
      accent: roles.accent,
      onAccent: roles.onAccent,
      warning: roles.warning,
    },
    mode,
  );
  return {
    ...stage,
    ...recordOf(ART_COLORS, (name) => colorNumber(roles[name])),
  };
}
