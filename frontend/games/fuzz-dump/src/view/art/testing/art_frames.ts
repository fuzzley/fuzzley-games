// The palette and the scales the art's specs draw in.

import type { ArtScale } from "@fz/phaser/shapes";
import { type ArtRoles, artPalette } from "../../colors/art_palette";

/** The roles the art's specs draw in, each a color no other role takes, so a spec sees which one the art reads. */
export const SPEC_ROLES: ArtRoles = {
  field: "#f6f6f6",
  text: "#202020",
  line: "#dddddd",
  muted: "#666666",
  accent: "#2f7d4f",
  warning: "#a84b06",
};

/** The palette the art's specs draw in, a light one. */
export const SPEC_PALETTE = artPalette(SPEC_ROLES, "light");

/** The scale the art's specs draw at: a square 100 device pixels across, at 2 device pixels to a CSS pixel. */
export const SPEC_SCALE: ArtScale = { unit: 100, pixelRatio: 2 };

/** The smallest square the board lays out, 26 device pixels, at 2 to a CSS pixel. */
export const SMALLEST_SCALE: ArtScale = { unit: 26, pixelRatio: 2 };
