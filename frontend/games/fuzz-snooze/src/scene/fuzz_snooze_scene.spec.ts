import type { SceneSurroundings } from "@fz/phaser/host";
import { type Insets, NO_INSETS } from "@fz/phaser/insets";
import type { CellFit, PixelRect } from "@fz/phaser/layout";
import { pixelRatioOf } from "@fz/phaser/scene";
import { type SceneRun, runScene } from "@fz/phaser/testing";
import type { GameObjects } from "phaser";
import { layOut } from "../rules/field/field";
import { PINNED_TUNING } from "../rules/tuning";
import type { FieldFrame } from "../view/board/frame";
import {
  type CssLayout,
  type SkyLayout,
  acrossOf,
  cssLayoutOf,
  downOf,
  layoutOf,
} from "../view/board/layout";
import { type ArtPalette, artPalette } from "../view/colors/art_palette";
import { type Feel, PINNED_FEEL } from "../view/feel";
import { HeldWays } from "../view/input/held_ways";
import { DEFAULT_TOUCH, type TouchSettings } from "../view/input/touch";
import type { SoundName } from "../view/sounds/sounds";
import {
  FuzzSnoozeScene,
  type FuzzSnoozeSceneOptions,
  makeFuzzSnoozeScene,
} from "./fuzz_snooze_scene";

const LIGHT = artPalette(
  { panel: "#f1f3f5", text: "#1b1f24", muted: "#5e6978", warning: "#946400" },
  "light",
);

const DARK = artPalette(
  { panel: "#172741", text: "#e6edf7", muted: "#92a4c0", warning: "#fee267" },
  "dark",
);

/** Plays the shell's part over a new game's field, keeping what the scene tells it. */
class FakeShell implements FuzzSnoozeSceneOptions {
  colors: ArtPalette = LIGHT;
  readonly layouts: CssLayout[] = [];
  /** The time each frame asked the game to move on by, in milliseconds. */
  readonly ticks: number[] = [];
  readonly field = layOut(1, "normal", PINNED_TUNING);
  readonly held = new HeldWays();
  /** How far the field is from its last step to its next. */
  alpha = 0;

  readonly tick = (deltaMs: number): void => {
    this.ticks.push(deltaMs);
  };
  readonly frame = (): FieldFrame => ({
    field: this.field,
    alpha: this.alpha,
    playMs: 0,
  });
  readonly run = (): number => 0;
  readonly palette = (): ArtPalette => this.colors;
  readonly feel = (): Feel => PINNED_FEEL;
  readonly motion = (): boolean => true;
  readonly sound = (): boolean => true;
  readonly shellSounds = (): readonly SoundName[] => [];
  readonly touch = (): TouchSettings => DEFAULT_TOUCH;
  readonly command = (): void => undefined;
  readonly onLayout = (layout: CssLayout): void => {
    this.layouts.push(layout);
  };
  readonly onPictures = (): void => undefined;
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
    const run = await runSky(makeFuzzSnoozeScene(new FakeShell()));
    const readyAtFirst = run.ready;

    run.advance(16);

    expect([readyAtFirst, run.ready]).toEqual([false, true]);
  });

  describe("the layout", () => {
    it("tells the shell where the sky lies, inside the chrome", async () => {
      const insets = { top: 48, right: 0, bottom: 0, left: 0 };

      const { shell, scene } = await startSky(insets);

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

    it("draws you on your way from your last place, as far as the frame is between two steps", async () => {
      const { shell, run, scene } = await startSky();

      shell.field.waiting = false;
      Object.assign(shell.field.you, { lastX: 2, x: 4 });
      shell.alpha = 0.25;
      run.advance(16);

      const yours = scene.fuzzballs.discs.find(
        ({ fillColor }) => fillColor === LIGHT.fur.you,
      );
      expect(yours?.x).toBe(acrossOf(layoutFor(scene), 2.5));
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
