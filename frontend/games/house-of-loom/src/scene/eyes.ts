// The fuzzball's eyes, painted into a texture of their own, under a key of
// their own, each frame their face, their gaze, the palette or the scale
// moves, and held still otherwise: the design's eyes(), the face the
// frame's records give them, moved to look where the frame looks.

import type { GameObjects, Scene } from "phaser";
import type { ArtPalette } from "../view/art/art_palette";
import { eyes } from "../view/art/eyes";
import type { Face } from "../view/art/faces";
import type { MomentFrame } from "../view/moment/moment";
import { paintTexture } from "@fz/phaser/scene";
import type { PartsShown } from "./parts";
import { type PartTextures, fitted, paintFitted } from "./textures/textures";

/** Describes the eyes as they were last painted. */
interface EyesPainted {
  face: Face | null;
  gazeX: number;
  gazeY: number;
  palette: ArtPalette | null;
  scale: number;
}

/** Paints the fuzzball's eyes as their face or gaze moves, and shows them in the eyes' layer, in the body. */
export class Eyes {
  /** The image the eyes are shown in. */
  readonly image: GameObjects.Image;
  private readonly painted: EyesPainted = {
    face: null,
    gazeX: 0,
    gazeY: 0,
    palette: null,
    scale: 0,
  };

  /** Makes the eyes' image, in their layer, their texture painted under a key and counted among the cache's. */
  constructor(
    private readonly scene: Scene,
    private readonly key: string,
    layer: GameObjects.Container,
    private readonly textures: PartTextures,
  ) {
    paintTexture(scene, key, 1, 1, []);
    textures.hold(key, 1, 1);
    this.image = scene.add.image(0, 0, key);
    layer.add(this.image);
  }

  /** Paints the eyes again where the face they make, where they look, the palette or the scale has moved since they were last painted. */
  draw(shown: Readonly<PartsShown>, frame: Readonly<MomentFrame>): void {
    const { palette, dollScale: scale } = shown;
    const { face, gazeX, gazeY } = frame;
    const painted = this.painted;
    if (
      face === painted.face &&
      gazeX === painted.gazeX &&
      gazeY === painted.gazeY &&
      palette === painted.palette &&
      scale === painted.scale
    ) {
      return;
    }
    const commands = eyes(face, palette, { dx: gazeX, dy: gazeY });
    const fit = fitted(commands, scale);
    paintFitted(this.scene, this.key, scale, commands, fit);
    this.textures.hold(this.key, fit.width, fit.height);
    this.image
      .setTexture(this.key)
      .setOrigin(fit.x / fit.width, fit.y / fit.height)
      .setScale(1 / scale);
    painted.face = face;
    painted.gazeX = gazeX;
    painted.gazeY = gazeY;
    painted.palette = palette;
    painted.scale = scale;
  }
}
