// The palette and the scales the art's specs draw in, and how far a drawing
// reaches.

import { type ArtScale, type DrawCommand, extentOf } from "@fz/phaser/shapes";
import { type ArtRoles, artPalette } from "../../colors/art_palette";

/** The roles the art's specs draw in, each a color no other role takes, so a spec sees which one a drawing reads. */
const SPEC_ROLES: ArtRoles = {
  panel: "#f6f6f6",
  text: "#202020",
  muted: "#666666",
  warning: "#a84b06",
};

/** The palette the art's specs draw in, a light one. */
export const SPEC_PALETTE = artPalette(SPEC_ROLES, "light");

/** The scale the art's specs draw at: a width 100 device pixels across, at 2 to a CSS pixel. */
export const SPEC_SCALE: ArtScale = { unit: 100, pixelRatio: 2 };

/** The smallest scale the art is held at: a width 18 device pixels across, at 1 to a CSS pixel. */
export const SMALLEST_SCALE: ArtScale = { unit: 18, pixelRatio: 1 };

/** Describes how far a drawing reaches from the point it is drawn about, each way. */
export interface Reach {
  readonly left: number;
  readonly right: number;
  readonly up: number;
  readonly down: number;
}

/** Returns how far a drawing reaches from the point it is drawn about, in its own pixels. */
export function reachOf(commands: readonly DrawCommand[]): Reach {
  const areas = commands.map(extentOf);
  return {
    left: -Math.min(...areas.map(({ x }) => x)),
    right: Math.max(...areas.map(({ x, width }) => x + width)),
    up: -Math.min(...areas.map(({ y }) => y)),
    down: Math.max(...areas.map(({ y, height }) => y + height)),
  };
}

/** Returns each color a drawing takes, once. */
export function colorsOf(
  commands: readonly DrawCommand[],
): ReadonlySet<number> {
  return new Set(commands.map(({ color }) => color));
}
