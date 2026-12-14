import type { CellFit } from "@fz/phaser/layout";
import type { GameObjects, Scene } from "phaser";
import type { TrayPalette } from "../view/colors/palette";

/** Draws the empty tray, and the wall around it. */
export class TrayPainter {
  /** The wall, as a block a wall's width wider than the tray on every side. */
  readonly wall: GameObjects.Rectangle;
  /** The tray, over the wall. */
  readonly tray: GameObjects.Rectangle;

  constructor(scene: Scene, layer: GameObjects.Layer) {
    this.wall = scene.add.rectangle(0, 0, 1, 1).setOrigin(0);
    this.tray = scene.add.rectangle(0, 0, 1, 1).setOrigin(0);
    layer.add([this.wall, this.tray]);
  }

  /** Lays the tray out where the metrics put it, in a palette. */
  layout(metrics: CellFit, palette: TrayPalette): void {
    const { x, y, width, height, frame } = metrics;
    this.wall
      .setPosition(x - frame, y - frame)
      .setSize(width + 2 * frame, height + 2 * frame);
    this.tray.setPosition(x, y).setSize(width, height);
    this.paint(palette);
  }

  /** Paints the tray in a palette. */
  paint(palette: TrayPalette): void {
    this.wall.setFillStyle(palette.wall);
    this.tray.setFillStyle(palette.tray);
  }
}
