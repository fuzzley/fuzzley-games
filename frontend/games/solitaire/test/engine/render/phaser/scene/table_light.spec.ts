// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { CANVAS, type Display, GameObjects } from "phaser";
import type { HostedScene } from "@fz/phaser/host";
import { type SceneRun, canvasTexture, runBareScene } from "@fz/phaser/testing";
import {
  TABLE_LIGHT,
  TableLight,
} from "@/engine/render/phaser/scene/table_light";
import { RenderLayer, depthFor } from "@/engine/render/view/render_layers";

/** The scene each spec lights, destroyed after it. */
let run: SceneRun<HostedScene> | undefined;

afterEach(() => {
  run?.destroy();
  run = undefined;
});

/** Creates a light in a real scene and returns it with its gradient. */
async function lightTable(): Promise<{
  light: TableLight;
  gradient: GameObjects.Gradient;
}> {
  run = await runBareScene();
  const light = new TableLight(run.scene);
  const gradient = run.scene.children.list.find(
    (object) => object instanceof GameObjects.Gradient,
  );
  if (!gradient) throw new Error("The light made no gradient");
  return { light, gradient };
}

/**
 * Creates a light in a real scene drawn with Phaser's Canvas renderer, as a
 * browser without WebGL draws it, and returns it with its scene and image.
 */
async function lightTableWithoutWebGL(): Promise<{
  light: TableLight;
  scene: HostedScene;
  image: GameObjects.Image;
}> {
  run = await runBareScene({ config: { type: CANVAS } });
  const { scene } = run;
  const light = new TableLight(scene);
  const image = scene.children.list.find(
    (object) => object instanceof GameObjects.Image,
  );
  if (!image) throw new Error("The light made no image");
  return { light, scene, image };
}

/** The methods {@link recordPainting} records, which it sets on a context. */
const RECORDED = ["translate", "scale", "createRadialGradient"];

/** What a painted light's context was handed, as fractions of the texture. */
interface Painting {
  /**
   * Where the gradient's middle lies, as fractions of the way across and
   * down.
   */
  middle?: readonly [number, number];
  /**
   * The gradient's radius across and down, as a fraction of the way from the
   * texture's middle to its edge.
   */
  radii?: readonly [number, number];
  /**
   * The gradient's stops: how far out each lies, measured as its radius is,
   * and its colour.
   */
  readonly stops: (readonly [number, string])[];
}

/** Returns a fraction to three places. */
function rounded(fraction: number): number {
  return Math.round(fraction * 1000) / 1000;
}

/**
 * Has a painted light's context record, from now on, the radial gradient it
 * is painted with: where it lies, how far it reaches and its stops, each as a
 * fraction of a texture of a size.
 */
function recordPainting(
  context: CanvasRenderingContext2D,
  size: number,
): Painting {
  const half = size / 2;
  const painting: Painting = { stops: [] };
  // A wash is a gradient out to 1, moved to its middle and scaled to its
  // radii.
  let radius = 1;
  Object.assign(context, {
    translate: (x: number, y: number) => {
      painting.middle = [rounded(x / size), rounded(y / size)];
    },
    scale: (x: number, y: number) => {
      radius = x;
      painting.radii = [rounded(x / half), rounded(y / half)];
    },
    createRadialGradient: () => ({
      addColorStop: (at: number, color: string) => {
        painting.stops.push([rounded((at * radius) / half), color]);
      },
    }),
  });
  return painting;
}

/**
 * Lets a context go back to drawing nothing, as the headless harness's does,
 * so the canvas Phaser's pool hands the next spec records nothing.
 */
function stopRecording(context: CanvasRenderingContext2D): void {
  for (const method of RECORDED) Reflect.deleteProperty(context, method);
}

/** Returns a colour as the fractions of red, green, blue and alpha it holds. */
function fractionsOf(color: Display.Color): number[] {
  return [color.redGL, color.greenGL, color.blueGL, color.alphaGL].map(
    (fraction) => Math.round(fraction * 100) / 100,
  );
}

