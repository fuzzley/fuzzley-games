// The stage kept inside its rounded square, as the design's stageSvg()
// clips it: the scene's main camera shows the stage's square alone, through
// a mask of its rounded corners, and a camera over the whole canvas shows a
// thing in the air, which flies from a tile outside the stage, over it.

import { paintTexture } from "@fz/phaser/scene";
import { type Area, roundRect } from "@fz/phaser/shapes";
import type { Cameras, Filters, Scene } from "phaser";
import type { StageLayout } from "../view/stage/stage_view";
import { STAGE_LAYERS } from "../view/stage/stage_layers";
import type { StageLayers } from "./layers";
import type { PartTextures } from "./textures";

/** The color the mask is painted in, which only its alpha matters for. */
const OPAQUE = 0xffffff;

/** Keeps every layer but the one a thing in the air flies in inside the stage's rounded square. */
export class StageClip {
  /** The camera that shows a thing in the air, over the whole canvas. */
  readonly over: Cameras.Scene2D.Camera;
  private readonly mask: Filters.Mask;
  /** The layout it was last fitted to, or null before the first. */
  private fitted: StageLayout | null = null;

  /**
   * Has the scene's main camera show every layer but a thing in the air
   * through a mask painted under a key, and a camera of its own over it
   * show that layer alone; the mask is counted among the cache's textures.
   */
  constructor(
    private readonly scene: Scene,
    private readonly key: string,
    layers: StageLayers,
    private readonly textures: PartTextures,
  ) {
    paintTexture(scene, key, 1, 1, []);
    textures.hold(key, 1, 1);
    const { main } = scene.cameras;
    this.mask = main.filters.internal.addMask(key);
    this.over = scene.cameras.add(0, 0, scene.scale.width, scene.scale.height);
    for (const layer of STAGE_LAYERS) {
      (layer === "flying" ? main : this.over).ignore(layers[layer]);
    }
  }

  /**
   * Fits the clip to a layout, where it is another: the main camera shows
   * the stage's square, where it lies on the canvas, through a mask of its
   * corners rounded, painted at a CSS pixel to its pixel.
   */
  fit(layout: StageLayout): void {
    if (layout === this.fitted) return;
    this.fitted = layout;
    const { stage, unit, rounding, pixelRatio } = layout;
    this.scene.cameras.main
      .setViewport(stage.x, stage.y, stage.width, stage.height)
      .setScroll(stage.x, stage.y);
    const side = Math.max(1, Math.round(stage.width / pixelRatio));
    const radius = (rounding * unit * side) / stage.width;
    paintTexture(this.scene, this.key, side, side, [
      roundRect(squareOf(side), radius, { color: OPAQUE }),
    ]);
    this.mask.setTexture(this.key);
    this.textures.hold(this.key, side, side);
  }
}

/** Returns a square of a side at the origin. */
function squareOf(side: number): Area {
  return { x: 0, y: 0, width: side, height: side };
}
