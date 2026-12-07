import { easeOutCubic, fadeAlpha, shareDone } from "@fz/core/math";
import { type Playing, Turns } from "@fz/core/turns";
import type { GameObjects, Scene } from "phaser";
import { type Moving, type Torus, copyOffsets } from "../../../rules/torus";
import { type Energy, energyOf } from "../../../view/art/fx/energy";
import type { BeltPalette } from "../../../view/colors/palette";
import {
  RESCUE_RING,
  type RescueRing,
  rescueRingAt,
} from "../../../view/effects/flourishes/rescue";
import {
  WAVE_RING,
  type WaveRing,
  waveRingAt,
} from "../../../view/effects/flourishes/cleared";
import {
  RING_MS,
  STILL_MARK_MS,
} from "../../../view/effects/flourishes/timing";
import { type FieldMetrics, toCanvas } from "../../../view/field/field_metrics";
import { COPY_SHARES } from "../copy_shares";
import type { PaintContext, Painter } from "../painter";
import { strokeRound } from "../rounds";

/** How many rings may show at once, sweeping out or standing still. */
const POOL = 12;

/** How opaque a ring is as it starts, and a still mark throughout. */
const RING_ALPHA = 0.9;

/** How wide a ring is drawn, in field units. */
export const RING_WIDTH = 0.25;

/** No copies past the edges, for a ring that doesn't wrap. */
const NO_COPIES: Readonly<Moving> = { x: 0, y: 0 };

/** Describes a ring: where, how far it reaches, in its color, whether it stands still, whether it wraps, and whether it is a fuzzball caught's. */
interface Ring extends Playing {
  reach: number;
  color: number;
  /** Whether it stands still at its reach, a mark where motion isn't welcome, rather than sweeping out. */
  still: boolean;
  /** Whether it is drawn past each edge it reaches across, or once, for the field's camera to cut off. */
  wraps: boolean;
  /** Whether it is a fuzzball caught's soft ring, opening as `rescue.ts` says, in the accent's energy, rather than its own reach and color. */
  soft: boolean;
}

/**
 * Draws the rings that sweep out, fading as they go, from a spent Shield, a
 * lost pod, a piece knocked off, a pickup let go or fading, a stray
 * drifting in and the pod as static steps up, and the still marks where
 * motion isn't welcome, at a dash's start and round a spent Shield, each
 * on both sides of an edge it reaches across but a stray's, which comes in
 * at the edge and is drawn once, as the stray is; a fuzzball caught's soft ring, opening from
 * where its bubble was as the view's `rescue.ts` says, its soft outside
 * and its line each a band, in the accent's energy, past each edge it
 * reaches across; and the wave's ring, which crosses the whole field from
 * where its last rock went as the view's `cleared.ts` says, once, for the
 * field's camera to cut off at its edges, its soft outside and its line
 * each a band, in the accent's energy. Every ring is filled as bands of
 * triangles, through `rounds.ts`. The scene plays all but the marks only
 * where motion is welcome.
 */
export class RingPainter implements Painter {
  /** Every ring and mark showing, drawn again each frame. */
  readonly graphics: GameObjects.Graphics;

  private readonly rings = new Turns<Ring>(POOL, () => ({
    at: -Infinity,
    x: 0,
    y: 0,
    reach: 0,
    color: 0,
    still: false,
    wraps: true,
    soft: false,
  }));
  /** How far a ring's copies past the edges are from it on the field, written each frame. */
  private readonly offsets: Moving = { x: 0, y: 0 };
  /** Where a copy's middle is on the canvas, written each frame. */
  private readonly at: Moving = { x: 0, y: 0 };
  /** The wave's ring: when it starts, where and how far it crosses to, or never. */
  private readonly waved: Playing & { reach: number } = {
    at: -Infinity,
    x: 0,
    y: 0,
    reach: 0,
  };
  /** The wave's ring as it shows, written each frame. */
  private readonly waveShown: WaveRing = { radius: 0, shown: 0 };
  /** A fuzzball caught's soft ring as it shows, written for each, each frame. */
  private readonly rescueShown: RescueRing = {
    radius: 0,
    softWidth: 0,
    shown: 0,
  };
  /** The palette the wave's ring's tones were last taken for, or null before. */
  private toned: BeltPalette | null = null;
  /** The accent's energy, the wave's ring's tones, in that palette. */
  private tones: Energy | null = null;

  constructor(scene: Scene, layer: GameObjects.Layer) {
    this.graphics = scene.add.graphics();
    layer.add(this.graphics);
  }

  /**
   * Sweeps a ring out from a place to a reach, in field units, in a color,
   * drawn past each edge it reaches across if it wraps, or once.
   */
  ring(
    x: number,
    y: number,
    reach: number,
    color: number,
    wraps: boolean,
    now: number,
  ): void {
    this.play(x, y, reach, color, false, wraps, now);
  }

  /** Opens a fuzzball caught's soft ring about where its bubble was. */
  rescue(x: number, y: number, now: number): void {
    this.play(x, y, 0, 0, false, true, now).soft = true;
  }

  /** Marks a place with a ring standing still at a reach, in field units, in a color, for `STILL_MARK_MS`. */
  mark(x: number, y: number, reach: number, color: number, now: number): void {
    this.play(x, y, reach, color, true, true, now);
  }

  /** Crosses the field with the wave's ring from a place to a reach, in field units, from a time on, in place of the last. */
  wave(x: number, y: number, reach: number, at: number): void {
    const { waved } = this;
    waved.at = at;
    waved.x = x;
    waved.y = y;
    waved.reach = reach;
  }