describe("TableLight", () => {
  it("lies beneath the placeholders, so it never darkens a card", async () => {
    const { gradient } = await lightTable();

    expect(gradient.depth).toBe(depthFor(RenderLayer.TABLE_LIGHT));
  });

  it("centres the light above the middle of the board", async () => {
    const { light, gradient } = await lightTable();

    light.fit(1000, 800);

    expect([gradient.x, gradient.y]).toEqual([500, 256]);
  });

  it("stretches the gradient's circle into the board's ellipse", async () => {
    // The gradient is a circle filling its quad, so the quad spans twice each
    // radius.
    const { light, gradient } = await lightTable();

    light.fit(1000, 800);

    expect([gradient.width, gradient.height]).toEqual([2500, 1680]);
  });

  it("centres the gradient on the light's centre at any size", async () => {
    // Phaser fixes the origin in pixels when it is set, so a resize alone
    // would leave the gradient hanging from its old corner.
    const { light, gradient } = await lightTable();

    light.fit(1000, 800);

    expect([gradient.displayOriginX, gradient.displayOriginY]).toEqual([
      1250, 840,
    ]);
  });

  it("leaves the felt clear until it darkens towards the rim", async () => {
    const { gradient } = await lightTable();

    const bands = gradient.ramp.bands.map((band) => ({
      start: band.start,
      end: band.end,
      from: fractionsOf(band.colorStart),
      to: fractionsOf(band.colorEnd),
    }));

    expect(bands).toEqual([
      {
        start: 0,
        end: TABLE_LIGHT.litTo,
        from: [0, 0, 0, 0],
        to: [0, 0, 0, 0],
      },
      {
        start: TABLE_LIGHT.litTo,
        end: 1,
        from: [0, 0, 0, 0],
        to: [0, 0, 0, TABLE_LIGHT.rimAlpha],
      },
    ]);
  });

  it("spreads the light as an ellipse, keeping the rim's darkness beyond it", async () => {
    // The board's corners can lie outside the ellipse, and should not be lit.
    const { gradient } = await lightTable();

    expect([gradient.shapeMode, gradient.repeatMode, gradient.dither]).toEqual([
      2,
      0,
      true,
    ]);
  });

  it("removes the gradient when destroyed", async () => {
    const { light, gradient } = await lightTable();

    light.destroy();

    expect(run?.scene.children.exists(gradient)).toBe(false);
  });

  it("draws without error frame after frame", async () => {
    const { light } = await lightTable();
    light.fit(1000, 800);

    expect(() => run?.advance(48)).not.toThrow();
  });
});

describe("TableLight drawn without WebGL", () => {
  it("shows a painting of the light, since the renderer draws no gradient", async () => {
    const { scene, image } = await lightTableWithoutWebGL();

    const painted = canvasTexture(scene, TableLight.PAINTED_TEXTURE_KEY);
    expect(
      scene.children.list.filter(
        (object) => object instanceof GameObjects.Gradient,
      ),
    ).toEqual([]);
    expect(image.texture).toBe(painted);
  });

  it("paints the felt clear in the middle, darkening to the rim at its edges and past them", async () => {
    const { scene } = await lightTableWithoutWebGL();
    // A context is recorded once its texture is there, so it is painted over.
    const texture = canvasTexture(scene, TableLight.PAINTED_TEXTURE_KEY);
    const context = texture.getContext();
    const painting = recordPainting(context, texture.width);

    new TableLight(scene).destroy();
    stopRecording(context);

    const clear = "rgba(0,0,0,0)";
    const rim = `rgba(0,0,0,${String(TABLE_LIGHT.rimAlpha)})`;
    const corner = rounded(Math.SQRT2);
    expect(painting).toEqual({
      middle: [0.5, 0.5],
      radii: [corner, corner],
      stops: [
        [0, clear],
        [TABLE_LIGHT.litTo, clear],
        [1, rim],
        [corner, rim],
      ],
    });
  });

  it("lies beneath the placeholders, so it never darkens a card", async () => {
    const { image } = await lightTableWithoutWebGL();

    expect(image.depth).toBe(depthFor(RenderLayer.TABLE_LIGHT));
  });

  it("stretches the painting over the board's ellipse, about the light's centre", async () => {
    const { light, image } = await lightTableWithoutWebGL();

    light.fit(1000, 800);

    expect([
      image.x,
      image.y,
      image.displayWidth,
      image.displayHeight,
      image.originX,
      image.originY,
    ]).toEqual([500, 256, 2500, 1680, 0.5, 0.5]);
  });

  it("removes the image when destroyed", async () => {
    const { light, scene, image } = await lightTableWithoutWebGL();

    light.destroy();

    expect(scene.children.exists(image)).toBe(false);
  });

  it("draws without error frame after frame", async () => {
    const { light } = await lightTableWithoutWebGL();
    light.fit(1000, 800);

    expect(() => run?.advance(48)).not.toThrow();
  });
});
