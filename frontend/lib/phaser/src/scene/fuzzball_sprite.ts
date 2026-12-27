import type { GameObjects, Scene } from "phaser";
import { showFrame } from "./show_frame";

/** How far apart in depth a fuzzball's two images are: its eyes over its body, under the next fuzzball's body. */
const EYES_DEPTH = 1;

/** How many depths each fuzzball takes: one for its body and one for its eyes. */
const DEPTHS_EACH = 2;

/** Describes the frames of a texture a fuzzball's two images show. */
export interface FuzzballSpriteFrames {
  /** The frame its body shows. */
  body: string;
  /** The frame its eyes show. */
  eyes: string;
}

/** Describes how a frame draws a fuzzball, each length in device pixels. */
export interface FuzzballSpritePose extends FuzzballSpriteFrames {
  /** Where its middle is, across. */
  x: number;
  /** Where its middle is, down. */
  y: number;
  /** How far it is stretched across, 1 at its frames' own size. */
  scaleX: number;
  /** How far it is stretched down. */
  scaleY: number;
  /** How far it is turned about its middle, in radians clockwise. */
  turn: number;
  /** How opaque it is, from 0 to 1. */
  alpha: number;
  /**
   * Where it draws among the other fuzzballs of its layer, a greater depth
   * over a lesser: a whole number that no fuzzball it may overlap shares,
   * or the eyes of the one beneath show through the one above.
   */
  depth: number;
  /** How far its eyes sit off its body's middle across, before it is stretched and turned. */
  lookX: number;
  /** How far its eyes sit off its body's middle down, before it is stretched and turned. */
  lookY: number;
}

/**
 * Draws a fuzzball from two images made once: its body, and its eyes over
 * it, off its middle by its look, both stretched, turned about its middle
 * and faded together, so the eyes keep their place on the body as it
 * squashes and turns.
 *
 * Its body lies in its layer at twice its pose's depth, and its eyes one
 * above, so no fuzzball at another depth comes between them.
 */
export class FuzzballSprite {
  /** The fuzzball's body, under its eyes. */
  readonly body: GameObjects.Image;
  /** Its eyes, over its body. */
  readonly eyes: GameObjects.Image;

  /** Makes the fuzzball's images in a layer, hidden until it is painted, showing frames of a texture. */
  constructor(
    scene: Scene,
    layer: GameObjects.Layer,
    texture: string,
    frames: Readonly<FuzzballSpriteFrames>,
  ) {
    this.body = scene.add.image(0, 0, texture, frames.body).setVisible(false);
    this.eyes = scene.add.image(0, 0, texture, frames.eyes).setVisible(false);
    layer.add([this.body, this.eyes]);
  }

  /** Shows the fuzzball in a pose. */
  paint(pose: Readonly<FuzzballSpritePose>): void {
    const { body, eyes } = this;
    const { x, y, scaleX, scaleY, turn, alpha } = pose;
    const depth = pose.depth * DEPTHS_EACH;
    const lookX = pose.lookX * scaleX;
    const lookY = pose.lookY * scaleY;
    const cos = turn === 0 ? 1 : Math.cos(turn);
    const sin = turn === 0 ? 0 : Math.sin(turn);
    show(body, pose.body, depth);
    body
      .setPosition(x, y)
      .setScale(scaleX, scaleY)
      .setRotation(turn)
      .setAlpha(alpha);
    show(eyes, pose.eyes, depth + EYES_DEPTH);
    eyes
      .setPosition(x + lookX * cos - lookY * sin, y + lookX * sin + lookY * cos)
      .setScale(scaleX, scaleY)
      .setRotation(turn)
      .setAlpha(alpha);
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