  /**
   * Draws each ring sweeping out, a share through its time, each mark
   * standing still and each fuzzball caught's soft ring opening, on both
   * sides of an edge it reaches across if it wraps, and the wave's ring.
   */
  draw({ field, metrics, now, palette }: Readonly<PaintContext>): void {
    const graphics = this.graphics.clear();
    for (const ring of this.rings.all) {
      if (ring.soft) {
        this.drawRescue(ring, now, field.torus, palette, metrics);
        continue;
      }
      const done = shareDone(
        ring.at,
        now,
        ring.still ? STILL_MARK_MS : RING_MS,
      );
      const reach = ring.still ? ring.reach : ring.reach * easeOutCubic(done);
      // A ring that has swept out nowhere yet is a circle of no size.
      if (done === 1 || reach === 0) continue;
      const alpha = ring.still ? RING_ALPHA : RING_ALPHA * fadeAlpha(done);
      // The band is centered on the circle, so half its width lies past it.
      const { x: across, y: down } = ring.wraps
        ? copyOffsets(
            ring.x,
            ring.y,
            reach + RING_WIDTH / 2,
            field.torus,
            this.offsets,
          )
        : NO_COPIES;
      for (const [acrossShare, downShare] of COPY_SHARES) {
        if (acrossShare === 1 && across === 0) continue;
        if (downShare === 1 && down === 0) continue;
        // Set again for each copy, so each is a band of its own.
        graphics.fillStyle(ring.color, alpha);
        this.band(
          ring.x + acrossShare * across,
          ring.y + downShare * down,
          reach,
          metrics,
        );
      }
    }
    this.drawWave(now, palette, metrics);
  }

  /** Stops every ring, the wave's too, as a new field starts. */
  start(): void {
    for (const ring of this.rings.all) ring.at = -Infinity;
    this.waved.at = -Infinity;
  }

  /**
   * Draws a fuzzball caught's soft ring as it opens at a time, its soft
   * outside under its line, on both sides of an edge it reaches across.
   */
  private drawRescue(
    ring: Readonly<Ring>,
    now: number,
    torus: Readonly<Torus>,
    palette: BeltPalette,
    metrics: FieldMetrics,
  ): void {
    const shown = rescueRingAt(now - ring.at, this.rescueShown);
    if (shown === null) return;
    const { graphics } = this;
    const { halo, body } = this.tonesFor(palette);
    const { unit, pixelRatio } = metrics;
    const radius = shown.radius * unit;
    const softWidth = Math.max(RESCUE_RING.softLeast, shown.softWidth * unit);
    const width = Math.max(RESCUE_RING.least, RESCUE_RING.width * unit);
    // Past its widest band by as far again, whatever its least pixels.
    const { x: across, y: down } = copyOffsets(
      ring.x,
      ring.y,
      shown.radius + shown.softWidth,
      torus,
      this.offsets,
    );
    for (const [acrossShare, downShare] of COPY_SHARES) {
      if (acrossShare === 1 && across === 0) continue;
      if (downShare === 1 && down === 0) continue;
      const at = toCanvas(
        metrics,
        ring.x + acrossShare * across,
        ring.y + downShare * down,
        this.at,
      );
      graphics.fillStyle(halo, RESCUE_RING.softAlpha * shown.shown);
      strokeRound(graphics, at.x, at.y, radius, softWidth, pixelRatio);
      graphics.fillStyle(body, RESCUE_RING.alpha * shown.shown);
      strokeRound(graphics, at.x, at.y, radius, width, pixelRatio);
    }
  }

  /** Draws the wave's ring as it crosses the field at a time, once, its soft outside under its line. */
  private drawWave(
    now: number,
    palette: BeltPalette,
    metrics: FieldMetrics,
  ): void {
    const { waved, graphics } = this;
    const ring = waveRingAt(now - waved.at, waved.reach, this.waveShown);
    if (ring === null) return;
    const { halo, body } = this.tonesFor(palette);
    const { unit, pixelRatio } = metrics;
    const { x, y } = toCanvas(metrics, waved.x, waved.y, this.at);
    const radius = ring.radius * unit;
    graphics.fillStyle(halo, WAVE_RING.softAlpha * ring.shown);
    strokeRound(
      graphics,
      x,
      y,
      Math.max(0, radius - WAVE_RING.softIn * unit),
      WAVE_RING.softWidth * unit,
      pixelRatio,
    );
    graphics.fillStyle(body, WAVE_RING.alpha * ring.shown);
    strokeRound(
      graphics,
      x,
      y,
      radius,
      Math.max(WAVE_RING.least, WAVE_RING.width * unit),
      pixelRatio,
    );
  }

  /** Returns the accent's energy in a palette, taken again only for a new palette. */
  private tonesFor(palette: BeltPalette): Energy {
    if (this.tones === null || palette !== this.toned) {
      this.toned = palette;
      this.tones = energyOf(palette.accent, palette);
    }
    return this.tones;
  }

  /** Plays a ring, sweeping out or standing still, in the next record of the pool, and returns it. */
  private play(
    x: number,
    y: number,
    reach: number,
    color: number,
    still: boolean,
    wraps: boolean,
    now: number,
  ): Ring {
    const ring = this.rings.play(x, y, now);
    ring.reach = reach;
    ring.color = color;
    ring.still = still;
    ring.wraps = wraps;
    ring.soft = false;
    return ring;
  }

  /**
   * Fills one of a ring's copies about a place on the field, out to a reach,
   * in field units, as a band {@link RING_WIDTH} wide, in the fill style set.
   */
  private band(
    x: number,
    y: number,
    reach: number,
    metrics: FieldMetrics,
  ): void {
    const { unit, pixelRatio } = metrics;
    const at = toCanvas(metrics, x, y, this.at);
    strokeRound(
      this.graphics,
      at.x,
      at.y,
      reach * unit,
      RING_WIDTH * unit,
      pixelRatio,
    );
  }
}
