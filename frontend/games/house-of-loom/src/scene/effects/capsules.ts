// Short round-ended strokes, a tuft of fluff or one stroke of a crackle's
// spark: stamps of one white capsule, each tinted, laid along its stroke
// and stretched to its length and its thickness. A capsule stretched so
// keeps its ends round only for a stroke twice as long as it is thick: a
// short thick tuft's ends come out a little flat and a long thin spark's a
// little pointed, which the effects' few units and short lives allow, so
// that a stroke stays one image.

import { path } from "@fz/phaser/shapes";
import type { GameObjects, Scene } from "phaser";
import { type StampShape, Stamps } from "../textures/stamps";
import type { PartTextures } from "../textures/textures";

/** The capsule every stroke is an image of, in the fuzzball's units: its length between its ends' middles and its thickness, as long as the longest tuft. */
const CAPSULE = { length: 14, width: 7 } as const;

/** The capsule as a shape, painted at its thickness. */
const CAPSULE_SHAPE: StampShape = {
  name: "capsule",
  art: (width, white) => [
    path(`M${String(-CAPSULE.length / 2)} 0 H${String(CAPSULE.length / 2)}`, {
      stroke: { color: white, width },
    }),
  ],
};

/** Draws strokes as stamps of one capsule, from a pool made whole as it is made, in a container of its own. */
export class Capsules {
  /** The container the strokes lie in, hidden while none shows. */
  readonly container: GameObjects.Container;
  private readonly stamps: Stamps;

  /** Makes a pool of so many capsules, hidden, in a container of its own in a layer. */
  constructor(scene: Scene, layer: GameObjects.Container, most: number) {
    this.stamps = new Stamps(scene, layer, most, CAPSULE_SHAPE);
    this.container = this.stamps.container;
  }

  /** Starts a frame of strokes drawn at as many device pixels a unit as a scale: the capsule painted, or kept, at it. */
  begin(textures: PartTextures, scale: number): void {
    this.stamps.begin(textures, scale, CAPSULE.width);
  }

  /**
   * Draws the stroke of an index from x1, y1 to x2, y2, in the fuzzball's
   * units, so thick, in a color, as strong as an alpha, and shows it.
   *
   * @throws {Error} Where the frame was not begun.
   * @throws {RangeError} Where the pool holds no image of the index.
   */
  draw(
    index: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    width: number,
    color: number,
    alpha: number,
  ): void {
    this.stamps.draw(
      index,
      (x1 + x2) / 2,
      (y1 + y2) / 2,
      Math.atan2(y2 - y1, x2 - x1),
      (Math.hypot(x2 - x1, y2 - y1) + width) / (CAPSULE.length + CAPSULE.width),
      width / CAPSULE.width,
      color,
      alpha,
    );
  }

  /** Ends a frame that drew so many strokes, hiding those the frame before drew past them, and the container where it drew none. */
  end(count: number): void {
    this.stamps.end(count);
  }
}
