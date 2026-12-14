import { colorNumber, mixColors } from "@fz/phaser/color";

/** The palette roles the board is drawn in, as the page sets them, in hex. */
export interface PaletteRoles {
  readonly panel: string;
  readonly text: string;
}

/** The board's colors, as the numbers Phaser takes. */
export interface TrayPalette {
  /** The empty tray: the panel. */
  readonly tray: number;
  /**
   * The wall around it: text at 20% over the panel, as `--fz-wash-4` lays
   * it. It frames a tray nothing falls in yet, so it is held to no contrast;
   * the art's tray, which the player plays against, joins the contrast spec.
   */
  readonly wall: number;
}

/** How much of the text the wall takes over the panel. */
export const WALL_WASH = 0.2;

/** Returns the board's colors in a palette's roles. */
export function trayPalette(roles: PaletteRoles): TrayPalette {
  const panel = colorNumber(roles.panel);
  return {
    tray: panel,
    wall: mixColors(colorNumber(roles.text), panel, WALL_WASH),
  };
}
