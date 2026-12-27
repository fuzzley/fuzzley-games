import { type CellFit, type Viewport, fitCells } from "@fz/phaser/layout";
import { SKY_HEIGHT, SKY_WIDTH } from "../../rules/field/sky";

/** How thick the edge around the sky is, in CSS pixels. */
const EDGE_CSS_PX = 2;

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
