import { itemAt } from "@fz/core/records";
import { showFrame } from "@fz/phaser/scene";
import type { GameObjects, Scene } from "phaser";
import { KIND_IDS } from "../../rules/clumps/shapes";
import { eyesFrame, kindFrame } from "../../view/art/frame_names";
import type { FuzzballDraw } from "../../view/board/frame";
import type { ClumpLook } from "../../view/timeline/clump_motion";
import { ATLAS } from "../atlas";

/** How far apart in depth a fuzzball's two images are: its eyes over its body, under the next fuzzball's body. */
const EYES_DEPTH = 1;

/** How many depths each fuzzball takes: one for its body and one for its eyes. */
const DEPTHS_EACH = 2;

/**
 * Draws a fuzzball as the frame has it, from two images made once: its
 * body, and its eyes over it, off its middle by its look, both scaled on
 * each axis and turned about its middle together, so the eyes keep their
 * place on the body as it squashes and turns.
 */
export class FuzzballSprite {
  /** The fuzzball's body, in its kind's coat. */
  readonly body: GameObjects.Image;
  /** Its eyes, in their look, over its body. */
  readonly eyes: GameObjects.Image;

  /** Makes the fuzzball's images, hidden, in a layer. */
  constructor(scene: Scene, layer: GameObjects.Layer) {
    this.body = scene.add
      .image(0, 0, ATLAS, kindFrame(itemAt(KIND_IDS, 0), "rest"))
      .setVisible(false);
    this.eyes = scene.add
      .image(0, 0, ATLAS, eyesFrame("rest"))
      .setVisible(false);
    layer.add([this.body, this.eyes]);
  }

  /**
   * Draws a fuzzball as the frame has it, off its place and scaled
   * further by a clump's own motions, so many device pixels to a square.
   */
  paint(draw: FuzzballDraw, motion: Readonly<ClumpLook>, square: number): void {
    const { body, eyes } = this;
    const x = draw.x + motion.x * square;
    const y = draw.y + motion.y * square;
    const scaleX = draw.scaleX * motion.scaleX;
    const scaleY = draw.scaleY * motion.scaleY;
    const depth = draw.depth * DEPTHS_EACH;
    const lookX = draw.look.x * scaleX;
    const lookY = draw.look.y * scaleY;
    const cos = draw.turn === 0 ? 1 : Math.cos(draw.turn);
    const sin = draw.turn === 0 ? 0 : Math.sin(draw.turn);
    show(body, draw.body, depth);
    body
      .setPosition(x, y)
      .setScale(scaleX, scaleY)
      .setRotation(draw.turn)
      .setAlpha(draw.alpha);
    show(eyes, draw.eyes, depth + EYES_DEPTH);
    eyes
      .setPosition(x + lookX * cos - lookY * sin, y + lookX * sin + lookY * cos)
      .setScale(scaleX, scaleY)
      .setRotation(draw.turn)
      .setAlpha(draw.alpha);
  }

  /** Hides the fuzzball. */
  hide(): void {
    this.body.setVisible(false);
    this.eyes.setVisible(false);
  }
}

/** Shows an image in a frame at a depth, set only where it changed, as a layer sorts again at each change of depth. */
function show(image: GameObjects.Image, frame: string, depth: number): void {
  showFrame(image, frame);
  if (image.depth !== depth) image.setDepth(depth);
  image.setVisible(true);
}
