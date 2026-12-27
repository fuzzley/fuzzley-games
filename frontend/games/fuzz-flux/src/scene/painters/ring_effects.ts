// Spreading-ring effect rendering: draws rings on the atlas rung ladder as
// pooled images and strokes wider rings onto a single Graphics object each
// frame.

import { itemAt } from "@fz/core/records";
import { type Playing, Turns } from "@fz/core/turns";
import { showFrame } from "@fz/phaser/scene";
import type { GameObjects, Scene } from "phaser";
import {
  onLadder,
  ringRung,
  rungRadius,
} from "../../view/art/effects/ring_ladder";
import { FRAMES, RING_RUNGS } from "../../view/art/frame_names";
import {
  inkOf,
  ringAlpha,
  ringLine,
  ringRadius,
} from "../../view/effects/flourishes";
import { POOLS } from "../../view/timeline/config/limits";
import type { Effect, Ink } from "../../view/timeline/timeline";
import { ATLAS } from "../atlas";
import {
  type PaintContext,
  acrossOf,
  downOf,
  hiddenImage,
  shownScale,
  tintIn,
} from "./painter";

/** The names of the ladder's frames of the ring, by their rungs. */
const RUNG_FRAMES = RING_RUNGS.map((rung) => FRAMES.ring(rung));

/** Describes a ring spreading, from its moment on the scene's clock, from its place in squares. */
export interface Ring extends Playing {
  /** The ring's frame, shown until it has spread, for a ring on the ladder. */
  readonly image: GameObjects.Image;
  /** How long it takes to spread, in milliseconds of the scene's clock. */
  ms: number;
  /** How far across it spreads to, in squares. */
  radius: number;
  /** The ink it is stroked in. */
  ink: Ink;
}

/** Describes a ring effect spawned by a timeline. */
export type RingEffect = Extract<Effect, { readonly what: "ring" }>;

/** Shows a ring on the ladder in its rung's frame for a share through its spreading, scaled to as far as it has spread, in its ink and as faded as it is. */
function showRung(
  { image, x, y, radius, ink }: Readonly<Ring>,
  done: number,
  context: Readonly<PaintContext>,
): void {
  const { metrics, baked, palette } = context;
  const rung = ringRung(done, radius);
  const frame = itemAt(RUNG_FRAMES, rung);
  showFrame(image, frame);
  tintIn(image, inkOf(ink, palette));
  image
    .setPosition(acrossOf(metrics, x), downOf(metrics, y))
    .setScale(
      (shownScale(context) * ringRadius(done, radius)) /
        rungRadius(rung, baked),
    )
    .setAlpha(ringAlpha(done));
}

/**
 * Draws spreading rings from a fixed pool of ladder-rung images and a single
 * `Graphics` stroke layer for wide rings that spread past the ladder's reach.
 */
export class RingEffects {
  /** The rings spreading, and those spread. */
  readonly rings: Turns<Ring>;
  /** The strokes of the rings that spread past the ladder's reach, drawn again each frame one shows. */
  readonly ringLines: GameObjects.Graphics;
  /** Whether the frame before stroked a ring, which this one clears. */
  private ringsStroked = false;

  /** Makes every ring's image, hidden, and the shared wide-ring `Graphics` in the rings layer. */
  constructor(scene: Scene, layer: GameObjects.Layer) {
    this.rings = new Turns(POOLS.ring, () => ({
      at: Number.NEGATIVE_INFINITY,
      x: 0,
      y: 0,
      image: hiddenImage(scene, layer, ATLAS, itemAt(RUNG_FRAMES, 0)),
      ms: 1,
      radius: 0,
      ink: "white",
    }));
    this.ringLines = scene.add.graphics();
    layer.add(this.ringLines);
  }

  /** Starts a spreading ring at the given scene-clock timestamp. */
  start(effect: RingEffect, at: number): void {
    const ring = this.rings.play(effect.at.x, effect.at.y, at);
    ring.ms = effect.ms;
    ring.radius = effect.radius;
    ring.ink = effect.ink;
    ring.image.setVisible(onLadder(effect.radius));
  }

  /** Draws every ring spreading at the frame's moment, hiding each on the ladder that has spread, and clearing the strokes of the frame before. */
  draw(context: Readonly<PaintContext>): void {
    const all = this.rings.all;
    let stroked = false;
    for (let index = 0; index < all.length; index++) {
      const ring = itemAt(all, index);
      const done = (context.clock.nowMs - ring.at) / ring.ms;
      if (done >= 1) {
        if (ring.image.visible) ring.image.setVisible(false);
        continue;
      }
      if (ring.image.visible) {
        showRung(ring, done, context);
        continue;
      }
      if (!stroked) {
        this.ringLines.clear();
        stroked = true;
      }
      this.strokeRing(ring, done, context);
    }
    if (!stroked && this.ringsStroked) this.ringLines.clear();
    this.ringsStroked = stroked;
  }

  /** Strokes a ring past the ladder's reach, as far spread, as thin and as faded as it is a share through its spreading. */
  private strokeRing(
    ring: Readonly<Ring>,
    done: number,
    { metrics, palette }: Readonly<PaintContext>,
  ): void {
    this.ringLines
      .lineStyle(
        ringLine(done) * metrics.square,
        inkOf(ring.ink, palette),
        ringAlpha(done),
      )
      .strokeCircle(
        acrossOf(metrics, ring.x),
        downOf(metrics, ring.y),
        ringRadius(done, ring.radius) * metrics.square,
      );
  }
}
