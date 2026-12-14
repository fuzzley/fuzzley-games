import {
  type CssRect,
  type PixelRect,
  type Viewport,
  fitCells,
} from "@fz/phaser/layout";
import { COLUMNS, ROWS, SKY_ROWS } from "../../rules/tray/tray";

/** How thick the wall around the board is, in CSS pixels. */
export const WALL_CSS_PX = 2;

/** Describes the rails either side of the tray, which fill with static. */
export interface Rails {
  readonly left: PixelRect;
  readonly right: PixelRect;
}

/**
 * Describes where the board lies on a canvas, each part in whole device
 * pixels, rounded as every board is, by `@fz/phaser/layout`.
 */
export interface BoardLayout {
  /** Device pixels to a CSS pixel, as the canvas renders. */
  readonly pixelRatio: number;
  /** A square's side. */
  readonly square: number;
  /** The whole board, sky, tray, rails and floor, inside its wall. */
  readonly board: PixelRect;
  /** How thick the wall around the board is. */
  readonly wall: number;
  /** The sky, its rows over the rim, where a clump comes in. */
  readonly sky: PixelRect;
  /** The tray, its rows under the rim. */
  readonly tray: PixelRect;
  /** The rails either side of the tray. */
  readonly rails: Rails;
  /** The floor under the tray. */
  readonly floor: PixelRect;
  /** Each column's lane, from the left wall, from the rim to the floor. */
  readonly lanes: readonly PixelRect[];
  /** The whole board in CSS pixels, which the shell is told. */
  readonly css: CssRect;
}

/**
 * Returns where the board lies on a canvas, inside the chrome the viewport
 * names.
 *
 * Stand-in (V1): the sky and the tray, the largest that fits with room for
 * the wall, each square a whole number of device pixels, centered; the
 * rails and the floor take no room.
 */
export function layoutOf(viewport: Viewport): BoardLayout {
  const fit = fitCells(viewport, {
    across: COLUMNS,
    down: ROWS,
    frameCss: WALL_CSS_PX,
  });
  const { cell: square, x, y, width, height } = fit;
  const rows = (from: number, count: number): PixelRect => ({
    x,
    y: y + from * square,
    width,
    height: count * square,
  });
  return {
    pixelRatio: viewport.pixelRatio,
    square,
    board: { x, y, width, height },
    wall: fit.frame,
    sky: rows(0, SKY_ROWS),
    tray: rows(SKY_ROWS, ROWS - SKY_ROWS),
    rails: {
      left: { x, y, width: 0, height },
      right: { x: x + width, y, width: 0, height },
    },
    floor: { x, y: y + height, width, height: 0 },
    lanes: Array.from({ length: COLUMNS }, (_, column) => ({
      ...rows(SKY_ROWS, ROWS - SKY_ROWS),
      x: x + column * square,
      width: square,
    })),
    css: fit.css,
  };
}
