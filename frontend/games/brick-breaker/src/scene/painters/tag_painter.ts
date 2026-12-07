import { lerp } from "@fz/core/math";
import { recordOf } from "@fz/core/records";
import { strokeShareArc } from "@fz/phaser/scene";
import { lineWidth } from "@fz/phaser/shapes";
import type { GameObjects, Scene } from "phaser";
import { EFFECT_KINDS } from "../../rules/bricks/capsules";
import { type EffectKind, capsule } from "../../rules/catalog/capsules";
import { tagFrame } from "../../view/art/capsule_art";
import { toCanvasX, toCanvasY } from "../../view/field/field_metrics";
import {
  TAG_RADIUS,
  TAG_SPACING,
  firstTagX,
  tagY,
  timeLeft,
} from "../../view/field/tags";
import { ATLAS } from "../atlas";
import type { PaintContext, Painter } from "./painter";

/**
 * Draws a tag for each effect in play, in a row under the paddle: its
 * capsule's symbol, over a ring that empties as its time runs out.
 */
export class TagPainter implements Painter {
  /** A tag for each kind of effect, made once. */
  readonly images: Readonly<Record<EffectKind, GameObjects.Image>>;
  /** The rings, drawn again each frame. */
  readonly rings: GameObjects.Graphics;

  constructor(scene: Scene, layer: GameObjects.Layer) {
    this.rings = scene.add.graphics();
    this.images = recordOf(EFFECT_KINDS, () =>
      scene.add.image(0, 0, ATLAS, tagFrame("wide")).setVisible(false),
    );
    layer.add([this.rings, ...Object.values(this.images)]);
  }

  /** Draws the tags of the effects in play, under the paddle between its last place and its next. */
  draw({ field, alpha, metrics, palette }: Readonly<PaintContext>): void {
    this.rings.clear();
    let count = 0;
    for (const kind of EFFECT_KINDS) {
      if (field.effects[kind].capsule !== null) count++;
    }
    const paddleX = lerp(field.paddle.lastX, field.paddle.x, alpha);
    let x = firstTagX(paddleX, count);
    const y = toCanvasY(metrics, tagY(field.height));
    const radius = TAG_RADIUS * metrics.unit;
    const width = lineWidth(metrics);
    for (const kind of EFFECT_KINDS) {
      const image = this.images[kind];
      const effect = field.effects[kind];
      image.setVisible(effect.capsule !== null);
      if (effect.capsule === null) continue;
      const frame = tagFrame(effect.capsule);
      if (image.frame.name !== frame) image.setFrame(frame);
      const middle = toCanvasX(metrics, x);
      image.setPosition(middle, y);
      this.rings
        .lineStyle(width, palette.wall)
        .strokeCircle(middle, y, radius)
        .lineStyle(width, palette.capsules[capsule(effect.capsule).tone]);
      strokeShareArc(
        this.rings,
        middle,
        y,
        radius,
        timeLeft(effect, field.steps),
      );
      x += TAG_SPACING;
    }
  }
}
