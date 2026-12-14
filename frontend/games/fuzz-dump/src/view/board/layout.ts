// Where the board lies on a canvas: the sky and the tray, 8 squares across
// and 16 down, the rails standing either side of the tray and the floor
// under it all, inside the wall, the largest that fits inside the chrome.

import {
  type CssRect,
  type PixelRect,
  type Viewport,
  cssRectOf,
  fitCells,
  framePixels,
  roomInside,
} from "@fz/phaser/layout";
import { COLUMNS, ROWS, SKY_ROWS } from "../../rules/tray/tray";
import { type TrayLook, trayLookOf } from "../art/tray";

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
  /**
   * The sky and the tray together, 8 squares across and 16 down, whose top
   * left corner a place on the board counts its squares from.
   */
  readonly squares: PixelRect;
  /** The sky, its rows over the rim, where a clump comes in. */
  readonly sky: PixelRect;
  /** The tray, its rows under the rim. */
  readonly tray: PixelRect;
  /**
   * The rails either side of the tray: each the room its static fills
   * beside the tray, from the floor to its top, which stands so far above
   * the rim.
   */
  readonly rails: Rails;
  /** The floor under the tray and both rails. */
  readonly floor: PixelRect;
  /** Each column's lane, from the left wall, from the rim to the floor. */
  readonly lanes: readonly PixelRect[];
  /** How large each part of the tray is, as the board's atlas bakes it. */
  readonly trayLook: TrayLook;
  /** The whole board in CSS pixels, which the shell is told. */
  readonly css: CssRect;
  /** The sky and the tray in CSS pixels, which the layout check measures in squares. */
  readonly squaresCss: CssRect;
}

/**
 * Returns where the board lies on a canvas, inside the chrome the viewport
 * names: the largest square that leaves room, inside the wall, for the
 * rails beside the tray and the floor under it, the whole board centered.
 */
export function layoutOf(viewport: Viewport): BoardLayout {
  const { pixelRatio } = viewport;
  const room = roomInside(viewport);
  const wall = framePixels(WALL_CSS_PX, pixelRatio);
  const square = largestSquare(viewport, room, wall);
  const look = lookAt(square, pixelRatio);
  const width = COLUMNS * square + 2 * look.fill;
  const height = ROWS * square + look.rail;
  const board = {
    x: room.x + Math.floor((room.width - width) / 2),
    y: room.y + Math.floor((room.height - height) / 2),
    width,
    height,
  };
  const squares = {
    x: board.x + look.fill,
    y: board.y,
    width: COLUMNS * square,
    height: ROWS * square,
  };
  const rows = (from: number, count: number): PixelRect => ({
    ...squares,
    y: squares.y + from * square,
    height: count * square,
  });
  const tray = rows(SKY_ROWS, ROWS - SKY_ROWS);
  const rail = (x: number): PixelRect => ({
    x,
    y: tray.y - look.rise,
    width: look.fill,
    height: tray.height + look.rise,
  });
  return {
    pixelRatio,
    square,
    board,
    wall,
    squares,
    sky: rows(0, SKY_ROWS),
    tray,
    rails: { left: rail(board.x), right: rail(squares.x + squares.width) },
    floor: { x: board.x, y: tray.y + tray.height, width, height: look.rail },
    lanes: Array.from({ length: COLUMNS }, (_, column) => ({
      ...tray,
      x: tray.x + column * square,
      width: square,
    })),
    trayLook: look,
    css: cssRectOf(board, pixelRatio),
    squaresCss: cssRectOf(squares, pixelRatio),
  };
}

/**
 * Returns the largest square whose board fits the room with its wall:
 * `fitCells()`' square for the sky and the tray alone, a device pixel less
 * at a time until the rails and the floor fit beside and under them, or a
 * device pixel on a canvas too small for any.
 */
function largestSquare(
  viewport: Viewport,
  room: PixelRect,
  wall: number,
): number {
  const fits = (square: number): boolean => {
    const look = lookAt(square, viewport.pixelRatio);
    return (
      COLUMNS * square + 2 * look.fill + 2 * wall <= room.width &&
      ROWS * square + look.rail + 2 * wall <= room.height
    );
  };
  let square = fitCells(viewport, {
    across: COLUMNS,
    down: ROWS,
    frameCss: WALL_CSS_PX,
  }).cell;
  while (square > 1 && !fits(square)) square -= 1;
  return square;
}

/** Returns how large the tray's parts are at a square, in whole device pixels at a pixel ratio. */
function lookAt(square: number, pixelRatio: number): TrayLook {
  return trayLookOf({ unit: square, pixelRatio });
}
