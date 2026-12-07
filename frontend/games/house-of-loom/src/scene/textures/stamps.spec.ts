import type { HostedScene } from "@fz/phaser/host";
import { circle } from "@fz/phaser/shapes";
import { type SceneRun, canvasTexture, runBareScene } from "@fz/phaser/testing";
import type { GameObjects } from "phaser";
import { imagesShown } from "../../testing/images_shown";
import { type StampShape, Stamps } from "./stamps";
import { PartTextures, fitted } from "./textures";

/** A disc about its middle, as large as the size it is handed. */
const DISC: StampShape = {
  name: "disc",
  art: (radius, white) => [circle({ x: 0, y: 0 }, radius, { color: white })],
};

/** A color a stamp is tinted. */
const INK = 0x336699;

/** Describes stamps drawn in a bare scene, and the cache they are painted through. */
interface Stamped {
  readonly run: SceneRun<HostedScene>;
  readonly layer: GameObjects.Container;
  readonly stamps: Stamps;
  readonly textures: PartTextures;
}

/** Runs a bare scene until the test finishes, and returns a pool of so many discs in a layer of it. */
async function stampsOf(most = 3): Promise<Stamped> {
  const run = await runBareScene();
  onTestFinished(() => {
    run.destroy();
  });
  const layer = run.scene.add.container();
  const textures = new PartTextures(run.scene, "part", {
    count: 10,
    pixels: 1_000_000,
  });
  return {
    run,
    layer,
    stamps: new Stamps(run.scene, layer, most, DISC),
    textures,
  };
}

/** Returns where a point of a disc painted at a size and a scale, in its own units, lands in the layer of the image that shows it. */
function landsAt(
  image: GameObjects.Image,
  size: number,
  scale: number,
  [x, y]: readonly [number, number],
): readonly [number, number] {
  const fit = fitted(DISC.art(size, INK), scale);
  const point = image
    .getLocalTransformMatrix()
    .transformPoint(
      fit.x + x * scale - image.displayOriginX,
      fit.y + y * scale - image.displayOriginY,
    );
  return [point.x, point.y];
}

describe("Stamps", () => {
  it("shows none until one is drawn", async () => {
    const { layer } = await stampsOf();

    expect(imagesShown(layer)).toHaveLength(0);
  });

  it("paints its shape at the size and the scale it begins at", async () => {
    const { run, layer, stamps, textures } = await stampsOf();

    stamps.begin(textures, 2, 10);
    stamps.draw(0, 0, 0, 0, 0.5, 0.5, INK, 1);

    const [image] = imagesShown(layer);
    if (image === undefined) throw new Error("No stamp shows.");
    const texture = canvasTexture(run.scene, image.texture.key);
    const fit = fitted(DISC.art(10, INK), 2);
    expect([texture.width, texture.height]).toEqual([fit.width, fit.height]);
  });

  it("keeps its painting while it begins at the same size and scale", async () => {
    const { run, textures } = await stampsOf();
    const art = vi.fn(DISC.art);
    const stamps = new Stamps(run.scene, run.scene.add.container(), 1, {
      ...DISC,
      art,
    });
    stamps.begin(textures, 2, 10);
    textures.nextFrame();

    stamps.begin(textures, 2, 10);

    expect(art).toHaveBeenCalledOnce();
  });

  it("lays a stamp with its middle at its place, its shape stretched across and down by its shares", async () => {
    const { layer, stamps, textures } = await stampsOf();
    stamps.begin(textures, 2, 10);

    stamps.draw(0, 30, 40, 0, 0.5, 0.25, INK, 1);

    const [image] = imagesShown(layer);
    if (image === undefined) throw new Error("No stamp shows.");
    expect([
      landsAt(image, 10, 2, [0, 0]),
      landsAt(image, 10, 2, [10, 0]),
      landsAt(image, 10, 2, [0, 10]),
    ]).toEqual([
      [expect.closeTo(30), expect.closeTo(40)],
      [expect.closeTo(35), expect.closeTo(40)],
      [expect.closeTo(30), expect.closeTo(42.5)],
    ]);
  });

  it("turns, tints and fades a stamp as it is drawn", async () => {
    const { layer, stamps, textures } = await stampsOf();
    stamps.begin(textures, 2, 10);

    stamps.draw(0, 0, 0, Math.PI / 6, 0.5, 0.5, INK, 0.4);

    const [image] = imagesShown(layer);
    expect([image?.rotation, image?.tint, image?.alpha]).toEqual([
      expect.closeTo(Math.PI / 6),
      INK,
      expect.closeTo(0.4),
    ]);
  });

  it("hides the stamps a frame leaves undrawn", async () => {
    const { layer, stamps, textures } = await stampsOf();
    stamps.begin(textures, 2, 10);
    stamps.draw(0, 0, 0, 0, 0.5, 0.5, INK, 1);
    stamps.draw(1, 0, 0, 0, 0.5, 0.5, INK, 1);
    stamps.end(2);

    stamps.begin(textures, 2, 10);
    stamps.draw(0, 0, 0, 0, 0.5, 0.5, INK, 1);
    stamps.end(1);

    expect(imagesShown(layer)).toHaveLength(1);
  });

  it("hides its container while it draws none", async () => {
    const { stamps, textures } = await stampsOf();
    stamps.begin(textures, 2, 10);
    stamps.draw(0, 0, 0, 0, 0.5, 0.5, INK, 1);
    stamps.end(1);

    stamps.end(0);

    expect(stamps.container.visible).toBe(false);
  });

  it.each([
    ["at another scale", 3, 10],
    ["at another size", 2, 12],
  ])("paints its shape again %s", async (_, scale, size) => {
    const { layer, stamps, textures } = await stampsOf();
    stamps.begin(textures, 2, 10);
    stamps.draw(0, 0, 0, 0, 0.5, 0.5, INK, 1);
    stamps.end(1);
    textures.nextFrame();

    stamps.begin(textures, scale, size);
    stamps.draw(0, 0, 0, 0, 0.5, 0.5, INK, 1);

    const [image] = imagesShown(layer);
    if (image === undefined) throw new Error("No stamp shows.");
    expect(landsAt(image, size, scale, [size, 0])).toEqual([
      expect.closeTo(size / 2),
      expect.closeTo(0),
    ]);
  });

  it("throws where it draws a stamp before a frame begins", async () => {
    const { stamps } = await stampsOf();

    expect(() => {
      stamps.draw(0, 0, 0, 0, 0.5, 0.5, INK, 1);
    }).toThrow(Error);
  });

  it("throws where it draws more stamps than its pool holds", async () => {
    const { stamps, textures } = await stampsOf(1);
    stamps.begin(textures, 2, 10);

    expect(() => {
      stamps.draw(1, 0, 0, 0, 0.5, 0.5, INK, 1);
    }).toThrow(RangeError);
  });
});
