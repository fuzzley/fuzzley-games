import { showFrame } from "@fz/phaser/scene";
import type { GameObjects, Scene } from "phaser";
import type { FrameName } from "../../view/art/frame_names";
import { ATLAS } from "../atlas";

/** Describes what a run of tiles was last laid as. */
interface Laid {
  frame: FrameName | null;
  x: number;
  top: number;
  height: number;
  alpha: number;
}

/**
 * Lays a frame of the atlas end to end down a length, from its top, in as
 * many images as it takes, the last cropped where the length ends, as the
 * art's lanes, rails and static are drawn, each a square long: at a device
 * pixel to a device pixel, so no edge of a tile blurs, as one stretched
 * down the length would.
 *
 * It makes its tiles as it is made, in the layer's order where it is
 * made, so what is made after it draws over every tile; a length that
 * takes more makes them after its last.
 */
export class TileRun {
  /** Every tile, from the top, those past the length hidden. */
  private readonly tiles: GameObjects.Image[] = [];
  /** What the run was last laid as. */
  private readonly laid: Laid = {
    frame: null,
    x: 0,
    top: 0,
    height: 0,
    alpha: 1,
  };
  /** How many tiles the run last showed. */
  private shown = 0;

  /** Makes so many tiles, hidden, showing a frame, at the end of a layer. */
  constructor(
    private readonly scene: Scene,
    private readonly layer: GameObjects.Layer,
    frame: FrameName,
    count: number,
  ) {
    for (let index = 0; index < count; index++) this.added(frame);
  }

  /** Lays a frame down a length from a top, its top left corner at a place across, at an alpha, whole unless given. */
  lay(
    frame: FrameName,
    x: number,
    top: number,
    height: number,
    alpha = 1,
  ): void {
    const { laid } = this;
    if (
      laid.frame === frame &&
      laid.x === x &&
      laid.top === top &&
      laid.height === height &&
      laid.alpha === alpha
    ) {
      return;
    }
    laid.frame = frame;
    laid.x = x;
    laid.top = top;
    laid.height = height;
    laid.alpha = alpha;
    const tile = this.scene.textures.getFrame(ATLAS, frame);
    const count = height > 0 ? Math.ceil(height / tile.height) : 0;
    for (let index = 0; index < count; index++) {
      const image = this.tiles[index] ?? this.added(frame);
      const down = index * tile.height;
      showFrame(image, frame);
      image
        .setPosition(x, top + down)
        .setAlpha(alpha)
        .setVisible(true);
      if (down + tile.height > height) {
        image.setCrop(0, 0, tile.width, height - down);
      } else if (image.isCropped) {
        image.setCrop();
      }
    }
    this.hideFrom(count);
  }

  /** Hides every tile. */
  hide(): void {
    if (this.laid.frame === null) return;
    this.laid.frame = null;
    this.hideFrom(0);
  }

  /** Hides the tiles the run last showed from one on, and keeps how many it shows. */
  private hideFrom(count: number): void {
    for (let index = count; index < this.shown; index++) {
      this.tiles[index]?.setVisible(false);
    }
    this.shown = count;
  }

  /** Returns a new tile, hidden, showing a frame, its top left corner its origin, after the run's last in the layer. */
  private added(frame: FrameName): GameObjects.Image {
    const image = this.scene.add
      .image(0, 0, ATLAS, frame)
      .setOrigin(0)
      .setVisible(false);
    const last = this.tiles.at(-1);
    if (last === undefined) {
      this.layer.add(image);
    } else {
      this.layer.addAt(image, this.layer.getIndex(last) + 1);
    }
    this.tiles.push(image);
    return image;
  }
}
