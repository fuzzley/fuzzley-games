import type { Shift } from "@fz/core/motion";
import type { Cameras } from "phaser";

/** Describes a part of a camera a shake moves: where it stands, and how it is put elsewhere, in device pixels. */
export interface CameraPart {
  /** Returns where the part stands across. */
  readonly xOf: (camera: Cameras.Scene2D.Camera) => number;
  /** Returns where the part stands down. */
  readonly yOf: (camera: Cameras.Scene2D.Camera) => number;
  /** Puts the part at a place. */
  readonly put: (camera: Cameras.Scene2D.Camera, x: number, y: number) => void;
}

/** A camera's scroll, which a shake moves so that what it shows shakes inside its viewport. */
export const CAMERA_SCROLL: CameraPart = {
  xOf: (camera) => camera.scrollX,
  yOf: (camera) => camera.scrollY,
  put: (camera, x, y) => {
    camera.setScroll(x, y);
  },
};

/** A camera's viewport, which a shake moves on the canvas with all it shows, cut off at its edges as it was at rest. */
export const CAMERA_VIEWPORT: CameraPart = {
  xOf: (camera) => camera.x,
  yOf: (camera) => camera.y,
  put: (camera, x, y) => {
    camera.setPosition(x, y);
  },
};

/**
 * Moves a part of a scene's camera from where it rests as a shake has it, by
 * whole device pixels from a rest in whole device pixels, so what it shows
 * stays sharp, writing the part only where that moved it.
 *
 * It takes the part to stand where it last put it, so whatever else moves
 * the part rests it again with `rest()`, or a shake may leave it there.
 */
export class CameraShake {
  /** Where the part rests across, in device pixels. */
  private restX: number;
  /** Where the part rests down, in device pixels. */
  private restY: number;
  /** Where the part was last put across, in device pixels. */
  private x: number;
  /** Where the part was last put down, in device pixels. */
  private y: number;

  /** Makes a shake of a part of a camera, which rests where it stands, in whole device pixels, until `rest()` moves it. */
  constructor(
    private readonly camera: Cameras.Scene2D.Camera,
    private readonly part: CameraPart,
  ) {
    this.restX = part.xOf(camera);
    this.restY = part.yOf(camera);
    this.x = this.restX;
    this.y = this.restY;
  }

  /** Rests the part at a place, in whole device pixels, and puts it there. */
  rest(x: number, y: number): void {
    this.restX = x;
    this.restY = y;
    this.put(x, y);
  }

  /**
   * Puts the part a shake's shift, in device pixels, against it from where
   * it rests, by the whole device pixels nearest, where that moved it: a
   * shift of none puts it back at rest.
   */
  shake(shift: Readonly<Shift>): void {
    const x = this.restX - Math.round(shift.x);
    const y = this.restY - Math.round(shift.y);
    if (x === this.x && y === this.y) return;
    this.put(x, y);
  }

  /** Puts the part at a place, in device pixels. */
  private put(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.part.put(this.camera, x, y);
  }
}
