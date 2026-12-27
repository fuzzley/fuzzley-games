import { type Insets, NO_INSETS } from "@fz/phaser/insets";
import type { PixelRect } from "@fz/phaser/layout";
import { pixelRatioOf } from "@fz/phaser/scene";
import {
  DARK,
  FakeShell,
  LIGHT,
  type Sky,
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

/** Returns where a layout has the sky, in device pixels. */
function skyOf({ x, y, width, height }: SkyLayout): PixelRect {
  return { x, y, width, height };
}

/** Returns where the scene drew the sky's ground. */
function groundOf({ sky }: FuzzSnoozeScene): PixelRect {
  const { x, y, width, height } = sky.ground.getBounds();
  return { x, y, width, height };
}

/** Has the canvas render at so many device pixels to a CSS pixel, as a page zoomed or moved to another display has it, and draws a frame. */
function renderAt({ run }: Sky, pixelRatio: number): void {
  run.game.scale.displayScale.set(pixelRatio, pixelRatio);
  run.advance(16);
}

describe("FuzzSnoozeScene", () => {
  it("says it is ready once it has drawn its first frame", async () => {
    const { run } = await runSky();
    const readyAtFirst = run.ready;

    run.advance(16);

    expect([readyAtFirst, run.ready]).toEqual([false, true]);
  });

  describe("the layout", () => {
    it("lays the sky inside the chrome, and tells the shell where", async () => {
      const insets = { top: 48, right: 0, bottom: 0, left: 0 };
      const shell = new FakeShell();
      shell.chrome = insets;

      const { scene } = await startSky(shell);

      const layout = layoutFor(scene, { insets });
      expect({ told: shell.layouts, drawn: groundOf(scene) }).toEqual({
        told: [cssLayoutOf(layout)],
        drawn: skyOf(layout),
      });
    });

    it("lays the sky out again when the canvas changes size", async () => {
      const { shell, run, scene } = await startSky();

      run.game.scale.resize(200, 400);
      run.advance(16);

      const layout = layoutFor(scene, { width: 200 });
      expect({ told: shell.layouts.at(-1), drawn: groundOf(scene) }).toEqual({
        told: cssLayoutOf(layout),
        drawn: skyOf(layout),
      });
    });

    it("lays the sky out again under new chrome", async () => {
      const { shell, run, scene } = await startSky();

      const insets = { top: 0, right: 0, bottom: 60, left: 0 };
      shell.chrome = insets;
      run.advance(16);

      const layout = layoutFor(scene, { insets });
      expect({ told: shell.layouts.at(-1), drawn: groundOf(scene) }).toEqual({
        told: cssLayoutOf(layout),
        drawn: skyOf(layout),
      });
    });

    it("lays the sky out once while nothing changes", async () => {
      const { shell, run } = await startSky();

      run.advance(48, 16);

      expect(shell.layouts).toHaveLength(1);
    });

    it("draws the rug as wide as the sky where that is larger than the art is ever baked", async () => {
      const sky = await startSky(new FakeShell(), {
        width: 2400,
        height: 4000,
      });

      renderAt(sky, 5);

      const { ground, rug } = sky.scene.sky;
      expect({ sky: ground.width, rug: rug.displayWidth }).toEqual({
        sky: 9 * 240,
        rug: 9 * 240,
      });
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

  it("paints the sky in the palette, and again in a new one", async () => {
    const { shell, run, scene } = await startSky();
    const first = scene.sky.ground.fillColor;

    shell.colors = DARK;
    run.advance(16);

    expect([first, scene.sky.ground.fillColor]).toEqual([
      LIGHT.ground,
      DARK.ground,
    ]);
  });
});
