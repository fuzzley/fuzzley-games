import type { HostedScene } from "@fz/phaser/host";
import { type SceneRun, runBareScene } from "@fz/phaser/testing";
import type { GameObjects } from "phaser";
import { imagesShown } from "../../testing/images_shown";
import { PartTextures } from "../textures/textures";
import { Capsules } from "./capsules";

/** A color a stroke is tinted. */
const INK = 0x336699;

/** Runs a bare scene until the test finishes, with a pool of so many capsules in it, begun at a scale. */
async function capsulesIn(most = 4): Promise<{
  readonly run: SceneRun<HostedScene>;
  readonly layer: GameObjects.Container;
  readonly capsules: Capsules;
  readonly textures: PartTextures;
}> {
  const run = await runBareScene();
  onTestFinished(() => {
    run.destroy();
  });
  const layer = run.scene.add.container();
  const textures = new PartTextures(run.scene, "part", {
    count: 4,
    pixels: 1_000_000,
  });
  const capsules = new Capsules(run.scene, layer, most);
  capsules.begin(textures, 2);
  return { run, layer, capsules, textures };
}

describe("Capsules", () => {
  it("makes its whole pool as it is made, hidden", async () => {
    const { layer, capsules } = await capsulesIn(4);

    expect({
      made: capsules.container.list.length,
      shown: imagesShown(layer),
    }).toEqual({ made: 4, shown: [] });
  });

  it("lays a stroke about the middle of its points, along them, tinted and faded", async () => {
    const { layer, capsules } = await capsulesIn();

    capsules.draw(0, 0, 0, 0, 10, 4, INK, 0.5);

    const [image] = imagesShown(layer);
    expect([
      image?.x,
      image?.y,
      image?.rotation,
      image?.tint,
      image?.alpha,
    ]).toEqual([0, 5, Math.PI / 2, INK, 0.5]);
  });

  it("stretches a stroke to its length, its round ends added, and to its thickness", async () => {
    const { layer, capsules } = await capsulesIn();

    capsules.draw(0, 0, 0, 10, 0, 4, INK, 1);
    capsules.draw(1, 0, 0, 24, 0, 4, INK, 1);
    capsules.draw(2, 0, 0, 10, 0, 8, INK, 1);

    const [short, long, thick] = imagesShown(layer);
    expect([
      (long?.scaleX ?? 0) / (short?.scaleX ?? 1),
      (thick?.scaleY ?? 0) / (short?.scaleY ?? 1),
    ]).toEqual([expect.closeTo(2), expect.closeTo(2)]);
  });

  it("draws the longest tuft at the size its capsule is painted at", async () => {
    const { layer, capsules } = await capsulesIn();

    capsules.draw(0, 0, 0, 14, 0, 7, INK, 1);

    const [image] = imagesShown(layer);
    expect([image?.scaleX, image?.scaleY]).toEqual([0.5, 0.5]);
  });

  it("hides the strokes a frame leaves undrawn", async () => {
    const { layer, capsules } = await capsulesIn();
    capsules.draw(0, 0, 0, 10, 0, 4, INK, 1);
    capsules.draw(1, 0, 0, 10, 0, 4, INK, 1);
    capsules.end(2);

    capsules.draw(0, 0, 0, 10, 0, 4, INK, 1);
    capsules.end(1);

    expect(imagesShown(layer)).toHaveLength(1);
  });

  it("hides its container whole once a frame draws no stroke", async () => {
    const { capsules } = await capsulesIn();
    capsules.draw(0, 0, 0, 10, 0, 4, INK, 1);
    capsules.end(1);

    capsules.end(0);

    expect(capsules.container.visible).toBe(false);
  });

  it("shows its capsule painted again at a new scale", async () => {
    const { layer, capsules, textures } = await capsulesIn();
    capsules.draw(0, 0, 0, 10, 0, 4, INK, 1);
    const before = imagesShown(layer)[0]?.width;
    textures.nextFrame();

    capsules.begin(textures, 4);

    expect((imagesShown(layer)[0]?.width ?? 0) / (before ?? 1)).toBeCloseTo(
      2,
      0,
    );
  });

  it("draws no stroke past its pool", async () => {
    const { capsules } = await capsulesIn(2);

    expect(() => {
      capsules.draw(2, 0, 0, 10, 0, 4, INK, 1);
    }).toThrow(RangeError);
  });

  it("can't draw before a frame is begun", async () => {
    const run = await runBareScene();
    onTestFinished(() => {
      run.destroy();
    });
    const capsules = new Capsules(run.scene, run.scene.add.container(), 4);

    expect(() => {
      capsules.draw(0, 0, 0, 10, 0, 4, INK, 1);
    }).toThrow(Error);
  });
});
