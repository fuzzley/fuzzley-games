// A part of the stage shown in an image of its own, painted through the
// cache of textures: painted again only once what it shows, its palette or
// its scale changes, or the cache has let go of it, and laid each frame as
// its pose says.

import type { GameObjects, Scene } from "phaser";
import type { PartPose } from "../view/stage/poses";
import type { Painted, PartTextures } from "./textures/textures";

/** The key Phaser shows a texture under until it is given one, which an image of a part or a stroke waits on, hidden, until it first shows. */
export const NO_TEXTURE = "__DEFAULT";

/** Shows a part of the stage, painted into a texture, in an image in a layer. */
export class Part {
  /** The image the part is shown in. */
  readonly image: GameObjects.Image;
  /** What the part last showed, or null before it first showed. */
  private what: object | null = null;
  private palette: object | null = null;
  private scale = 0;
  /** Its painting, or null before it was first painted. */
  private painted: Painted | null = null;
  /** The painting the image shows, by its version, or 0 for none. */
  private version = 0;

  /** Makes the part's image, hidden, in a layer. */
  constructor(scene: Scene, layer: GameObjects.Container) {
    this.image = scene.add.image(0, 0, NO_TEXTURE).setVisible(false);
    layer.add(this.image);
  }

  /**
   * Returns whether the part must be painted to show something in a palette
   * at a scale: where it showed another, in another palette or at another
   * scale, or the cache let go of its painting; and otherwise keeps its
   * painting through the frame.
   */
  needs(
    what: object,
    palette: object,
    scale: number,
    textures: PartTextures,
  ): boolean {
    return (
      what !== this.what ||
      palette !== this.palette ||
      scale !== this.scale ||
      this.painted === null ||
      !textures.keep(this.painted)
    );
  }

  /** Takes a painting of something in a palette at a scale as the part's. */
  paintedAs(
    painted: Painted,
    what: object,
    palette: object,
    scale: number,
  ): void {
    this.painted = painted;
    this.what = what;
    this.palette = palette;
    this.scale = scale;
  }

  /**
   * Shows its painting with a point of the part, in the part's own units,
   * where a pose lays it in its layer's frame, turned, scaled and faded
   * about it as the pose says.
   *
   * @throws {Error} Where it has not been painted.
   */
  show(x: number, y: number, pose: Readonly<PartPose>): void {
    const { painted, image } = this;
    if (painted === null) throw new Error("A part is shown once painted.");
    if (painted.version !== this.version) {
      image.setTexture(painted.key);
      this.version = painted.version;
    }
    const { scale } = painted;
    image
      .setOrigin(
        (painted.x + x * scale) / painted.width,
        (painted.y + y * scale) / painted.height,
      )
      .setPosition(pose.x, pose.y)
      .setAngle(pose.turn)
      .setScale(pose.scaleX / scale, pose.scaleY / scale)
      .setAlpha(pose.alpha)
      .setVisible(true);
  }

  /** Hides the part. */
  hide(): void {
    if (this.image.visible) this.image.setVisible(false);
  }
}
