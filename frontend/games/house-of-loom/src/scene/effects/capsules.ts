// Short round-ended strokes, a tuft of fluff or one stroke of a crackle's
// spark: a pool of images of one white capsule painted through the cache,
// each tinted, laid along its stroke and stretched to its length and its
// thickness. A capsule stretched so keeps its ends round only for a stroke
// twice as long as it is thick: a short thick tuft's ends come out a little
// flat and a long thin spark's a little pointed, which the effects' few
// units and short lives allow, so that a stroke stays one image.

import { path } from "@fz/phaser/shapes";
import type { GameObjects, Scene } from "phaser";
import { NO_TEXTURE } from "../part";
import type { Painted, PartTextures } from "../textures";

/** The capsule every stroke is an image of, in the fuzzball's units: its length between its ends' middles and its thickness, as long as the longest tuft. */
const CAPSULE = { length: 14, width: 7 } as const;

/** The capsule's colors, which only its white needs, a palette of its own to the cache. */
const WHITE = {};

/**
 * Draws strokes as images of one capsule, from a pool made whole as it is
 * made, in a container of its own.
 *
 * The container hides whole while no stroke shows, so the render passes
 * over none of the pool at rest. A stroke a frame leaves undrawn is hidden
 * where it lies rather than taken out, since a `Container` puts what leaves
 * it back on the scene's display list and keeps a listener for each time it
 * joined.
 */
export class Capsules {
  /** The container the strokes lie in, hidden while none shows. */
  readonly container: GameObjects.Container;
  private readonly images: readonly GameObjects.Image[];
  /** The capsule's painting, or null before it was first painted. */
  private painted: Painted | null = null;
  /** How many strokes the frame before drew. */
  private drawn = 0;

  /** Makes a pool of so many capsules, hidden, in a container of its own in a layer. */
  constructor(scene: Scene, layer: GameObjects.Container, most: number) {
    this.images = Array.from({ length: most }, () =>
      scene.add.image(0, 0, NO_TEXTURE).setVisible(false),
    );
    this.container = scene.add
      .container(0, 0, [...this.images])
      .setVisible(false);
    layer.add(this.container);
  }

  /** Starts a frame of strokes drawn at as many device pixels a unit as a scale: the capsule painted, or kept, at it. */
  begin(textures: PartTextures, scale: number): void {
    const painted = this.painted;
    if (painted !== null && painted.scale === scale && textures.keep(painted)) {
      return;
    }
    const next = textures.paint("capsule", WHITE, scale, () => [
      path(`M${String(-CAPSULE.length / 2)} 0 H${String(CAPSULE.length / 2)}`, {
        stroke: { color: 0xffffff, width: CAPSULE.width },
      }),
    ]);
    this.painted = next;
    for (const image of this.images) placeOn(image, next);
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
    const { painted } = this;
    if (painted === null) throw new Error("Capsules are drawn once begun.");
    const image = this.images[index];
    if (image === undefined) {
      throw new RangeError(
        `The pool holds ${String(this.images.length)} at the most.`,
      );
    }
    const scale = painted.scale;
    image
      .setPosition((x1 + x2) / 2, (y1 + y2) / 2)
      .setRotation(Math.atan2(y2 - y1, x2 - x1))
      .setScale(
        (Math.hypot(x2 - x1, y2 - y1) + width) /
          (CAPSULE.length + CAPSULE.width) /
          scale,
        width / CAPSULE.width / scale,
      )
      .setTint(color)
      .setAlpha(alpha)
      .setVisible(true);
    this.container.setVisible(true);
  }

  /** Ends a frame that drew so many strokes, hiding those the frame before drew past them, and the container where it drew none. */
  end(count: number): void {
    for (let index = count; index < this.drawn; index++) {
      this.images[index]?.setVisible(false);
    }
    this.drawn = count;
    this.container.setVisible(count > 0);
  }
}

/** Shows a painting of the capsule in an image, about the capsule's middle. */
function placeOn(image: GameObjects.Image, painted: Painted): void {
  image
    .setTexture(painted.key)
    .setOrigin(painted.x / painted.width, painted.y / painted.height);
}
