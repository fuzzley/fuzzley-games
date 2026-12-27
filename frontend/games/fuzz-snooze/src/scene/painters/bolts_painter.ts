import { bandAlong } from "@fz/phaser/shapes";
import type { GameObjects, Scene } from "phaser";
import type { Drawn } from "../../view/board/drawn";
import type { BoltDraw } from "../../view/board/frame";

/** Draws a jolt's bolts, each drawn anew every frame through its corners, since one runs any way and to any length. */
export class BoltsPainter {
  /** What every bolt is drawn on. */
  readonly graphics: GameObjects.Graphics;
  /** Whether the last frame drew any, which the next clears away. */
  private drew = false;

  constructor(scene: Scene, layer: GameObjects.Layer) {
    this.graphics = scene.add.graphics();
    layer.add(this.graphics);
  }

  /** Draws a frame's bolts, in static's color, in place of the last frame's. */
  draw(bolts: Drawn<BoltDraw>, color: number): void {
    if (bolts.count === 0 && !this.drew) return;
    this.drew = bolts.count > 0;
    this.graphics.clear();
    for (let at = 0; at < bolts.count; at++) this.fill(bolts.at(at), color);
  }

  /** Fills a bolt as one band, since a line stroked as it fades is darker at each corner, where two of its legs overlap. */
  private fill({ corners, width, alpha }: BoltDraw, color: number): void {
    const line = Array.from({ length: corners.count }, (_, at) =>
      corners.at(at),
    );
    const { graphics } = this;
    graphics.fillStyle(color, alpha).beginPath();
    bandAlong(line, width).forEach(({ x, y }, at) => {
      if (at === 0) graphics.moveTo(x, y);
      else graphics.lineTo(x, y);
    });
    graphics.closePath().fillPath();
  }
}
