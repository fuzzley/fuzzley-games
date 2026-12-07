import { canvasTexture, runScene } from "@fz/phaser/testing";
import { CANVAS } from "phaser";
import { FakeShell, startStage } from "../../testing/scene_shell";
import { STAGE_LAYERS } from "../../view/stage/stage_layers";
import { makeHouseOfLoomScene } from "../house_of_loom_scene";

/** A canvas wider than it is tall, the stage a square in its middle, at 2 device pixels a CSS pixel. */
const WIDE = { width: 600, height: 400, pixelRatio: 2 } as const;

describe("StageClip", () => {
  it("shows the stage's square alone through the main camera, where it lies on the canvas", async () => {
    const { scene } = await startStage(undefined, WIDE);

    const { main } = scene.cameras;
    expect([
      main.x,
      main.y,
      main.width,
      main.height,
      main.scrollX,
      main.scrollY,
    ]).toEqual([200, 0, 800, 800, 200, 0]);
  });

  it("shows a thing in the air over the whole canvas, and nothing else", async () => {
    const { scene } = await startStage(undefined, WIDE);

    const { over } = scene.clip;
    expect({
      size: [over.x, over.y, over.width, over.height],
      shows: STAGE_LAYERS.filter((layer) =>
        scene.layers[layer].willRender(over),
      ),
      hides: STAGE_LAYERS.filter(
        (layer) => !scene.layers[layer].willRender(scene.cameras.main),
      ),
    }).toEqual({
      size: [0, 0, 1200, 800],
      shows: ["flying"],
      hides: ["flying"],
    });
  });

  it("masks the stage's corners at a CSS pixel to its pixel, counted among the stage's textures", async () => {
    const { scene } = await startStage(undefined, WIDE);

    const mask = canvasTexture(scene, `${scene.key}:clip`);
    expect({
      size: [mask.width, mask.height],
      counted: scene.partTextures.pixels >= 400 * 400,
    }).toEqual({ size: [400, 400], counted: true });
  });

  it("fits again once the stage is laid out anew", async () => {
    const stage = await startStage(undefined, WIDE);

    stage.shell.canvas = { width: 300, height: 400, pixelRatio: 1 };
    stage.run.advance(16);

    const { main } = stage.scene.cameras;
    expect([main.x, main.y, main.width, main.height]).toEqual([
      0, 50, 300, 300,
    ]);
  });

  it("clips to the stage's square on the Canvas renderer without throwing", async () => {
    const shell = new FakeShell();
    shell.canvas = WIDE;
    const run = await runScene(makeHouseOfLoomScene(shell), {
      width: Math.round(WIDE.width * WIDE.pixelRatio),
      height: Math.round(WIDE.height * WIDE.pixelRatio),
      config: { type: CANVAS },
    });
    onTestFinished(() => {
      run.destroy();
    });

    run.advance(16);

    const { main } = run.scene.cameras;
    expect({
      renderer: run.game.renderer.type,
      viewport: [
        main.x,
        main.y,
        main.width,
        main.height,
        main.scrollX,
        main.scrollY,
      ],
      over: [run.scene.clip.over.width, run.scene.clip.over.height],
    }).toEqual({
      renderer: CANVAS,
      viewport: [200, 0, 800, 800, 200, 0],
      over: [1200, 800],
    });
  });
});
