import type { Shift } from "@fz/core/motion";
import { CAMERA_SCROLL, CameraShake } from "@fz/phaser/scene";
import type { Cameras } from "phaser";
import type { PaintContext, Painter } from "./painter";

/**
 * Shakes the board as the play's timeline has it at the frame's moment, by
 * scrolling the camera against it, so all it draws shakes whole together,
 * by whole device pixels, so the board stays sharp, and the one place the
 * camera's scroll is written.
 */
export class BoardShake implements Painter {
  /** The camera's scroll, shaken. */
  private readonly scroll: CameraShake;
  /** How far the board is shaken at the frame's moment, in device pixels, written each frame. */
  private readonly shift: Shift = { x: 0, y: 0 };

  constructor(camera: Cameras.Scene2D.Camera) {
    this.scroll = new CameraShake(camera, CAMERA_SCROLL);
  }

  /** Scrolls the camera as far as the board is shaken at the frame's moment, where that moved it. */
  draw({ frame, pixelRatio }: Readonly<PaintContext>): void {
    this.shift.x = frame.board.shake.x * pixelRatio;
    this.shift.y = frame.board.shake.y * pixelRatio;
    this.scroll.shake(this.shift);
  }
}
