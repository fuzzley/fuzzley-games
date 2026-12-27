import { DrawnPool, showFrame } from "@fz/phaser/scene";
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
 * turned and faded as the frame has it, from a pool made once for
 * as many as fly at once, in a layer of their own.
 */
export class TuftPainter {
  /** A tuft's image for each tuft that may fly at once. */
  private readonly pool: DrawnPool<GameObjects.Image>;

  /** Makes the pool in a layer. */
  constructor(scene: Scene, layer: GameObjects.Layer) {
    this.pool = new DrawnPool(
      PINNED_FEEL.mostTufts,
      () => tuftIn(scene, layer),
      (tuft) => tuft.setVisible(false),
    );
  }

  /** Each tuft's image, those the last frame drew first. */
  get tufts(): readonly GameObjects.Image[] {
    return this.pool.all;
  }

  /** Draws each tuft of a frame's effects, and hides those the frame before drew that this one doesn't. */
  draw(effects: readonly EffectDraw[]): void {
    const { pool } = this;
    pool.begin();
    for (const effect of effects) {
      if (effect.what === "tuft") paint(pool.next(), effect);
    }
    pool.end();
  }
}

/** Makes a tuft's image in a layer, hidden till one is painted. */
function tuftIn(scene: Scene, layer: GameObjects.Layer): GameObjects.Image {
  const image = scene.add.image(0, 0, ATLAS, tuftFrame(KIND_IDS[0]));
  image.setVisible(false);
  layer.add(image);
  return image;
}

/** Shows a tuft as the frame draws it. */
function paint(image: GameObjects.Image, tuft: TuftDraw): void {
  showFrame(image, tuftFrame(tuft.kind));
  image
    .setPosition(tuft.at.x, tuft.at.y)
    .setRotation(tuft.turn)
    .setAlpha(tuft.alpha)
    .setVisible(true);
}
