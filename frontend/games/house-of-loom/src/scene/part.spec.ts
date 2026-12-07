import { type SceneRun, runBareScene } from "@fz/phaser/testing";
import type { HostedScene } from "@fz/phaser/host";
import { circle } from "@fz/phaser/shapes";
import { poseRecord } from "../view/stage/poses";
import { Part } from "./part";
import { PartTextures } from "./textures/textures";

/** A palette, which the cache tells from another by itself alone. */
const PALETTE = {};

/** Runs a bare scene until the test finishes, with a part in it and a cache of textures that holds so many. */
async function partIn(count = 4): Promise<{
  readonly run: SceneRun<HostedScene>;
  readonly part: Part;
  readonly textures: PartTextures;
}> {
  const run = await runBareScene();
  onTestFinished(() => {
    run.destroy();
  });
  return {
    run,
    part: new Part(run.scene, run.scene.add.container()),
    textures: new PartTextures(run.scene, "part", {
      count,
      pixels: 1_000_000,
    }),
  };
}

/** Paints a disc of a radius about the origin into a part, at a scale. */
function paintDisc(part: Part, textures: PartTextures, scale: number): void {
  const what = {};
  part.paintedAs(
    textures.paint("disc", PALETTE, scale, () => [
      circle({ x: 0, y: 0 }, 10, { color: 0x112233 }),
    ]),
    what,
    PALETTE,
    scale,
  );
}

describe("Part", () => {
  it("is hidden until it shows", async () => {
    const { part } = await partIn();

    expect(part.image.visible).toBe(false);
  });

  it("shows a point of its painting where its pose lays it, at the pose's scale, its texture's padding about it", async () => {
    const { part, textures } = await partIn();
    paintDisc(part, textures, 2);

    part.show(5, 0, { ...poseRecord(), x: 30, y: 40, scaleX: 3, scaleY: 3 });

    expect({
      at: [part.image.x, part.image.y],
      origin: [part.image.originX, part.image.originY],
      scale: part.image.scaleX,
      visible: part.image.visible,
    }).toEqual({
      at: [30, 40],
      origin: [(2 + 30) / 44, 0.5],
      scale: 1.5,
      visible: true,
    });
  });

  it("needs painting for something else, in another palette or at another scale", async () => {
    const { part, textures } = await partIn();
    const what = {};
    const painted = textures.paint("disc", PALETTE, 1, () => []);
    part.paintedAs(painted, what, PALETTE, 1);

    expect([
      part.needs(what, PALETTE, 1, textures),
      part.needs({}, PALETTE, 1, textures),
      part.needs(what, PALETTE, 2, textures),
      part.needs(what, {}, 1, textures),
    ]).toEqual([false, true, true, true]);
  });

  it("needs painting again once the cache has let go of its painting", async () => {
    const { part, textures } = await partIn(1);
    const what = {};
    part.paintedAs(
      textures.paint("disc", PALETTE, 1, () => []),
      what,
      PALETTE,
      1,
    );
    textures.nextFrame();
    textures.paint("another", PALETTE, 1, () => []);

    expect(part.needs(what, PALETTE, 1, textures)).toBe(true);
  });

  it("can't show before it is painted", async () => {
    const { part } = await partIn();

    expect(() => {
      part.show(0, 0, poseRecord());
    }).toThrow(Error);
  });
});
