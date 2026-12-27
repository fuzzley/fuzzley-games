import type { GameObjects } from "phaser";
import type { HostedScene } from "../host";
import { type SceneRun, runBareScene } from "../testing";
import { showFrame } from "./show_frame";
import { bakeAtlas } from "./textures/bake_atlas";

let run: SceneRun<HostedScene> | null = null;

/** Returns an image in frame "a", 10 pixels square, of an atlas whose frame "b" is 6. */
async function imageInA(): Promise<GameObjects.Image> {
  run = await runBareScene();
  const { scene } = run;
  bakeAtlas(scene, "atlas", [
    { name: "a", width: 10, height: 10, draw: vi.fn() },
    { name: "b", width: 6, height: 6, draw: vi.fn() },
  ]);
  return scene.add.image(0, 0, "atlas", "a");
}

afterEach(() => {
  run?.destroy();
  run = null;
});

describe("showFrame", () => {
  it("shows an image in another frame, at its size", async () => {
    const image = await imageInA();

    showFrame(image, "b");

    expect([image.frame.name, image.width]).toEqual(["b", 6]);
  });

  it("sets nothing on an image already in the frame", async () => {
    const image = await imageInA();
    // Setting a frame puts the image back at the frame's own size.
    image.setSize(25, 25);

    showFrame(image, "a");

    expect(image.width).toBe(25);
  });
});
