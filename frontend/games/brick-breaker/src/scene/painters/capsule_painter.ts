import { lerp } from "@fz/core/math";
import { showFrame } from "@fz/phaser/scene";
import type { GameObjects, Scene } from "phaser";
import { FALLING_POOL } from "../../rules/bricks/capsules";
import { capsuleFrame } from "../../view/art/capsule_art";
import { toCanvasX, toCanvasY } from "../../view/field/field_metrics";
import { ATLAS } from "../atlas";
import type { PaintContext, Painter } from "./painter";

/** Draws the capsules falling: an image for each record the field keeps, made once. */
export class CapsulePainter implements Painter {
  readonly images: readonly GameObjects.Image[];

  constructor(scene: Scene, layer: GameObjects.Layer) {
    this.images = Array.from({ length: FALLING_POOL }, () =>
      scene.add.image(0, 0, ATLAS, capsuleFrame("wide")).setVisible(false),
    );
    layer.add([...this.images]);
  }

  /** Draws each capsule falling between its last place and its next, and hides the rest. */
  draw({ field, alpha, metrics }: Readonly<PaintContext>): void {
    for (let i = 0; i < this.images.length; i++) {
      const image = this.images[i];
      const falling = field.falling[i];
      if (!image) continue;
      image.setVisible(falling?.live === true);
      if (!falling?.live) continue;
      const frame = capsuleFrame(falling.id);
      showFrame(image, frame);
      image.setPosition(
        toCanvasX(metrics, falling.x),
        toCanvasY(metrics, lerp(falling.lastY, falling.y, alpha)),
      );
    }
  }
}
