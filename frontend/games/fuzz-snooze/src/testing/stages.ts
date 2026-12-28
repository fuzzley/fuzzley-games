// The room each window the game is laid out for leaves the board, and how
// large the sky must be in it, which the layout's spec holds it to, and
// `check:layout` the running page.

import { keysOf } from "@fz/core/records";
import type { Viewport } from "@fz/phaser/layout";
import { viewport } from "@fz/phaser/testing/pure";

/** Describes the stage a window leaves the board. */
interface Stage {
  /** The window's size, in CSS pixels. */
  readonly window: readonly [width: number, height: number];
  /** The least a width of the sky may be there, in CSS pixels, which is never lowered. */
  readonly floor: number;
  /** Returns the board's canvas there, at a pixel ratio. */
  readonly canvasAt: (ratio: number) => Viewport;
}

/** Returns a canvas in the room a stage has, so far in from each of its edges, in CSS pixels. */
export function stage(
  width: number,
  height: number,
  margin: number,
  ratio = 1,
): Viewport {
  const insets = { top: margin, right: margin, bottom: margin, left: margin };
  return viewport(width, height, ratio, insets);
}

/**
 * The stage each window leaves the board: the window less the bar along its
 * top, 73 CSS pixels tall, or, on a phone, along its foot, 60 tall, or down
 * its end, 64 wide.
 */
export const STAGES = {
  roomy: {
    window: [1280, 800],
    floor: 48,
    canvasAt: (ratio) => stage(1280, 727, 24, ratio),
  },
  phone: {
    window: [390, 844],
    floor: 40,
    canvasAt: (ratio) => stage(390, 784, 12, ratio),
  },
  small: {
    window: [375, 553],
    floor: 25,
    canvasAt: (ratio) => stage(375, 493, 12, ratio),
  },
  smallest: {
    window: [320, 480],
    floor: 20,
    canvasAt: (ratio) => stage(320, 420, 12, ratio),
  },
  onItsSide: {
    window: [844, 390],
    floor: 25,
    canvasAt: (ratio) => stage(780, 390, 12, ratio),
  },
  smallOnItsSide: {
    window: [568, 320],
    floor: 20,
    canvasAt: (ratio) => stage(504, 320, 12, ratio),
  },
} as const satisfies Readonly<Record<string, Stage>>;

/** Every stage's name. */
export const STAGE_NAMES = keysOf(STAGES);
