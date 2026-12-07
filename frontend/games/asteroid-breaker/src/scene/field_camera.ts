import type { Cameras } from "phaser";
import type { Moving } from "../rules/torus";
import {
  type Jolt,
  type Jolts,
  cameraShift,
} from "../view/effects/flourishes/flourish";
import type { FieldMetrics } from "../view/field/field_metrics";
import type { PaintContext, Painter } from "./painters/painter";

/**
 * Points the field's camera at the field, fills it with the field's color,
 * and scrolls it from where it rests as the field kicks and shakes, the one
 * place its scroll is written.
 *
 * Its viewport is the field's rectangle, so whatever lies past an edge is
 * cut off there, and it shows the canvas's own pixels, so a place on the
 * canvas is the same in its world.
 */
export class FieldCamera implements Painter {
  /** What last jolted the field. */
  private readonly jolts: Jolts = {
    kick: { at: -Infinity, wayX: 0, wayY: 0 },
    shake: { at: -Infinity, wayX: 0, wayY: 0, holdMs: 0 },
  };
  /** How far the camera is scrolled from where it rests, written each frame. */
  private readonly shift: Moving = { x: 0, y: 0 };
  /** The color it last filled the field with, or null before it first drew. */
  private filled: number | null = null;

  constructor(private readonly camera: Cameras.Scene2D.Camera) {}

  /** Lays the camera over the field as it lies on the canvas. */
  fit(metrics: FieldMetrics): void {
    const { x, y, width, height } = metrics;
    this.camera.setViewport(x, y, width, height);
    this.scrollOver(metrics);
  }

  /** Kicks the field the way a blow came, a share along each axis. */
  kick(wayX: number, wayY: number, now: number): void {
    joltAt(this.jolts.kick, wayX, wayY, now);
  }

  /**
   * Shakes the field along the way a blow came, a share along each axis,
   * once it has held still for so long, in milliseconds.
   */
  shake(wayX: number, wayY: number, holdMs: number, now: number): void {
    joltAt(this.jolts.shake, wayX, wayY, now);
    this.jolts.shake.holdMs = holdMs;
  }

  /**
   * Fills the field with the palette's color, under all that is drawn on it,
   * whenever it changes, and scrolls the camera from where it rests by the
   * field's kick and its shake at the scene's time.
   */
  draw({
    metrics,
    palette,
    now,
  }: Readonly<Pick<PaintContext, "metrics" | "palette" | "now">>): void {
    if (palette.field !== this.filled) {
      this.filled = palette.field;
      this.camera.setBackgroundColor(palette.field);
    }
    cameraShift(this.jolts, now, metrics.pixelRatio, this.shift);
    this.scrollOver(metrics);
  }

  /** Rests the field, as a new field starts. */
  start(): void {
    this.jolts.kick.at = -Infinity;
    this.jolts.shake.at = -Infinity;
  }

  /** Scrolls the camera to the field's corner on the canvas, shifted as last worked out. */
  private scrollOver(metrics: FieldMetrics): void {
    this.camera.setScroll(metrics.x + this.shift.x, metrics.y + this.shift.y);
  }
}

/** Writes a blow into a jolt: when, and the way it came. */
function joltAt(jolt: Jolt, wayX: number, wayY: number, now: number): void {
  jolt.at = now;
  jolt.wayX = wayX;
  jolt.wayY = wayY;
}
