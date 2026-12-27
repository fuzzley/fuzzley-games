import type { CellFit } from "@fz/phaser/layout";
import type { GameObjects, Scene } from "phaser";
import type { SkyPalette } from "../../view/colors/palette";

/** Draws the sky's ground, and the edge around it. */
export class SkyPainter {
  /** The edge, as a block that reaches an edge's width past the ground on every side. */
  readonly edge: GameObjects.Rectangle;
  /** The ground, over the edge. */
  readonly ground: GameObjects.Rectangle;

  constructor(scene: Scene, layer: GameObjects.Layer) {
    this.edge = scene.add.rectangle(0, 0, 1, 1).setOrigin(0);
    this.ground = scene.add.rectangle(0, 0, 1, 1).setOrigin(0);
    layer.add([this.edge, this.ground]);
  }

  /** Puts the sky where a layout has it. */
  place({ x, y, width, height, frame }: CellFit): void {
    this.edge
      .setPosition(x - frame, y - frame)
      .setSize(width + 2 * frame, height + 2 * frame);
    this.ground.setPosition(x, y).setSize(width, height);
  }

  /** Paints the sky in a palette. */
  paint(palette: SkyPalette): void {
    this.edge.setFillStyle(palette.edge);
    this.ground.setFillStyle(palette.ground);
  }
}
