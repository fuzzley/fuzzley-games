import type { Scene } from "phaser";
import { paintCommands } from "../../paint";
import type { PaintCommand } from "../../shapes";
import { keepDrawn } from "./bake_texture";
import { drawCanvasTexture } from "./canvas_texture";

/**
 * Paints commands into the canvas texture of a key at a size, through
 * `drawCanvasTexture()`, so it uploads once, painted, and paints it again
 * whenever a lost WebGL context is restored, as `bakeTexture()` bakes one.
 */
export function paintTexture(
  scene: Scene,
  key: string,
  width: number,
  height: number,
  commands: readonly PaintCommand[],
): void {
  keepDrawn(scene, key, () => {
    drawCanvasTexture(scene, key, width, height, (context) => {
      paintCommands(context, commands);
    });
  });
}
