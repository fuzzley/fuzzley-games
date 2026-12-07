import { type Insets, NO_INSETS } from "@fz/phaser/insets";
import type { Viewport } from "@fz/phaser/layout";
import { rect } from "@fz/phaser/shapes";
import { runBareScene } from "@fz/phaser/testing";
import { Input, type Scene } from "phaser";
import { madeUpField } from "../testing/made_up/field";
import { MOST_FINGERS } from "../view/aiming";
import {
  type FieldMetrics,
  type FieldShape,
  fieldMetrics,
} from "../view/field_metrics";
import { ATLAS, WallAtlas } from "./atlas";
import {
  FieldLayout,
  type FieldSteering,
  listenFieldInput,
  sceneLayers,
  wallPictures,
} from "./wiring";

const SHAPE_14: FieldShape = madeUpField(400, 500).shape;
const SHAPE_18: FieldShape = madeUpField(600, 700).shape;

async function startScene(): Promise<Scene> {
  const run = await runBareScene();
  onTestFinished(() => {
    run.destroy();
  });
  return run.scene;
}

describe("sceneLayers", () => {
  it("creates one layer per name in back-to-front display list order", async () => {
    const scene = await startScene();
    const layers = sceneLayers(scene, ["field", "wall", "balls"] as const);

    const children = scene.children.list;
    expect([
      children.indexOf(layers.field),
      children.indexOf(layers.wall),
      children.indexOf(layers.balls),
    ]).toEqual([0, 1, 2]);
  });
});

describe("FieldLayout", () => {
  it("measures on construction and skips fit while canvas, insets and shape are unchanged", async () => {
    const scene = await startScene();
    const layout = new FieldLayout(
      scene,
      { insets: () => NO_INSETS },
      () => SHAPE_14,
    );
    const onFit = vi.fn();

    const refit = layout.fit(onFit);

    expect({
      shape: layout.shape,
      metrics: layout.metrics,
      moved: layout.moved(),
      refit,
      calls: onFit.mock.calls.length,
    }).toEqual({
      shape: SHAPE_14,
      metrics: fieldMetrics(layout.canvas, SHAPE_14),
      moved: false,
      refit: false,
      calls: 0,
    });
  });

  it("refits when shape or insets change and passes updated metrics, canvas and shape to onFit", async () => {
    const scene = await startScene();
    let insets: Insets = NO_INSETS;
    let shape: FieldShape = SHAPE_14;
    const layout = new FieldLayout(
      scene,
      { insets: () => insets },
      () => shape,
    );
    const seen: {
      readonly metrics: FieldMetrics;
      readonly canvas: Viewport;
      readonly shape: FieldShape;
    }[] = [];

    shape = SHAPE_18;
    const afterShape = layout.fit((metrics, canvas, nextShape) => {
      seen.push({ metrics, canvas, shape: nextShape });
    });
    const firstSnapshot = {
      metrics: layout.metrics,
      canvas: layout.canvas,
      shape: layout.shape,
    };

    insets = { top: 20, right: 10, bottom: 20, left: 10 };
    const afterInsets = layout.fit((metrics, canvas, nextShape) => {
      seen.push({ metrics, canvas, shape: nextShape });
    });
    const secondSnapshot = {
      metrics: layout.metrics,
      canvas: layout.canvas,
      shape: layout.shape,
    };

    expect({
      afterShape,
      afterInsets,
      first: seen[0],
      second: seen[1],
      insets: secondSnapshot.canvas.insets,
    }).toEqual({
      afterShape: true,
      afterInsets: true,
      first: firstSnapshot,
      second: secondSnapshot,
      insets,
    });
  });

  it("keeps the last valid layout intact while the canvas loses room inside its chrome, then recovers", async () => {
    const scene = await startScene();
    let insets: Insets = NO_INSETS;
    let shape: FieldShape = SHAPE_14;
    const layout = new FieldLayout(
      scene,
      { insets: () => insets },
      () => shape,
    );
    const before = {
      metrics: layout.metrics,
      canvas: layout.canvas,
      shape: layout.shape,
    };
    const onFit = vi.fn();

    insets = { top: 5000, right: 0, bottom: 5000, left: 0 };
    shape = SHAPE_18;
    const collapsed = layout.fit(onFit);
    const whileCollapsed = {
      metrics: layout.metrics,
      canvas: layout.canvas,
      shape: layout.shape,
    };
    const movedWhileHidden = layout.moved();
    const callsWhileCollapsed = onFit.mock.calls.length;

    insets = { top: 12, right: 12, bottom: 12, left: 12 };
    const recovered = layout.fit(onFit);

    expect({
      collapsed,
      whileCollapsed,
      movedWhileHidden,
      callsWhileCollapsed,
      recovered,
      callsAfterRecover: onFit.mock.calls.length,
      recoveredShape: layout.shape,
      changed: layout.metrics !== before.metrics,
    }).toEqual({
      collapsed: false,
      whileCollapsed: before,
      movedWhileHidden: false,
      callsWhileCollapsed: 0,
      recovered: true,
      callsAfterRecover: 1,
      recoveredShape: SHAPE_18,
      changed: true,
    });
  });

  it("refits when the canvas resizes", async () => {
    const scene = await startScene();
    const layout = new FieldLayout(
      scene,
      { insets: () => NO_INSETS },
      () => SHAPE_14,
    );
    const before = layout.canvas;

    scene.scale.resize(640, 480);
    const moved = layout.moved();
    const refit = layout.fit();

    expect({
      moved,
      refit,
      widthChanged: layout.canvas.width !== before.width,
      heightChanged: layout.canvas.height !== before.height,
    }).toEqual({
      moved: true,
      refit: true,
      widthChanged: true,
      heightChanged: true,
    });
  });
});

