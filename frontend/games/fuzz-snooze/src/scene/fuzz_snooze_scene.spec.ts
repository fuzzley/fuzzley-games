import type { SceneSurroundings } from "@fz/phaser/host";
import { type Insets, NO_INSETS } from "@fz/phaser/insets";
import type { CellFit, CssRect, PixelRect } from "@fz/phaser/layout";
import { pixelRatioOf } from "@fz/phaser/scene";
import { type SceneRun, runScene } from "@fz/phaser/testing";
import type { GameObjects } from "phaser";
import { layoutOf } from "../view/board/layout";
import { type SkyPalette, skyPalette } from "../view/colors/palette";
import {
  FuzzSnoozeScene,
  type FuzzSnoozeSceneOptions,
  makeFuzzSnoozeScene,
} from "./fuzz_snooze_scene";

const LIGHT = skyPalette({ panel: "#f1f3f5", text: "#1b1f24" });

const DARK = skyPalette({ panel: "#172741", text: "#e6edf7" });

/** Plays the shell's part, keeping what the scene tells it. */
class FakeShell implements FuzzSnoozeSceneOptions {
  colors: SkyPalette = LIGHT;
  readonly layouts: CssRect[] = [];

  readonly palette = (): SkyPalette => this.colors;
  readonly onLayout = (sky: CssRect): void => {
    this.layouts.push(sky);
  };
}

/** The scene run for a shell, its first frame drawn. */
interface Sky {
  readonly shell: FakeShell;
  readonly run: SceneRun<FuzzSnoozeScene>;
  readonly scene: FuzzSnoozeScene;
}

/**
 * Runs a scene, under the chrome given, till the case that runs it finishes,
 * no frame of it drawn yet.
 */
async function runSky(
  makeScene: (surroundings: SceneSurroundings) => FuzzSnoozeScene,
  insets: Insets = NO_INSETS,
): Promise<SceneRun<FuzzSnoozeScene>> {
  const run = await runScene(makeScene, { insets });
  onTestFinished(() => {
    run.destroy();
  });
  return run;
}

/** Runs the scene for a shell, under the chrome given, and draws its first frame. */
async function startSky(insets: Insets = NO_INSETS): Promise<Sky> {
  const shell = new FakeShell();
  const run = await runSky(makeFuzzSnoozeScene(shell), insets);
  run.advance(16);
  return { shell, run, scene: run.scene };
}

/** Says the canvas a sky is laid out on: 400 × 400 and no chrome, unless given. */
interface Canvas {
  readonly width?: number;
  readonly insets?: Insets;
}

/** Where the sky's ground and its edge lie on the canvas, in device pixels. */
interface SkyRects {
  readonly ground: PixelRect;
  readonly edge: PixelRect;
}

/** Returns where the sky lies on a canvas, at the pixel ratio the scene renders at. */
function layoutFor(
  scene: FuzzSnoozeScene,
  { width = 400, insets = NO_INSETS }: Canvas = {},
): CellFit {
  return layoutOf({
    width,
    height: 400,
    pixelRatio: pixelRatioOf(scene),
    insets,
  });
}

/** Returns where a rectangle is drawn, its origin counted. */
function boundsOf(part: GameObjects.Rectangle): PixelRect {
  const { x, y, width, height } = part.getBounds();
  return { x, y, width, height };
}

/** Returns where the scene drew the sky's ground and its edge. */
function drawn(scene: FuzzSnoozeScene): SkyRects {
  const { ground, edge } = scene.sky;
  return { ground: boundsOf(ground), edge: boundsOf(edge) };
}

/** Returns where a layout puts the sky's ground and its edge. */
function expected({ x, y, width, height, frame }: CellFit): SkyRects {
  return {
    ground: { x, y, width, height },
    edge: {
      x: x - frame,
      y: y - frame,
      width: width + 2 * frame,
      height: height + 2 * frame,
    },
  };
}

describe("FuzzSnoozeScene", () => {
  it("says it is ready once it has drawn its first frame", async () => {
    const run = await runSky(makeFuzzSnoozeScene(new FakeShell()));
    const readyAtFirst = run.ready;

    run.advance(16);

    expect([readyAtFirst, run.ready]).toEqual([false, true]);
  });

  describe("the layout", () => {
    it("tells the shell where the sky lies, inside the chrome", async () => {
      const insets = { top: 48, right: 0, bottom: 0, left: 0 };

      const { shell, scene } = await startSky(insets);

      expect(shell.layouts).toEqual([layoutFor(scene, { insets }).css]);
    });

    it("lays the ground over the sky, and the edge around it", async () => {
      const { scene } = await startSky();

      expect(drawn(scene)).toEqual(expected(layoutFor(scene)));
    });

    it("draws the ground over the edge", async () => {
      const { scene } = await startSky();

      const { edge, ground } = scene.sky;
      expect(
        [edge, ground].map((part) => part.displayList?.getIndex(part)),
      ).toEqual([0, 1]);
    });

    it("lays the sky out again when the canvas changes size", async () => {
      const { shell, run, scene } = await startSky();

      run.game.scale.resize(200, 400);
      run.advance(16);

      const layout = layoutFor(scene, { width: 200 });
      expect({ told: shell.layouts.at(-1), drawn: drawn(scene) }).toEqual({
        told: layout.css,
        drawn: expected(layout),
      });
    });

    it("lays the sky out again under new chrome", async () => {
      const shell = new FakeShell();
      let insets: Insets = NO_INSETS;
      const run = await runSky(
        (surroundings) =>
          new FuzzSnoozeScene(shell, { ...surroundings, insets: () => insets }),
      );
      run.advance(16);

      insets = { top: 0, right: 0, bottom: 60, left: 0 };
      run.advance(16);

      const layout = layoutFor(run.scene, { insets });
      expect({ told: shell.layouts.at(-1), drawn: drawn(run.scene) }).toEqual({
        told: layout.css,
        drawn: expected(layout),
      });
    });

    it("lays the sky out once while nothing changes", async () => {
      const { shell, run } = await startSky();

      run.advance(48, 16);

      expect(shell.layouts).toHaveLength(1);
    });
  });

  describe("the palette", () => {
    it("paints the ground and its edge in the palette", async () => {
      const { scene } = await startSky();

      expect([scene.sky.ground.fillColor, scene.sky.edge.fillColor]).toEqual([
        LIGHT.ground,
        LIGHT.edge,
      ]);
    });

    it("paints the sky again in a new palette", async () => {
      const { shell, run, scene } = await startSky();

      shell.colors = DARK;
      run.advance(16);

      expect([scene.sky.ground.fillColor, scene.sky.edge.fillColor]).toEqual([
        DARK.ground,
        DARK.edge,
      ]);
    });
  });
});
