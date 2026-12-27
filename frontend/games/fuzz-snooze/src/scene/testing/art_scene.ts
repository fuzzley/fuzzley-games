import { BakedAtlas } from "@fz/phaser/scene";
import { runBareScene } from "@fz/phaser/testing";
import type { GameObjects, Scene } from "phaser";
import { LIGHT } from "../../testing/fake_shell";
import { SKY_ATLAS } from "../atlas";

/** Describes a scene that holds the art alone, for a painter to draw in. */
export interface ArtScene {
  readonly scene: Scene;
  /** An empty layer of it. */
  readonly layer: GameObjects.Layer;
}

/** Runs a scene of nothing but the art, baked in a light palette at a width of so many device pixels, till the test finishes. */
export async function runArtScene(width = 20): Promise<ArtScene> {
  const run = await runBareScene();
  onTestFinished(() => {
    run.destroy();
  });
  const { scene } = run;
  new BakedAtlas(scene, SKY_ATLAS, LIGHT, { unit: width, pixelRatio: 1 });
  return { scene, layer: scene.add.layer() };
}
