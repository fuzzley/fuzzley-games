import { itemAt, recordOf } from "@fz/core/records";
import type { ArtScale, Point } from "@fz/phaser/shapes";
import type { GameObjects, Scene } from "phaser";
import {
  BOLT_SHAPES,
  type FrameName,
  SPARK_LAYERS,
  SPARKS,
  type Spark,
  type SparkLayer,
  boltFrame,
  sparkFrame,
} from "../../view/art/frame_names";
import { SPARK_HALO_ALPHA, boltLookOf } from "../../view/art/static";
import type { EffectDraw } from "../../view/board/frame";
import { ATLAS } from "../atlas";

/** A bolt the frame draws. */
type BoltDraw = Extract<EffectDraw, { what: "bolt" }>;

/** A spark the frame draws. */
type SparkDraw = Extract<EffectDraw, { what: "spark" }>;

/** How many bolts the pool is made for: one for each row a wave clears. A frame that draws more grows it. */
const MOST_BOLTS = 4;

/** How many sparks the pool is made for: one at each bolt's head, and one over each rail's top. */
const MOST_SPARKS = MOST_BOLTS + 2;

/** Where each part draws among the others: the bolts beneath the sparks' halos, beneath their cores. */
const DEPTHS = { bolt: 0, halo: 1, core: 2 } as const;

/** Each spark's frame in each layer, named once so a frame names none anew. */
const SPARK_FRAMES: Readonly<
  Record<Spark, Readonly<Record<SparkLayer, FrameName>>>
> = recordOf(SPARKS, (spark) =>
  recordOf(SPARK_LAYERS, (layer) => sparkFrame(spark, layer)),
);

/** Shows a spark of static: its halo at part strength, and its core over it. */
export class SparkImages {
  /** Its halo, in the static, shown at part strength. */
  readonly halo: GameObjects.Image;
  /** Its bright core, over the halo. */
  readonly core: GameObjects.Image;

  /** Makes a spark's images in a layer, hidden till one is painted. */
  constructor(scene: Scene, layer: GameObjects.Layer) {
    this.halo = layered(scene, layer, SPARK_FRAMES.head.halo, DEPTHS.halo);
    this.core = layered(scene, layer, SPARK_FRAMES.head.core, DEPTHS.core);
  }

  /** Shows a spark as the frame draws it. */
  paint({ spark, at, alpha }: SparkDraw): void {
    const frames = SPARK_FRAMES[spark];
    show(this.halo, frames.halo, at, alpha * SPARK_HALO_ALPHA);
    show(this.core, frames.core, at, alpha);
  }

  /** Hides the spark. */
  hide(): void {
    this.halo.setVisible(false);
    this.core.setVisible(false);
  }
}

/**
 * Draws static as the frame has it, from pools made once, in a layer of
 * its own: each bolt set by where it starts in its frame, turned toward
 * where it runs and cut off at its head, and each spark over the bolts.
 */
export class StaticPainter {
  /** A bolt's image for each bolt the board may draw at once. */
  private readonly boltPool: GameObjects.Image[];
  /** A spark's images for each spark the board may draw at once. */
  private readonly sparkPool: SparkImages[];
  /** Where a bolt starts in its frame, at the scale the art was last baked at. */
  private start: Point;
  /** How many bolts and sparks the last frame drew. */
  private boltsDrawn = 0;
  private sparksDrawn = 0;

  /** Makes the pools in a layer, for the art baked at a scale. */
  constructor(
    private readonly scene: Scene,
    private readonly layer: GameObjects.Layer,
    scale: ArtScale,
  ) {
    this.start = boltLookOf(scale).start;
    this.boltPool = Array.from({ length: MOST_BOLTS }, () => this.bolt());
    this.sparkPool = Array.from(
      { length: MOST_SPARKS },
      () => new SparkImages(scene, layer),
    );
  }

  /** Each bolt's image, those the last frame drew first. */
  get bolts(): readonly GameObjects.Image[] {
    return this.boltPool;
  }

  /** Each spark's images, those the last frame drew first. */
  get sparks(): readonly SparkImages[] {
    return this.sparkPool;
  }

  /** Takes where a bolt starts in its frame anew, for the art baked again at a scale. */
  paint(scale: ArtScale): void {
    this.start = boltLookOf(scale).start;
  }

  /** Draws each bolt and spark of a frame's effects, and hides those the frame before drew that this one doesn't. */
  draw(effects: readonly EffectDraw[]): void {
    let bolts = 0;
    let sparks = 0;
    for (const effect of effects) {
      if (effect.what === "bolt") {
        if (bolts === this.boltPool.length) this.boltPool.push(this.bolt());
        this.paintBolt(itemAt(this.boltPool, bolts), effect);
        bolts++;
      } else if (effect.what === "spark") {
        if (sparks === this.sparkPool.length) {
          this.sparkPool.push(new SparkImages(this.scene, this.layer));
        }
        itemAt(this.sparkPool, sparks).paint(effect);
        sparks++;
      }
    }
    for (let index = bolts; index < this.boltsDrawn; index++) {
      itemAt(this.boltPool, index).setVisible(false);
    }
    for (let index = sparks; index < this.sparksDrawn; index++) {
      itemAt(this.sparkPool, index).hide();
    }
    this.boltsDrawn = bolts;
    this.sparksDrawn = sparks;
  }

  /**
   * Shows a bolt as the frame draws it: its start at `from`, turned toward
   * `to`, as far as its head has come past `from`, and not at all while its
   * head is behind it.
   */
  private paintBolt(image: GameObjects.Image, bolt: BoltDraw): void {
    const { frame, from, to, head, alpha } = bolt;
    const turn = Math.atan2(to.y - from.y, to.x - from.x);
    const run =
      (head.x - from.x) * Math.cos(turn) + (head.y - from.y) * Math.sin(turn);
    if (run <= 0) {
      image.setVisible(false);
      return;
    }
    const { start } = this;
    show(image, frame, from, alpha);
    const { width, height } = image.frame;
    image.setOrigin(start.x / width, start.y / height);
    image.setRotation(turn);
    image.setCrop(0, 0, Math.min(width, start.x + run), height);
  }

  /** Makes a bolt's image in the layer, hidden till one is painted. */
  private bolt(): GameObjects.Image {
    return layered(
      this.scene,
      this.layer,
      boltFrame(BOLT_SHAPES[0]),
      DEPTHS.bolt,
    );
  }
}

/** Makes an image of a frame of the atlas in a layer, at a depth, hidden till it is shown. */
function layered(
  scene: Scene,
  layer: GameObjects.Layer,
  frame: FrameName,
  depth: number,
): GameObjects.Image {
  const image = scene.add.image(0, 0, ATLAS, frame);
  image.setDepth(depth).setVisible(false);
  layer.add(image);
  return image;
}

/** Shows an image in a frame, at a place, so strong, setting its frame only where it changed. */
function show(
  image: GameObjects.Image,
  frame: FrameName,
  at: Point,
  alpha: number,
): void {
  if (image.frame.name !== frame) image.setFrame(frame);
  image.setPosition(at.x, at.y).setAlpha(alpha).setVisible(true);
}
