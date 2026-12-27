import { colorNumber, mixColors } from "@fz/phaser/color";
import type { PaletteRole } from "@fz/style/themes";

/** Describes the palette roles the sky is drawn in, as the page sets them, in hex. */
export interface SkyRoles {
  readonly panel: string;
  readonly text: string;
}

/** The page's role for each of the colors the sky is drawn in, which the shell reads the roles by. */
export const SKY_ROLES: Readonly<Record<keyof SkyRoles, PaletteRole>> = {
  panel: "panel",
  text: "text",
};

/** Describes the sky's colors, as the numbers Phaser takes. */
export interface SkyPalette {
  /** The sky, where nothing else is drawn on it: the panel, which stands a shade off the page in every palette. */
  readonly ground: number;
  /** The edge around the sky, which only frames it: the text at {@link EDGE_WASH} over the ground. */
  readonly edge: number;
}

/** How much of the text the edge takes over the ground, as `--fz-wash-4` lays it. */
const EDGE_WASH = 0.2;

/** Returns the sky's colors in a palette's roles. */
export function skyPalette(roles: SkyRoles): SkyPalette {
  const ground = colorNumber(roles.panel);
  return {
    ground,
    edge: mixColors(colorNumber(roles.text), ground, EDGE_WASH),
  };
}
