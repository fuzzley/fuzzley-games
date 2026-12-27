import { type Shift, shakeOf } from "@fz/core/motion";
import type { CellFit } from "@fz/phaser/layout";
import type { Moment } from "../life/moment";

/** How many times over a shake halves before it is still, by when it moves the sky less than a pixel. */
const HALVINGS = 5;

/** Writes how far the sky is shaken since a jolt into a frame's shift, in device pixels, halving again and again until it is still. */
export function shake(
  into: Shift,
  { cell }: CellFit,
  joltedAt: number,
  { playMs, feel }: Moment,
): void {
  shakeOf(
    playMs - joltedAt,
    HALVINGS * feel.shakeHalvesMs,
    feel.shake * cell,
    halved,
    into,
  );
}

/** Returns what is left of a shake, a share through its time. */
function halved(done: number): number {
  return 2 ** (-HALVINGS * done);
}
