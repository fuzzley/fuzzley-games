import { DrawnPool, showFrame } from "@fz/phaser/scene";
import type { GameObjects, Scene } from "phaser";
import type { Drawn } from "../../view/board/drawn";
import type { SpriteDraw } from "../../view/board/frame";
import { ATLAS } from "../atlas";

/** Draws one of a frame's lists of sprites, such as its yawns, each an image of the atlas, in a layer of their own. */
export class SpritesPainter {
  private readonly pool: DrawnPool<GameObjects.Image>;

  /** Makes so many images at first in a layer, hidden till a frame draws them; a frame that draws more makes more. */
  constructor(scene: Scene, layer: GameObjects.Layer, atFirst: number) {
    this.pool = new DrawnPool(
      atFirst,
      () => {
        const image = scene.add.image(0, 0, ATLAS).setVisible(false);
        layer.add(image);
        return image;
      },
      (image) => image.setVisible(false),
    );
  }

  /** Every image made, those the last frame drew first, in the list's order. */
  get images(): readonly GameObjects.Image[] {
    return this.pool.all;
  }

  /** Draws a list's sprites, each so many times the size it was baked at, and hides those the last frame drew that this one doesn't. */
  draw(sprites: Drawn<SpriteDraw>, zoom: number): void {
    const { pool } = this;
    pool.begin();
    for (let at = 0; at < sprites.count; at++) {
      const { frame, x, y, scaleX, scaleY, turn, alpha } = sprites.at(at);
      const image = pool.next();
      showFrame(image, frame);
      image
        .setPosition(x, y)
        .setScale(scaleX * zoom, scaleY * zoom)
        .setRotation(turn)
        .setAlpha(alpha)
        .setVisible(true);
    }
    pool.end();
  }
}
