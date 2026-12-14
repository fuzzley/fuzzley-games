import { type CellFit, type Viewport, fitCells } from "@fz/phaser/layout";
import { COLUMNS, ROWS } from "../../rules/tray/tray";

/** How thick the wall around the board is, in CSS pixels. */
export const WALL_CSS_PX = 2;

/**
 * Returns where the board lies on a canvas: the largest that fits inside the
 * chrome with room for its wall, each square a whole number of device pixels
 * so its edges are sharp, centered on whole pixels.
 */
export function boardMetrics(viewport: Viewport): CellFit {
  return fitCells(viewport, {
    across: COLUMNS,
    down: ROWS,
    frameCss: WALL_CSS_PX,
  });
}
