// Directional line-effect rendering: draws pooled dasher streaks, frizzball
// static bolts, and wind gust lines using reusable per-frame scratch records.

import { itemAt } from "@fz/core/records";
import { type Playing, Turns } from "@fz/core/turns";
import type { GameObjects, Scene } from "phaser";
import { BOLT_LENGTH, STREAK_HEAD } from "../../view/art/effects/fluff";
import { FRAMES } from "../../view/art/frame_names";
import {
  type Streak,
  type StreakRun,
  boltAlpha,
  boltFlipped,
  inkOf,
  streakAt,
} from "../../view/effects/flourishes";
import {
  type GustLine,
  type GustLineRun,
  LONGEST_GUST_LINE,
  gustLineAt,
} from "../../view/effects/gust_line";
import { POOLS } from "../../view/timeline/config/limits";
import type { Effect } from "../../view/timeline/timeline";
import { ATLAS } from "../atlas";
import {
  type PaintContext,
  acrossOf,
  downOf,
  hiddenImage,
  shownScale,
  tintIn,
} from "./painter";

/** Describes a dasher's streak running, from its moment on the scene's clock. */
export interface StreakShown extends Playing {
  /** The streak's frame, shown from where it sets out until it has run its course. */
  readonly image: GameObjects.Image;
  /** The streak as the timeline spawned it, or null before one first runs. */
  streak: Streak | null;
}

/** Describes a bolt of static, from its moment on the scene's clock, from its place in squares. */
export interface Bolt extends Playing {
  /** The bolt's frame, shown until it has gone. */
  readonly image: GameObjects.Image;
  /** How long it flickers, in milliseconds of the scene's clock. */
  ms: number;
  /** Where it strikes, in squares. */
  toX: number;
  toY: number;
}

/** Describes a line of wind crossing, from its moment on the scene's clock. */
export interface GustLineShown extends Playing {
  /** The line's frame, shown until it has crossed. */
  readonly image: GameObjects.Image;
  /** The line as the timeline spawned it, or null before one first crosses. */
  line: GustLine | null;
}

/** Describes a bolt effect spawned by a timeline. */
export type BoltEffect = Extract<Effect, { readonly what: "bolt" }>;

/**
 * Draws pooled directional line effects—dasher streaks, static bolts, and
 * crossing wind lines—cropping streaks and gusts at the board clip edge.
 */
export class LineEffects {
  /** The dashers' streaks running, and those run. */
  readonly streaks: Turns<StreakShown>;
  /** The bolts of static flickering, and those gone. */
  readonly bolts: Turns<Bolt>;
  /** The lines of wind crossing, and those crossed. */
  readonly gustLines: Turns<GustLineShown>;
  /** Where the streak being drawn has run, written for each. */
  private readonly run: StreakRun = {
    x: 0,
    y: 0,
    angle: 0,
    behind: 0,
    ahead: 0,
  };
  /** Where the line of wind being drawn has crossed to, written for each. */
  private readonly crossed: GustLineRun = {
    x: 0,
    y: 0,
    angle: 0,
    length: 0,
    shown: 0,
    alpha: 0,
  };

  /** Makes every streak, bolt, and gust-line image, hidden, in its layer. */
  constructor(
    scene: Scene,
    layers: {
      readonly streaks: GameObjects.Layer;
      readonly bolts: GameObjects.Layer;
      readonly gusts: GameObjects.Layer;
    },
  ) {
    const unplayed = { at: Number.NEGATIVE_INFINITY, x: 0, y: 0 };
    this.streaks = new Turns(POOLS.streak, () => ({
      ...unplayed,
      image: hiddenImage(scene, layers.streaks, ATLAS, FRAMES.streak),
      streak: null,
    }));
    this.bolts = new Turns(POOLS.bolt, () => ({
      ...unplayed,
      image: hiddenImage(scene, layers.bolts, ATLAS, FRAMES.bolt),
      ms: 1,
      toX: 0,
      toY: 0,
    }));
    this.gustLines = new Turns(POOLS["gust-line"], () => ({
      ...unplayed,
      image: hiddenImage(scene, layers.gusts, ATLAS, FRAMES.gustLine),
      line: null,
    }));
  }

  /** Starts a dasher streak at the given scene-clock timestamp. */
  startStreak(effect: Streak, at: number): void {
    const shown = this.streaks.play(effect.from.x, effect.from.y, at);
    shown.streak = effect;
    shown.image.setVisible(true);
  }

  /** Starts a frizzball static bolt at the given scene-clock timestamp. */
  startBolt(effect: BoltEffect, at: number): void {
    const bolt = this.bolts.play(effect.from.x, effect.from.y, at);
    bolt.ms = effect.ms;
    bolt.toX = effect.to.x;
    bolt.toY = effect.to.y;
    bolt.image.setVisible(true);
  }

