import { colorNumber, mixColors } from "@fz/phaser/color";

/** The palette roles the board is drawn in, as the page sets them, in hex. */
export interface PaletteRoles {
  readonly panel: string;
  readonly text: string;
}

/** The board's colors, as the numbers Phaser takes. */
export interface TrayPalette {
  /** The board's ground, its sky and its tray alike, where nothing else is drawn on it. */
  readonly tray: number;
  /**
   * The wall around it: the text at `WALL_WASH` over the board's ground. It
   * only frames the board, so it is held to no contrast: the tray's rails,
   * floor and rim, which `contrast.spec.ts` holds, tell the player its edge.
   */
  readonly wall: number;
}

/** How much of the text the wall takes over the board's ground, as `--fz-wash-4` lays it. */
export const WALL_WASH = 0.2;

/**
 * Returns the board's colors in a palette's roles, the board in the panel,
 * as the board's placeholder draws it.
 */
export function trayPalette(roles: PaletteRoles): TrayPalette {
  const panel = colorNumber(roles.panel);
  return {
    tray: panel,
    wall: mixColors(colorNumber(roles.text), panel, WALL_WASH),
  };
}
