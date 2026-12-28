import { type Insets, NO_INSETS } from "@fz/phaser/insets";
import type { PixelRect } from "@fz/phaser/layout";
import { pixelRatioOf } from "@fz/phaser/scene";
import { colorsOf, imagesIn } from "@fz/phaser/testing";
import type { Game, GameObjects } from "phaser";
import { builtField } from "../testing/built_field";
import {
  DARK,
  FakeShell,
  LIGHT,
  type Sky,
  runSky,
  startSky,
  stillShell,
} from "../testing/fake_shell";
import { SPECKS } from "../view/art/specks";
import {
  type SkyLayout,
  acrossOf,
  cssLayoutOf,
  downOf,
  layoutOf,
} from "../view/board/layout";
import { PINNED_FEEL } from "../view/feel";
import type { FuzzSnoozeScene } from "./fuzz_snooze_scene";

/** Says the canvas a sky is laid out on: 400 × 400 and no chrome, unless given. */
interface Canvas {
  readonly width?: number;
  readonly insets?: Insets;
}

/** Runs the scene for a shell where a width of the sky is laid out 240 device pixels wide, more than the 224 the art is ever baked at. */
async function startLargestSky(shell?: FakeShell): Promise<Sky> {
  const sky = await startSky(shell, { width: 2400, height: 4000 });
  renderAt(sky, 5);
  return sky;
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

/** Returns the body of each fuzzball the scene shows, in the order they are drawn. */
function bodiesOf({
  fuzzballs,
}: FuzzSnoozeScene): readonly GameObjects.Image[] {
  return fuzzballs.fuzzballs
    .map(({ body }) => body)
    .filter(({ visible }) => visible);
}

/** Returns how many listen to each event of what a game keeps for longer than any scene of it, those that nobody hears left out. */
function listenersOn(game: Game): Readonly<Record<string, number>> {
  const { events, scale, renderer, textures, sound, input, anims } = game;
  const kept = {
    events,
    scale,
    renderer,
    textures,
    sound,
    input: input.events,
    anims,
  };
  return Object.fromEntries(
    Object.entries(kept).flatMap(([name, emitter]) =>
      emitter
        .eventNames()
        .map((event) => [
          `${name}: ${String(event)}`,
          emitter.listenerCount(event),
        ]),
    ),
  );
}

/** Returns how often the scene has handed a shell each thing it does. */
function handedOver({
  ticks,
  commands,
  layouts,
  pictures,
}: FakeShell): Readonly<Record<string, number>> {
  return {
    ticks: ticks.length,
    commands: commands.length,
    layouts: layouts.length,
    pictures: pictures.length,
  };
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

    it("cuts off what is above the sky's edge, where the sky is laid out again too", async () => {
      const { shell, run, scene } = await startSky();
      const before = scene.cameras.main.y;

      const insets = { top: 60, right: 0, bottom: 0, left: 0 };
      shell.chrome = insets;
      run.advance(16);

      const layouts = [layoutFor(scene), layoutFor(scene, { insets })];
      expect([before, scene.cameras.main.y]).toEqual(
        layouts.map(({ y, frame }) => y - frame),
      );
    });

    it("lays the sky out once while nothing changes", async () => {
      const { shell, run } = await startSky();

      run.advance(48, 16);

      expect(shell.layouts).toHaveLength(1);
    });

    it("draws the rug as wide as the sky where that is larger than the art is ever baked", async () => {
      const { scene } = await startLargestSky();

      const { ground, rug } = scene.sky;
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

    it("draws you where you are on the rug", async () => {
      const { shell, scene } = await startSky();

      const layout = layoutFor(scene);
      const [you] = bodiesOf(scene).filter(({ frame }) =>
        frame.name.startsWith("you"),
      );
      expect({ x: you?.x, y: you?.y }).toEqual({
        x: acrossOf(layout, shell.field.you.x),
        y: downOf(layout, 0.5),
      });
    });

    it("draws the fuzzballs as large as the sky where that is larger than the art is ever baked", async () => {
      const { scene } = await startLargestSky(stillShell());

      expect(bodiesOf(scene).map(({ scaleX }) => scaleX)).toEqual([
        expect.closeTo(240 / 224, 9),
      ]);
    });

    it("hides a sleeper that has left the flock", async () => {
      const { shell, run, scene } = await startSky();
      const before = bodiesOf(scene).length;

      shell.field.flock?.sleepers.pop();
      run.advance(16);

      expect(bodiesOf(scene)).toHaveLength(before - 1);
    });

    it("plays out what an event of the field sets off, as a woken sleeper floating off", async () => {
      const { shell, run, scene } = await startSky(stillShell());

      shell.field.events.addWake({ x: 4, y: 9 }, "deep", 100, "spark");
      run.advance(16);

      expect(bodiesOf(scene).map(({ frame }) => frame.name)).toEqual([
        "you-0",
        "deep-woken",
      ]);
    });

    it("draws a frame's lists over the specks and the rug and over each other, in the order the frame has them", async () => {
      const { shell, run, scene } = await startSky(
        stillShell({ sparks: [{ x: 2, y: 5 }], yawns: [{ x: 6, y: 5 }] }),
      );

      shell.field.events.addWake({ x: 4, y: 9 }, "deep", 100, "spark");
      run.advance(16);

      const shown = imagesIn(scene)
        .filter(({ visible }) => visible)
        .map(({ frame }) => frame.name);
      expect(shown).toEqual([
        ...SPECKS.map(() => "speck"),
        "rug",
        "you-0",
        "eyes-rest",
        "deep-woken",
        "eyes-eep",
        "yawn",
        "spark",
        ...Array.from({ length: PINNED_FEEL.tufts }, () => "tuft-deep"),
        "ring",
      ]);
    });

    it("draws the edge along the sky's top over all of them", async () => {
      const { scene } = await startSky();

      expect(scene.children.getChildren().at(-1)).toBe(
        scene.sky.lintel.displayList,
      );
    });

    it("draws a spark as large as the sky where that is larger than the art is ever baked", async () => {
      const { scene } = await startLargestSky(
        stillShell({ sparks: [{ x: 2, y: 5 }] }),
      );

      expect(scene.sprites.sparks.images[0]?.scaleX).toBeCloseTo(
        (PINNED_FEEL.sparkScale * 240) / 224,
        9,
      );
    });

    it("draws a jolt's bolts, in the palette's static", async () => {
      const { shell, run, scene } = await startSky(stillShell());

      shell.field.events.addArc({ x: 4, y: 9 }, "deep", { x: 4, y: 1 });
      run.advance(16);

      expect(colorsOf(scene.bolts.graphics)).toEqual([LIGHT.static]);
    });

    it.each([
      ["shakes all that is drawn after a jolt", true],
      ["shakes nothing where the player wants less motion", false],
    ])("%s", async (_, welcomesMotion) => {
      const shell = stillShell();
      shell.welcomesMotion = welcomesMotion;
      const { run, scene } = await startSky(shell);
      const { main } = scene.cameras;
      const atRest = `${main.x}, ${main.y}`;

      shell.field.events.addJolt({ x: 4.5, y: 1 }, 0);
      run.advance(32, 16);

      expect(`${main.x}, ${main.y}` !== atRest).toBe(welcomesMotion);
    });

    it("forgets what the last game set off as another begins", async () => {
      const { shell, run, scene } = await startSky(stillShell());
      shell.field.events.addWake({ x: 4, y: 9 }, "deep", 100, "spark");
      run.advance(16);

      shell.begin(builtField({ waiting: true }));
      run.advance(16);

      expect(bodiesOf(scene).map(({ frame }) => frame.name)).toEqual(["you-0"]);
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

  describe("once it ends", () => {
    it("lets go of all it follows: the game's own events, and the shell", async () => {
      const shell = new FakeShell();
      let before = {};
      const { run, scene } = await startSky(shell, {
        prepare: (game) => {
          before = listenersOn(game);
        },
      });
      const handed = handedOver(shell);

      run.game.scene.remove(scene.key);
      run.advance(48, 16);
      run.key("keydown", "KeyP", "p");
      run.game.scale.resize(200, 400);
      run.advance(16);

      expect({
        listeners: listenersOn(run.game),
        handed: handedOver(shell),
      }).toEqual({ listeners: before, handed });
    });
  });
});
