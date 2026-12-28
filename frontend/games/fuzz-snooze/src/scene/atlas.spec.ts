import { recordOf } from "@fz/core/records";
import { pixelRatioOf } from "@fz/phaser/scene";
import { watchUploads } from "@fz/phaser/testing";
import type { Scene } from "phaser";
import { SLEEPER_KINDS } from "../rules/flocks/kinds";
import { DARK, type Sky, startSky } from "../testing/fake_shell";
import { atlasFrames } from "../view/art/frames";
import { PICTURE_FRAMES } from "../view/art/pictures";
import { layoutOf } from "../view/board/layout";
import { ATLAS } from "./atlas";

/** Returns how wide the atlas holds the rug, which the art draws the sky's 9 widths across. */
function bakedRugWidth(scene: Scene): number {
  return scene.textures.getFrame(ATLAS, "rug").width;
}

/** Returns a count of the atlas's bakes from now on, each uploading its canvas once. */
function countBakes(scene: Scene): () => number {
  const atlas = scene.textures.get(ATLAS).getSourceImage();
  let bakes = 0;
  watchUploads(scene, (canvas) => {
    if (canvas === atlas) bakes++;
  });
  return () => bakes;
}

/** Returns how wide the sky is laid out on a square canvas under the shell's chrome, at the scene's pixel ratio. */
function skyWidthOn({ scene, shell }: Sky, side: number): number {
  return layoutOf({
    width: side,
    height: side,
    pixelRatio: pixelRatioOf(scene),
    insets: shell.chrome,
  }).width;
}

describe("the scene's atlas", () => {
  it("holds every frame the art draws", async () => {
    const { shell, scene } = await startSky();
    const drawn = atlasFrames(shell.colors, { unit: 20, pixelRatio: 1 });

    const atlas = scene.textures.get(ATLAS);
    expect(drawn.filter(({ name }) => !atlas.has(name))).toEqual([]);
  });

  it("is baked at the width the sky is laid out at", async () => {
    const sky = await startSky();

    expect(bakedRugWidth(sky.scene)).toBe(skyWidthOn(sky, 400));
  });

  it("is baked no more while nothing changes", async () => {
    const { run, scene } = await startSky();
    const bakes = countBakes(scene);

    run.advance(64);

    expect(bakes()).toBe(0);
  });

  it("is baked again, once, in a new palette", async () => {
    const { shell, run, scene } = await startSky();
    const bakes = countBakes(scene);

    shell.colors = DARK;
    run.advance(32);

    expect(bakes()).toBe(1);
  });

  it("is baked again as the sky is laid out at another width", async () => {
    const sky = await startSky();

    sky.run.game.scale.resize(300, 300);
    sky.run.advance(16);

    expect(bakedRugWidth(sky.scene)).toBe(skyWidthOn(sky, 300));
  });

  it("is baked no more under chrome that leaves the sky as wide", async () => {
    const { shell, run, scene } = await startSky();
    const bakes = countBakes(scene);

    shell.chrome = { ...shell.chrome };
    run.advance(16);

    expect({ bakes: bakes(), layouts: shell.layouts.length }).toEqual({
      bakes: 0,
      layouts: 2,
    });
  });

  it("is drawn again once a lost WebGL context is restored", async () => {
    const { run, scene } = await startSky();
    await run.loseContext();
    const bakes = countBakes(scene);

    await run.restoreContext();

    expect(bakes()).toBe(1);
  });
});

describe("the shell's pictures", () => {
  it("are handed over with the first bake, each the atlas's frame the art names for it", async () => {
    const { shell, scene } = await startSky();
    vi.spyOn(scene.textures, "getBase64").mockImplementation(
      (key, frame) => `${key} ${String(frame)}`,
    );

    const pictures = shell.pictures.map((picture) => picture());

    const { sleepers, you } = PICTURE_FRAMES;
    expect(pictures).toEqual([
      {
        sleepers: recordOf(
          SLEEPER_KINDS,
          (kind) => `${ATLAS} ${sleepers[kind]}`,
        ),
        you: `${ATLAS} ${you}`,
      },
    ]);
  });

  it("are handed over anew once a new palette draws them", async () => {
    const { shell, run } = await startSky();

    shell.colors = DARK;
    run.advance(32);

    expect(shell.pictures).toHaveLength(2);
  });
});
