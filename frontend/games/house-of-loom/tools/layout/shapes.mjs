// Viewport shapes and orientation turns for Liana's House of Loom's layout
// check, at twice the device pixels so canvas backing resolution is tested.

import { SHAPES, SMALLEST, TURNS, shapesAt } from "@fz/dev/layout";

/** @import { Shape, Turn } from "@fz/dev/layout" */

/** The device pixels to a CSS pixel every shape and turn is checked at, so the canvas's backing size is tested. */
const RATIO = 2;

/**
 * The shapes the dressing room is checked at, as its shelves were laid out
 * for them: every game's, the smallest phone, the phones held upright
 * between them, and a phone on its side 667 by 375, whose top panel lies
 * over the stage, as the small one's does, but wider.
 *
 * @type {readonly Shape[]}
 */
export const LAYOUT_SHAPES = shapesAt(RATIO, [
  ...SHAPES,
  SMALLEST,
  {
    name: "phone portrait, 320 by 568",
    viewport: { width: 320, height: 568, deviceScaleFactor: 1 },
  },
  {
    name: "phone portrait, 360 by 640",
    viewport: { width: 360, height: 640, deviceScaleFactor: 1 },
  },
  {
    name: "phone portrait, 375 by 667",
    viewport: { width: 375, height: 667, deviceScaleFactor: 1 },
  },
  {
    name: "large phone portrait",
    viewport: { width: 412, height: 915, deviceScaleFactor: 1 },
  },
  {
    name: "phone landscape, 667 by 375",
    viewport: { width: 667, height: 375, deviceScaleFactor: 1 },
  },
]);

/**
 * The shapes Looks and Your picture are checked at, a desk's, a phone's
 * height and the least height a phone on its side leaves, where even Your
 * picture scrolls inside itself; every check of the other passes holds
 * there too. A name `@fz/dev/layout` no longer has fails the check as it
 * loads, rather than checking at fewer shapes.
 *
 * @type {readonly Shape[]}
 */
export const CARD_SHAPES = [
  "roomy",
  "phone portrait",
  "small phone landscape",
].map((name) => {
  const shape = LAYOUT_SHAPES.find((each) => each.name === name);
  if (shape === undefined) {
    throw new Error(`The layout check has no shape named ${name}.`);
  }
  return shape;
});

/**
 * The turns the dressing room is checked through, at the shapes' pixel
 * ratio.
 *
 * @type {readonly Turn[]}
 */
export const LAYOUT_TURNS = TURNS.map((turn) => ({
  ...turn,
  from: { ...turn.from, deviceScaleFactor: RATIO },
  to: { ...turn.to, deviceScaleFactor: RATIO },
}));
