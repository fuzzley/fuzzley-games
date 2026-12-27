import { type Insets, NO_INSETS } from "@fz/phaser/insets";
import type { CellFit, PixelRect } from "@fz/phaser/layout";
import { pixelRatioOf } from "@fz/phaser/scene";
import type { GameObjects } from "phaser";
import {
  DARK,
  FakeShell,
  LIGHT,
  runSky,
  startSky,
} from "../testing/fake_shell";
import {
  type SkyLayout,
  acrossOf,
  cssLayoutOf,
  downOf,
  layoutOf,
} from "../view/board/layout";
import type { FuzzSnoozeScene } from "./fuzz_snooze_scene";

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
): SkyLayout {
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
    const { run } = await runSky();
    const readyAtFirst = run.ready;

    run.advance(16);

    expect([readyAtFirst, run.ready]).toEqual([false, true]);
  });

  describe("the layout", () => {
    it("tells the shell where the sky lies, inside the chrome", async () => {
      const insets = { top: 48, right: 0, bottom: 0, left: 0 };
      const shell = new FakeShell();
      shell.chrome = insets;

      const { scene } = await startSky(shell);

      expect(shell.layouts).toEqual([
        cssLayoutOf(layoutFor(scene, { insets })),
      ]);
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
        told: cssLayoutOf(layout),
        drawn: expected(layout),
      });
    });

    it("lays the sky out again under new chrome", async () => {
      const { shell, run, scene } = await startSky();

      const insets = { top: 0, right: 0, bottom: 60, left: 0 };
      shell.chrome = insets;
      run.advance(16);

      const layout = layoutFor(scene, { insets });
      expect({ told: shell.layouts.at(-1), drawn: drawn(scene) }).toEqual({
        told: cssLayoutOf(layout),
        drawn: expected(layout),
      });
    });

    it("lays the sky out once while nothing changes", async () => {
      const { shell, run } = await startSky();

      run.advance(48, 16);

      expect(shell.layouts).toHaveLength(1);
    });
  });

  describe("the game", () => {
    it("moves on by each frame's time", async () => {
      const { shell, run } = await startSky();
      shell.ticks.length = 0;

      run.advance(32, 16);

      expect(shell.ticks).toEqual([16, 16]);
    });

    it("draws you as a disc in your fur's color, where you are on the rug", async () => {
      const { shell, scene } = await startSky();

      const layout = layoutFor(scene);
      const inYourFur = scene.fuzzballs.discs.filter(
        ({ fillColor }) => fillColor === LIGHT.fur.you,
      );
      expect(inYourFur.map(({ x, y }) => ({ x, y }))).toEqual([
        { x: acrossOf(layout, shell.field.you.x), y: downOf(layout, 0.5) },
      ]);
    });

    it("hides the disc of a sleeper that has left the flock", async () => {
      const { shell, run, scene } = await startSky();
      const shown = (): number =>
        scene.fuzzballs.discs.filter(({ visible }) => visible).length;
      const before = shown();

      shell.field.flock?.sleepers.pop();
      run.advance(16);

      expect(shown()).toBe(before - 1);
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
