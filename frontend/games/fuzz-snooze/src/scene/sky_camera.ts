import type { Shift } from "@fz/core/motion";
import type { CellFit, Viewport } from "@fz/phaser/layout";
import { CAMERA_VIEWPORT, CameraShake } from "@fz/phaser/scene";
import type { Cameras } from "phaser";

/**
 * Shows the sky as it lies on the canvas, cut off along the top of its edge,
 * over which a flock comes in and a woken sleeper floats off, and shakes it
 * whole, its edge with it.
 *
 * It cuts off nothing at the sides or the foot, so the fur of a fuzzball
 * beside a wall or asleep on the rug hangs a little over the edge.
 */
export class SkyCamera {
  private readonly shaking: CameraShake;

  constructor(private readonly camera: Cameras.Scene2D.Camera) {
    this.shaking = new CameraShake(camera, CAMERA_VIEWPORT);
  }

  /** Looks at the canvas from the top of the sky's edge down, a place on the canvas the same in what it shows. */
  fit({ y, frame }: CellFit, { width, height }: Viewport): void {
    const top = y - frame;
    this.camera.setSize(width, height - top).setScroll(0, top);
    this.shaking.rest(0, top);
  }

  /** Shows the sky as far from where it lies as a frame's shift has it. */
  shake(shift: Readonly<Shift>): void {
    this.shaking.shake(shift);
  }
}
