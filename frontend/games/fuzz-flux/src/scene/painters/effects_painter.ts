import { itemAt } from "@fz/core/records";
import { type Playing, Turns } from "@fz/core/turns";
import type { GameObjects, Scene } from "phaser";
import { flashAlpha } from "../../view/effects/flourishes";
import { POOLS } from "../../view/timeline/config/limits";
import { DISC } from "../disc";
import {
  type Bolt,
  type GustLineShown,
  LineEffects,
  type StreakShown,
} from "./line_effects";
import {
  type PaintContext,
  type Painter,
  acrossOf,
  downOf,
  hiddenImage,
  tintIn,
} from "./painter";
import { type Ring, RingEffects } from "./ring_effects";

/** Describes a flash, from its moment on the scene's clock, at its place in squares. */
interface Flash extends Playing {
  /** The soft disc it is drawn in, shown until it has gone. */
  readonly image: GameObjects.Image;
  /** How long it fades, in milliseconds of the scene's clock. */
  ms: number;
  /** How far it reaches, in squares. */
  radius: number;
}

/**
 * Draws the effects a move spawns, each from its moment, playing out by
 * itself, from pools as large as the timeline's limits let show at once,
 * each played in turn, so an effect still showing as the next play starts
 * plays on: rings (`RingEffects`), streaks, bolts, and wind lines
 * (`LineEffects`), and flashes of the soft disc in the effects' white.
 */
export class EffectsPainter implements Painter {
  private readonly ringEffects: RingEffects;
  private readonly lineEffects: LineEffects;
  /** The rings spreading, and those spread. */
  readonly rings: Turns<Ring>;
  /** The strokes of the rings that spread past the ladder's reach, drawn again each frame one shows. */
  readonly ringLines: GameObjects.Graphics;
  /** The dashers' streaks running, and those run. */
  readonly streaks: Turns<StreakShown>;
  /** The bolts of static flickering, and those gone. */
  readonly bolts: Turns<Bolt>;
  /** The flashes fading, and those gone. */
  readonly flashes: Turns<Flash>;
  /** The lines of wind crossing, and those crossed. */
  readonly gustLines: Turns<GustLineShown>;

  /** Makes every effect's images, hidden, in their layers. */
  constructor(
    scene: Scene,
    layers: {
      readonly rings: GameObjects.Layer;
      readonly streaks: GameObjects.Layer;
      readonly bolts: GameObjects.Layer;
      readonly flash: GameObjects.Layer;
      readonly gusts: GameObjects.Layer;
    },
  ) {
    this.ringEffects = new RingEffects(scene, layers.rings);
    this.lineEffects = new LineEffects(scene, layers);
    this.rings = this.ringEffects.rings;
    this.ringLines = this.ringEffects.ringLines;
    this.streaks = this.lineEffects.streaks;
    this.bolts = this.lineEffects.bolts;
    this.gustLines = this.lineEffects.gustLines;
    this.flashes = new Turns(POOLS.flash, () => ({
      at: Number.NEGATIVE_INFINITY,
      x: 0,
      y: 0,
      image: hiddenImage(scene, layers.flash, DISC.key),
      ms: 1,
      radius: 0,
    }));
  }

  /** Starts each effect whose moment comes in the frame, and draws every effect showing as it stands. */
  draw(context: Readonly<PaintContext>): void {
    this.start(context);
    this.ringEffects.draw(context);
    this.lineEffects.draw(context);
    this.drawFlashes(context);
  }

  /** Starts each ring, streak, bolt, flash and line of wind of the play's timeline whose moment comes in the frame. */
  private start({ play, clock }: Readonly<PaintContext>): void {
    const { effects } = play.timeline;
    for (let index = 0; index < effects.length; index++) {
      const effect = itemAt(effects, index);
      if (!clock.starts(effect.atMs)) continue;
      const at = clock.nowOf(effect.atMs);
      switch (effect.what) {
        case "ring":
          this.ringEffects.start(effect, at);
          break;
        case "streak":
          this.lineEffects.startStreak(effect, at);
          break;
        case "bolt":
          this.lineEffects.startBolt(effect, at);
          break;
        case "flash": {
          const flash = this.flashes.play(effect.at.x, effect.at.y, at);
          flash.ms = effect.ms;
          flash.radius = effect.radius;
          flash.image.setVisible(true);
          break;
        }
        case "gust-line":
          this.lineEffects.startGustLine(effect, at);
          break;
        // Fluff is the loose painter's, and a shake the camera's.
        case "fluff":
        case "shake":
          break;
      }
    }
  }

  /** Draws every flash at the frame's moment, fading, and hides each that has gone. */
  private drawFlashes({
    clock,
    metrics,
    palette,
  }: Readonly<PaintContext>): void {
    const all = this.flashes.all;
    for (let index = 0; index < all.length; index++) {
      const { image, at, ms, x, y, radius } = itemAt(all, index);
      if (!image.visible) continue;
      const done = (clock.nowMs - at) / ms;
      if (done >= 1) {
        image.setVisible(false);
        continue;
      }
      tintIn(image, palette.flare);
      image
        .setPosition(acrossOf(metrics, x), downOf(metrics, y))
        .setScale((2 * radius * metrics.square) / DISC.size)
        .setAlpha(flashAlpha(done));
    }
  }
}
