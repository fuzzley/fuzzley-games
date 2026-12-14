// A wall game's camera, framed on its field and shaken as a level is lost.

import { fadeAlpha } from "@fz/core/math";
import { type Shift, shakeOf } from "@fz/core/motion";
import { CAMERA_VIEWPORT, CameraShake } from "@fz/phaser/scene";
import type { Cameras } from "phaser";
import {
  type FieldMetrics,
  type FieldShape,
  frameBounds,
} from "../view/field_metrics";
import { SHAKE_CSS_PX, SHAKE_MS } from "../view/timing";
import type { PaintContext, Painter } from "./painter";

/**
 * Frames a scene's camera on a wall game's field, and moves it as a lost
 * level's shake has the field, the one place its viewport is written.
 *
 * Its viewport is the frame's outer edge, so nothing drawn shows past the
 * frame, and it shows the canvas's own pixels, so a place on the canvas is
 * the same in its world. A shake moves the viewport, so the field and its
 * frame shake whole together.
 */
export class FieldCamera implements Painter<PaintContext<unknown>> {
  /** The viewport, shaken from where it rests on the canvas: the frame's outer edge, in device pixels. */
  private readonly viewport: CameraShake;
  /** When the level was lost, in the scene's time. */
  private shakenAt = Number.NEGATIVE_INFINITY;
  /** Whether the field is shaken from where it rests. */
  private shaken = false;
  /** How far the shake moves the field, written each frame it shakes. */
  private readonly shift: Shift = { x: 0, y: 0 };

  constructor(private readonly camera: Cameras.Scene2D.Camera) {
    this.viewport = new CameraShake(camera, CAMERA_VIEWPORT);
  }

  /** Frames the camera on the field as it is laid out in a shape, at rest. */
  fit(metrics: FieldMetrics, shape: FieldShape): void {
    const rest = frameBounds(metrics, shape);
    this.camera
      .setViewport(rest.x, rest.y, rest.width, rest.height)
      .setScroll(rest.x, rest.y);
    this.viewport.rest(rest.x, rest.y);
  }

  /** Shakes the field, from a time. */
  shake(now: number): void {
    this.shakenAt = now;
    this.shaken = true;
  }

  /**
   * Moves the viewport, and the field framed in it, as a lost level's shake
   * has the field at the scene's time, by whole device pixels, so the frame
   * stays whole, and back to rest once it is over.
   */
  draw({
    now,
    metrics,
  }: Readonly<Pick<PaintContext<unknown>, "now" | "metrics">>): void {
    if (!this.shaken) return;
    const since = now - this.shakenAt;
    this.viewport.shake(
      shakeOf(
        since,
        SHAKE_MS,
        SHAKE_CSS_PX * metrics.pixelRatio,
        fadeAlpha,
        this.shift,
      ),
    );
    if (since >= SHAKE_MS) this.shaken = false;
  }
}
