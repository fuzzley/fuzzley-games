import { type Insets, NO_INSETS } from "@fz/phaser/insets";
import type { CellFit, CssRect, PixelRect } from "@fz/phaser/layout";
import { pixelRatioOf } from "@fz/phaser/scene";
import { type SceneRun, runScene } from "@fz/phaser/testing";
import { boardMetrics } from "../view/board/board_metrics";
import { type TrayPalette, trayPalette } from "../view/colors/palette";
import {
  FuzzDumpScene,
  type FuzzDumpSceneOptions,
  makeFuzzDumpScene,
} from "./fuzz_dump_scene";

const LIGHT = trayPalette({ panel: "#ffffff", text: "#000000" });

const DARK = trayPalette({ panel: "#1b1b1f", text: "#f2f2f2" });

/** Plays the shell's part, keeping what the scene tells it. */
class FakeShell implements FuzzDumpSceneOptions {
  colors: TrayPalette = LIGHT;
  readonly layouts: CssRect[] = [];

  readonly palette = (): TrayPalette => this.colors;
  readonly onLayout = (board: CssRect): void => {
    this.layouts.push(board);
  };
}

/** The scene run for a shell, its first frame drawn. */
interface Board {
  readonly shell: FakeShell;
  readonly run: SceneRun<FuzzDumpScene>;
  readonly scene: FuzzDumpScene;
}

/** Runs the scene for a shell, under the chrome given, till the case that runs it finishes. */
async function startBoard(insets: Insets = NO_INSETS): Promise<Board> {
  const shell = new FakeShell();
  const run = await runScene(makeFuzzDumpScene(shell), { insets });
  onTestFinished(() => {
    run.destroy();
  });
  run.advance(16);
  return { shell, run, scene: run.scene };
}

/** Says the canvas a board is laid out on: 400 × 400 and no chrome, unless given. */
interface Canvas {
  readonly width?: number;
  readonly insets?: Insets;
}

/** Where the tray and its wall lie on the canvas, in device pixels. */
interface TrayRects {
  readonly tray: PixelRect;
  readonly wall: PixelRect;
}

/** Returns where the board lies on a canvas, at the pixel ratio the scene renders at. */
function metricsFor(
  scene: FuzzDumpScene,
  { width = 400, insets = NO_INSETS }: Canvas = {},
): CellFit {
  return boardMetrics({
    width,
    height: 400,
    pixelRatio: pixelRatioOf(scene),
    insets,
  });
}

/** Returns where the scene drew the tray and its wall. */
function drawn(scene: FuzzDumpScene): TrayRects {
  const { tray, wall } = scene.tray;
  return {
    tray: { x: tray.x, y: tray.y, width: tray.width, height: tray.height },
    wall: { x: wall.x, y: wall.y, width: wall.width, height: wall.height },
  };
}

/** Returns where the metrics put the tray and its wall. */
function expected({ x, y, width, height, frame }: CellFit): TrayRects {
  return {
    tray: { x, y, width, height },
    wall: {
      x: x - frame,
      y: y - frame,
      width: width + 2 * frame,
      height: height + 2 * frame,
    },
  };
}

describe("FuzzDumpScene", () => {
  it("says it is ready once it has drawn its first frame", async () => {
    const { run } = await startBoard();

    expect(run.ready).toBe(true);
  });

  describe("the layout", () => {
    it("tells the shell where the board lies, inside the chrome", async () => {
      const insets = { top: 48, right: 0, bottom: 0, left: 0 };

      const { shell, scene } = await startBoard(insets);

      expect(shell.layouts).toEqual([metricsFor(scene, { insets }).css]);
    });

    it("lays the tray over the board, and the wall around it", async () => {
      const { scene } = await startBoard();

      expect(drawn(scene)).toEqual(expected(metricsFor(scene)));
    });

    it("lays the board out again when the canvas changes size", async () => {
      const { shell, run, scene } = await startBoard();

      run.game.scale.resize(600, 400);
      run.advance(16);

      const metrics = metricsFor(scene, { width: 600 });
      expect({ told: shell.layouts.at(-1), drawn: drawn(scene) }).toEqual({
        told: metrics.css,
        drawn: expected(metrics),
      });
    });

    it("lays the board out again under new chrome", async () => {
      const shell = new FakeShell();
      let insets: Insets = NO_INSETS;
      const run = await runScene(
        (surroundings) =>
          new FuzzDumpScene(shell, { ...surroundings, insets: () => insets }),
      );
      onTestFinished(() => {
        run.destroy();
      });
      run.advance(16);

      insets = { top: 0, right: 0, bottom: 60, left: 0 };
      run.advance(16);

      const metrics = metricsFor(run.scene, { insets });
      expect({ told: shell.layouts.at(-1), drawn: drawn(run.scene) }).toEqual({
        told: metrics.css,
        drawn: expected(metrics),
      });
    });

    it("lays the board out once while nothing changes", async () => {
      const { shell, run } = await startBoard();

      run.advance(48, 16);

      expect(shell.layouts).toHaveLength(1);
    });
  });

  describe("the palette", () => {
    it("paints the tray and its wall in the palette", async () => {
      const { scene } = await startBoard();

      expect([scene.tray.tray.fillColor, scene.tray.wall.fillColor]).toEqual([
        LIGHT.tray,
        LIGHT.wall,
      ]);
    });

    it("paints the board again in a new palette", async () => {
      const { shell, run, scene } = await startBoard();

      shell.colors = DARK;
      run.advance(16);

      expect([scene.tray.tray.fillColor, scene.tray.wall.fillColor]).toEqual([
        DARK.tray,
        DARK.wall,
      ]);
    });
  });
});