  /** Starts a wind gust line at the given scene-clock timestamp. */
  startGustLine(effect: GustLine, at: number): void {
    const shown = this.gustLines.play(effect.at.x, effect.at.y, at);
    shown.line = effect;
    shown.image.setVisible(true);
  }

  /** Draws all active streaks, bolts, and gust lines for the current frame. */
  draw(context: Readonly<PaintContext>): void {
    this.drawStreaks(context);
    this.drawBolts(context);
    this.drawGustLines(context);
  }

  /**
   * Draws every dasher's streak running at the frame's moment, its frame
   * set behind its head on its line and cropped to the part of it that
   * shows, and hides each that has run its course.
   */
  private drawStreaks(context: Readonly<PaintContext>): void {
    const { play, clock, metrics, baked, palette } = context;
    const { run } = this;
    const scale = shownScale(context);
    const all = this.streaks.all;
    for (let index = 0; index < all.length; index++) {
      const { image, streak, at } = itemAt(all, index);
      if (!image.visible || streak === null) continue;
      const done = (clock.nowMs - at) / streak.ms;
      if (done >= 1) {
        image.setVisible(false);
        continue;
      }
      streakAt(streak, done, play.grid, run);
      const half = image.frame.width / 2;
      const head = half + STREAK_HEAD * baked.unit;
      const from = Math.max(0, head - run.behind * baked.unit);
      const to = Math.min(image.frame.width, head + run.ahead * baked.unit);
      if (to <= from) {
        image.setAlpha(0);
        continue;
      }
      tintIn(image, inkOf(streak.ink, palette));
      const back = STREAK_HEAD * metrics.square;
      image
        .setPosition(
          acrossOf(metrics, run.x) - Math.cos(run.angle) * back,
          downOf(metrics, run.y) - Math.sin(run.angle) * back,
        )
        .setRotation(run.angle)
        .setScale(scale)
        .setCrop(from, 0, to - from, image.frame.height)
        .setAlpha(1);
    }
  }

  /** Draws every bolt of static at the frame's moment, from its frizzball to what it strikes, fading as it flickers, and hides each that has gone. */
  private drawBolts(context: Readonly<PaintContext>): void {
    const { clock, metrics } = context;
    const scale = shownScale(context);
    const all = this.bolts.all;
    for (let index = 0; index < all.length; index++) {
      const { image, at, ms, x, y, toX, toY } = itemAt(all, index);
      if (!image.visible) continue;
      const since = clock.nowMs - at;
      const done = since / ms;
      if (done >= 1) {
        image.setVisible(false);
        continue;
      }
      const along = Math.hypot(toX - x, toY - y);
      image
        .setPosition(
          acrossOf(metrics, (x + toX) / 2),
          downOf(metrics, (y + toY) / 2),
        )
        .setRotation(Math.atan2(toY - y, toX - x))
        .setScale(
          (scale * along) / BOLT_LENGTH,
          boltFlipped(since) ? -scale : scale,
        )
        .setAlpha(boltAlpha(done));
    }
  }

  /**
   * Draws every line of wind at the frame's moment, as far on, as long and
   * as faded as it is through its crossing, cut off where it runs past the
   * clip beyond the board's edge, and hides each that has crossed.
   */
  private drawGustLines(context: Readonly<PaintContext>): void {
    const { play, clock, metrics, baked } = context;
    const { crossed } = this;
    const scale = shownScale(context);
    const all = this.gustLines.all;
    for (let index = 0; index < all.length; index++) {
      const { image, line, at } = itemAt(all, index);
      if (!image.visible || line === null) continue;
      const done = (clock.nowMs - at) / line.ms;
      if (done >= 1) {
        image.setVisible(false);
        continue;
      }
      gustLineAt(line, done, play.grid, crossed);
      if (crossed.shown === 0) {
        image.setAlpha(0);
        continue;
      }
      if (crossed.shown < 1) {
        // The frame draws the line at its longest about its middle, and the
        // scale shortens all of it alike, so a share of it is a share of
        // that, from its near end.
        const to =
          image.frame.width / 2 +
          (crossed.shown - 0.5) * LONGEST_GUST_LINE * baked.unit;
        image.setCrop(0, 0, to, image.frame.height);
      } else if (image.isCropped) {
        image.setCrop();
      }
      image
        .setPosition(acrossOf(metrics, crossed.x), downOf(metrics, crossed.y))
        .setRotation(crossed.angle)
        .setScale((scale * crossed.length) / LONGEST_GUST_LINE, scale)
        .setAlpha(crossed.alpha);
    }
  }
}
