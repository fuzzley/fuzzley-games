import { BakedAtlas, pixelRatioOf } from "@fz/phaser/scene";
import type { ArtScale } from "@fz/phaser/shapes";
import { runBareScene, watchUploads } from "@fz/phaser/testing";
import type { Scene } from "phaser";
import { type Board, DARK, startBoard } from "../testing/scene_shell";
import { FRAME_NAMES } from "../view/art/frame_names";
import { layoutOf } from "../view/board/layout";
import { ATLAS, BOARD_ATLAS } from "./atlas";

/** A square's scale at a pixel to a CSS pixel, its side as given. */
function sideOf(unit: number): ArtScale {
  return { unit, pixelRatio: 1 };
}

/** Returns a scene running till the test finishes. */
async function bareScene(): Promise<Scene> {
  const run = await runBareScene();
  onTestFinished(() => {
    run.destroy();
  });
  return run.scene;
}

/** Returns how wide the atlas holds a lane, which the art draws a square across. */
function bakedLaneWidth(scene: Scene): number {
  return scene.textures.getFrame(ATLAS, "lane").width;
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

/** Returns the square the board is laid out at on a canvas of a size, at the scene's pixel ratio, with no chrome. */
function squareOn({ run }: Board, width: number, height: number): number {
  return layoutOf({
    width,
    height,
    pixelRatio: pixelRatioOf(run.scene),
    insets: { top: 0, right: 0, bottom: 0, left: 0 },
  }).square;
}

describe("BOARD_ATLAS", () => {
  it("bakes every frame the art names, at a square", async () => {
    const scene = await bareScene();

    new BakedAtlas(scene, BOARD_ATLAS, DARK, sideOf(60));

    expect({
      missing: FRAME_NAMES.filter(
        (name) => !scene.textures.get(ATLAS).has(name),
      ),
      lane: bakedLaneWidth(scene),
    }).toEqual({ missing: [], lane: 60 });
  });
});

describe("the scene's atlas", () => {
  it("is baked for the square the board is laid out at", async () => {
    const board = await startBoard();

    expect(bakedLaneWidth(board.scene)).toBe(squareOn(board, 400, 400));
  });

  it("bakes no more while nothing changes", async () => {
    const { run } = await startBoard();
    const bakes = countBakes(run.scene);

    run.advance(64);

    expect(bakes()).toBe(0);
  });

  it("bakes again as the shell hands it a new palette", async () => {
    const { shell, run } = await startBoard();
    const bakes = countBakes(run.scene);

    shell.colors = DARK;
    run.advance(16);

    expect(bakes()).toBe(1);
  });

  it("bakes again as the board is laid out at a new square", async () => {
    const board = await startBoard();

    board.run.game.scale.resize(300, 300);
    board.run.advance(16);

    expect(bakedLaneWidth(board.scene)).toBe(squareOn(board, 300, 300));
  });

  it("draws the atlas again once a lost WebGL context is restored", async () => {
    const { run } = await startBoard();
    await run.loseContext();
    const bakes = countBakes(run.scene);

    await run.restoreContext();

    expect(bakes()).toBe(1);
  });
});
