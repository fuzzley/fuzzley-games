import {
  type CellFit,
  type CssRect,
  type Viewport,
  fitCells,
} from "@fz/phaser/layout";
import { SKY_HEIGHT, SKY_WIDTH } from "../../rules/field/sky";

/** How thick the edge around the sky is, in CSS pixels. */
const EDGE_CSS_PX = 2;

/** Says where the sky lies on the canvas in CSS pixels, for the shell to lay its own parts by and to read a finger by. */
export interface CssLayout {
  /** The sky, without its edge, from the canvas's top left. */
  readonly sky: CssRect;
  /** How many CSS pixels 1 width is, the sky's own measure. */
  readonly oneWidth: number;
}

/**
 * Returns where the sky lies on a canvas, a width of it as the fit's `cell`:
 * the largest that fits inside the chrome with room for its edge, each width
 * a whole number of device pixels, centered on whole pixels.
 */
export function layoutOf(viewport: Viewport): CellFit {
  return fitCells(viewport, {
    across: SKY_WIDTH,
    down: SKY_HEIGHT,
    frameCss: EDGE_CSS_PX,
  });
}

/** Returns where a layout puts the sky, in CSS pixels. */
export function cssLayoutOf({ css }: CellFit): CssLayout {
  return { sky: css, oneWidth: css.width / SKY_WIDTH };
}

/** Returns where across the canvas a layout draws a place on the sky, in device pixels, from its `x` in widths. */
export function acrossOf({ x, cell }: CellFit, skyX: number): number {
  return x + skyX * cell;
}

/** Returns how far down the canvas a layout draws a height on the sky, in device pixels, from its `y` in widths, which is measured up. */
export function downOf({ y, cell }: CellFit, skyY: number): number {
  return y + (SKY_HEIGHT - skyY) * cell;
}
