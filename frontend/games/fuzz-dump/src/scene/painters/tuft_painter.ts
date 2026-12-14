import { itemAt } from "@fz/core/records";
import type { GameObjects, Scene } from "phaser";
import { KIND_IDS } from "../../rules/clumps/shapes";
import { tuftFrame } from "../../view/art/frame_names";
import type { EffectDraw } from "../../view/board/frame";
import { PINNED_FEEL } from "../../view/timeline/feel";
import { ATLAS } from "../atlas";

/** A tuft the frame draws. */
type TuftDraw = Extract<EffectDraw, { what: "tuft" }>;

/**
 * Draws the tufts of fluff the frame throws, each in its kind's ink,
 * turned, scaled and faded as the frame has it, from a pool made once for
 * as many as fly at once, in a layer of their own.
 */
export class TuftPainter {
  /** A tuft's image for each tuft that may fly at once. */
  private readonly pool: GameObjects.Image[];
  /** How many tufts the last frame drew. */
  private drawn = 0;

  /** Makes the pool in a layer. */
  constructor(
    private readonly scene: Scene,
    private readonly layer: GameObjects.Layer,
  ) {
    this.pool = Array.from({ length: PINNED_FEEL.mostTufts }, () =>
      this.tuft(),
    );
  }

  /** Each tuft's image, those the last frame drew first. */
  get tufts(): readonly GameObjects.Image[] {
    return this.pool;
  }

  /** Draws each tuft of a frame's effects, and hides those the frame before drew that this one doesn't. */
  draw(effects: readonly EffectDraw[]): void {
    let tufts = 0;
    for (const effect of effects) {
      if (effect.what !== "tuft") continue;
      if (tufts === this.pool.length) this.pool.push(this.tuft());
      paint(itemAt(this.pool, tufts), effect);
      tufts++;
    }
    for (let index = tufts; index < this.drawn; index++) {
      itemAt(this.pool, index).setVisible(false);
    }
    this.drawn = tufts;
  }

  /** Makes a tuft's image in the layer, hidden till one is painted. */
  private tuft(): GameObjects.Image {
    const image = this.scene.add.image(0, 0, ATLAS, tuftFrame(KIND_IDS[0]));
    image.setVisible(false);
    this.layer.add(image);
    return image;
  }
}

/** Shows a tuft as the frame draws it, setting its frame only where it changed. */
function paint(image: GameObjects.Image, tuft: TuftDraw): void {
  const frame = tuftFrame(tuft.kind);
  if (image.frame.name !== frame) image.setFrame(frame);
  image
    .setPosition(tuft.at.x, tuft.at.y)
    .setRotation(tuft.turn)
    .setScale(tuft.scale)
    .setAlpha(tuft.alpha)
    .setVisible(true);
}