describe("listenFieldInput", () => {
  function makeSteering(): {
    readonly steering: FieldSteering;
    readonly calls: string[];
  } {
    const calls: string[] = [];
    const steering: FieldSteering = {
      pointerDown: () => calls.push("down"),
      pointerMove: () => calls.push("move"),
      pointerUp: () => calls.push("up"),
      wheel: (dy) => calls.push(`wheel:${String(dy)}`),
      callOff: () => calls.push("callOff"),
    };
    return { steering, calls };
  }

  it("ensures exact MOST_FINGERS pointers, captures default keys, and forwards pointer, wheel, key and blur events", async () => {
    const scene = await startScene();
    const { steering, calls } = makeSteering();
    const keys: string[] = [];

    listenFieldInput(scene, steering, (event) => {
      keys.push(event.code);
    });

    const pointer = scene.input.activePointer;
    scene.input.emit(Input.Events.POINTER_DOWN, pointer);
    scene.input.emit(Input.Events.POINTER_MOVE, pointer);
    scene.input.emit(Input.Events.POINTER_UP, pointer);
    scene.input.emit(Input.Events.POINTER_UP_OUTSIDE, pointer);
    scene.input.emit(Input.Events.POINTER_WHEEL, pointer, [], 0, 120);
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space" }));
    window.dispatchEvent(new Event("blur"));

    const captures = [...(scene.input.keyboard?.getCaptures() ?? [])].sort(
      (a, b) => a - b,
    );
    expect({
      pointers: scene.input.manager.pointersTotal,
      captures,
      calls,
      keys,
    }).toEqual({
      pointers: MOST_FINGERS,
      captures: [32, 37, 38, 39, 40],
      calls: ["down", "move", "up", "up", "wheel:120", "callOff"],
      keys: ["Space"],
    });
  });

  it("captures custom keys when capturedKeys is passed", async () => {
    const scene = await startScene();
    const { steering } = makeSteering();

    listenFieldInput(scene, steering, () => undefined, "SPACE");

    expect(scene.input.keyboard?.getCaptures()).toEqual([32]);
  });

  it("does not add extra pointers when the manager already has MOST_FINGERS", async () => {
    const scene = await startScene();
    const { steering } = makeSteering();

    listenFieldInput(scene, steering, () => undefined);
    listenFieldInput(scene, steering, () => undefined);

    expect(scene.input.manager.pointersTotal).toBe(MOST_FINGERS);
  });
});

describe("wallPictures", () => {
  it("lazily encodes named frames from the shared WallAtlas and caches the result", async () => {
    const scene = await startScene();
    new WallAtlas(
      scene,
      () => [
        {
          name: "brick-a",
          width: 8,
          height: 8,
          commands: [
            rect({ x: 0, y: 0, width: 8, height: 8 }, { color: 0xff0000 }),
          ],
        },
      ],
      { tint: 0xff0000 },
      { unit: 32, pixelRatio: 1 },
    );
    const spy = vi.spyOn(scene.textures, "getBase64");

    const getPictures = wallPictures(scene, { bricks: { plain: "brick-a" } });
    const callsBefore = spy.mock.calls.length;
    const first = getPictures();
    const second = getPictures();
    const callsAfterBoth = spy.mock.calls.length;
    const expected = scene.textures.getBase64(ATLAS, "brick-a");

    expect({
      callsBefore,
      callsAfterBoth,
      same: first === second,
      nonEmpty: first.bricks.plain.startsWith("data:image/png;"),
      matchesAtlas: first.bricks.plain === expected,
    }).toEqual({
      callsBefore: 0,
      callsAfterBoth: 1,
      same: true,
      nonEmpty: true,
      matchesAtlas: true,
    });
  });
});
