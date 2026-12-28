import type { Scene } from "phaser";

/**
 * Has a scene's game follow some fingers at once, adding the pointers it
 * lacks for them.
 *
 * The game outlives the scene, so a scene that asks after another did adds
 * none.
 */
export function followFingers({ input }: Scene, fingers: number): void {
  input.addPointer(Math.max(0, fingers - input.manager.pointersTotal));
}
