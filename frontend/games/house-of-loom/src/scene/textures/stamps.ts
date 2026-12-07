// Small shapes that come and go on the stage by the dozen, a tuft of fluff
// or a crackle's spark, a star, a drop or a puff of steam: a pool of images
// of one white shape painted through the cache, each tinted, laid at its
// middle, turned, stretched to its size and faded.

import type { PaintCommand } from "@fz/phaser/shapes";
import type { GameObjects, Scene } from "phaser";
import { NO_TEXTURE } from "../part";
import type { Painted, PartTextures } from "./textures";

/** Describes a shape the stamps are images of: the name it is painted by, and its drawing about its middle, at a size in units it is handed, in the white it is handed, which each stamp's tint colors. */
export interface StampShape {
  readonly name: string;
  readonly art: (size: number, white: number) => readonly PaintCommand[];
}

/** The white a shape is painted in. */
const WHITE = 0xffffff;

/** The palette a shape is painted in, which only its white needs, one of its own to the cache. */
const OWN_PALETTE = {};

/**
 * Draws stamps as images of one shape, from a pool made whole as it is
 * made, in a container of its own.
 *
 * The container hides whole while no stamp shows, so the render passes
 * over none of the pool at rest. A stamp a frame leaves undrawn is hidden
 * where it lies rather than taken out, since a `Container` puts what leaves
 * it back on the scene's display list and keeps a listener for each time it
 * joined.
 */
export class Stamps {
  /** The container the stamps lie in, hidden while none shows. */
  readonly container: GameObjects.Container;
  private readonly images: readonly GameObjects.Image[];
  /** The shape's painting, or null before it was first painted. */
  private painted: Painted | null = null;
  /** The size the shape was painted at, in units. */
  private size = 0;
  /** How many stamps the frame before drew. */
  private drawn = 0;

  /** Makes a pool of so many stamps of a shape, hidden, in a container of its own in a layer. */
  constructor(
    scene: Scene,
    layer: GameObjects.Container,
    most: number,
    private readonly shape: StampShape,
  ) {
    this.images = Array.from({ length: most }, () =>
      scene.add.image(0, 0, NO_TEXTURE).setVisible(false),
    );
    this.container = scene.add
      .container(0, 0, [...this.images])
      .setVisible(false);
    layer.add(this.container);
  }

  /** Starts a frame of stamps drawn at as many device pixels a unit as a scale: the shape painted, or kept, at a size in units, as large as the largest stamp it shows, so none is drawn larger than painted. */
  begin(textures: PartTextures, scale: number, size: number): void {
    const { painted, shape } = this;
    if (
      painted !== null &&
      painted.scale === scale &&
      size === this.size &&
      textures.keep(painted)
    ) {
      return;
    }
    const next = textures.paint(
      `${shape.name}:${String(size)}`,
      OWN_PALETTE,
      scale,
      () => shape.art(size, WHITE),
    );
    this.painted = next;
    this.size = size;
    for (const image of this.images) {
      image
        .setTexture(next.key)
        .setOrigin(next.x / next.width, next.y / next.height);
    }
  }

  /**
   * Draws the stamp of an index with its middle at x, y, in units, turned
   * some radians clockwise, its shape as painted stretched across and down
   * by some shares, in a color, as strong as an alpha, and shows it.
   *
   * @throws {Error} Where the frame was not begun.
   * @throws {RangeError} Where the pool holds no image of the index.
   */
  draw(
    index: number,
    x: number,
    y: number,
    rotation: number,
    across: number,
    down: number,
    color: number,
    alpha: number,
  ): void {
    const { painted } = this;
    if (painted === null) throw new Error("Stamps are drawn once begun.");
    const image = this.images[index];
    if (image === undefined) {
      throw new RangeError(
        `The pool holds ${String(this.images.length)} at the most.`,
      );
    }
    image
      .setPosition(x, y)
      .setRotation(rotation)
      .setScale(across / painted.scale, down / painted.scale)
      .setTint(color)
      .setAlpha(alpha)
      .setVisible(true);
    this.container.setVisible(true);
  }

  /** Ends a frame that drew so many stamps, hiding those the frame before drew past them, and the container where it drew none. */
  end(count: number): void {
    for (let index = count; index < this.drawn; index++) {
      this.images[index]?.setVisible(false);
    }
    this.drawn = count;
    this.container.setVisible(count > 0);
  }
}
