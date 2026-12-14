import type { GameObjects, Scene } from "phaser";
import type { BoardLayout } from "../view/board/layout";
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

  /**
   * Lays the tray out where the layout puts it, in a palette: over the whole
   * board, sky, rails and floor too, until the scene draws each part.
   */
  layout({ board, wall }: BoardLayout, palette: TrayPalette): void {
    const { x, y, width, height } = board;
    this.wall
      .setPosition(x - wall, y - wall)
      .setSize(width + 2 * wall, height + 2 * wall);
    this.tray.setPosition(x, y).setSize(width, height);
    this.paint(palette);
  }

  /** Paints the tray in a palette. */
  paint(palette: TrayPalette): void {
    this.wall.setFillStyle(palette.wall);
    this.tray.setFillStyle(palette.tray);
  }
}
