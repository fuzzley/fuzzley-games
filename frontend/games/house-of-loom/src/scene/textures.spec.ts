import { type PaintCommand, circle } from "@fz/phaser/shapes";
import { type SceneRun, canvasTexture, runBareScene } from "@fz/phaser/testing";
import type { HostedScene } from "@fz/phaser/host";
import { paintTexture } from "@fz/phaser/scene";
import { PartTextures, type TextureLimits } from "./textures";

/** A palette, which the cache tells from another by itself alone. */
const PALETTE = {};

/** Limits too wide for any spec to reach. */
const WIDE: TextureLimits = { count: 10, pixels: 1_000_000 };

/** Returns a disc of a radius about the origin, in a color. */
function disc(radius: number, color = 0x224466): () => readonly PaintCommand[] {
  return () => [circle({ x: 0, y: 0 }, radius, { color })];
}

/** Runs a bare scene until the test finishes, and returns a cache of textures in it under limits. */
async function texturesIn(limits: TextureLimits = WIDE): Promise<{
  readonly run: SceneRun<HostedScene>;
  readonly cache: PartTextures;
}> {
  const run = await runBareScene();
  onTestFinished(() => {
    run.destroy();
  });
  return { run, cache: new PartTextures(run.scene, "part", limits) };
}

describe("PartTextures", () => {
  describe("a part painted", () => {
    it("is painted into a texture just large enough at its scale, with a little room about it", async () => {
      const { run, cache } = await texturesIn();

      const painted = cache.paint("dot", PALETTE, 2, disc(5));

      const texture = canvasTexture(run.scene, painted.key);
      expect([texture.width, texture.height]).toEqual([24, 24]);
    });

    it("is painted, where an area is given, into a texture just large enough for what of it lies inside", async () => {
      const { run, cache } = await texturesIn();

      const painted = cache.paint("dot", PALETTE, 2, disc(5), {
        x: 0,
        y: -10,
        width: 20,
        height: 13,
      });

      const texture = canvasTexture(run.scene, painted.key);
      expect([texture.width, texture.height, painted.x, painted.y]).toEqual([
        14, 20, 2, 12,
      ]);
    });

    it("is painted as a texture of its padding alone where none of it lies inside the area given", async () => {
      const { cache } = await texturesIn();

      const painted = cache.paint("dot", PALETTE, 2, disc(5), {
        x: 20,
        y: 20,
        width: 10,
        height: 10,
      });

      expect([painted.width, painted.height]).toEqual([4, 4]);
    });

    it("says where its origin lies in its texture", async () => {
      const { cache } = await texturesIn();

      const painted = cache.paint("dot", PALETTE, 2, disc(5));

      expect([painted.x, painted.y, painted.scale]).toEqual([12, 12, 2]);
    });

    it("is painted in its colors", async () => {
      const { run, cache } = await texturesIn();

      const painted = cache.paint("dot", PALETTE, 2, disc(5, 0x445566));

      expect(canvasTexture(run.scene, painted.key).getContext().fillStyle).toBe(
        "rgba(68,85,102,1)",
      );
    });

    it("is painted once, and kept, at the same palette and scale", async () => {
      const { cache } = await texturesIn();
      const painted = cache.paint("dot", PALETTE, 2, disc(5));
      const art = vi.fn(disc(5));

      const again = cache.paint("dot", PALETTE, 2, art);

      expect({
        same: again === painted,
        painted: art.mock.calls.length,
      }).toEqual({ same: true, painted: 0 });
    });

    it.each([
      ["in another palette", {}, 2],
      ["at another scale", PALETTE, 3],
    ])("is painted again %s", async (_, palette, scale) => {
      const { cache } = await texturesIn();
      const painted = cache.paint("dot", PALETTE, 2, disc(5));

      const again = cache.paint("dot", palette, scale, disc(5));

      expect(again.key).not.toBe(painted.key);
    });

    it("is painted as a texture of a pixel or so where it paints nothing", async () => {
      const { cache } = await texturesIn();

      const painted = cache.paint("nothing", PALETTE, 2, () => []);

      expect([painted.width, painted.height]).toEqual([4, 4]);
    });
  });

  it("holds no part another cache painted", async () => {
    const { run, cache } = await texturesIn();
    const other = new PartTextures(run.scene, "other", WIDE);

    const painted = other.paint("dot", PALETTE, 2, disc(5));

    expect(cache.keep(painted)).toBe(false);
  });

  describe("its limits", () => {
    it("lets go of the part shown least recently to keep to its count", async () => {
      const { cache } = await texturesIn({ count: 2, pixels: 1_000_000 });
      const first = cache.paint("first", PALETTE, 1, disc(5));
      cache.nextFrame();
      const second = cache.paint("second", PALETTE, 1, disc(5));
      cache.nextFrame();

      cache.paint("third", PALETTE, 1, disc(5));

      expect([cache.keep(first), cache.keep(second)]).toEqual([false, true]);
    });

    it("keeps a part kept since it was painted before one painted after it", async () => {
      const { cache } = await texturesIn({ count: 2, pixels: 1_000_000 });
      const first = cache.paint("first", PALETTE, 1, disc(5));
      cache.nextFrame();
      const second = cache.paint("second", PALETTE, 1, disc(5));
      cache.nextFrame();
      cache.keep(first);
      cache.nextFrame();

      cache.paint("third", PALETTE, 1, disc(5));

      expect([cache.keep(first), cache.keep(second)]).toEqual([true, false]);
    });

    it("lets go of parts shown least recently to keep to its pixels", async () => {
      const { cache } = await texturesIn({ count: 10, pixels: 2000 });
      const first = cache.paint("first", PALETTE, 1, disc(10));
      const second = cache.paint("second", PALETTE, 1, disc(10));
      cache.nextFrame();

      cache.paint("third", PALETTE, 1, disc(20));

      expect([cache.keep(first), cache.keep(second)]).toEqual([false, false]);
    });

    it("holds every part a frame shows, past its limits", async () => {
      const { cache } = await texturesIn({ count: 1, pixels: 1_000_000 });
      const first = cache.paint("first", PALETTE, 1, disc(5));

      const second = cache.paint("second", PALETTE, 1, disc(5));

      expect({
        kept: cache.keep(first),
        apart: first.key !== second.key,
        count: cache.count,
      }).toEqual({ kept: true, apart: true, count: 2 });
    });

    it("counts a texture held for another among its textures and pixels", async () => {
      const { cache } = await texturesIn();
      cache.paint("dot", PALETTE, 2, disc(5));

      cache.hold("fur", 10, 20);

      expect([cache.count, cache.pixels]).toEqual([2, 24 * 24 + 200]);
    });

    it("counts a texture held for another among those its count holds", async () => {
      const { cache } = await texturesIn({ count: 2, pixels: 1_000_000 });
      const first = cache.paint("first", PALETTE, 1, disc(5));
      cache.hold("fur", 1, 1);
      cache.nextFrame();

      cache.paint("second", PALETTE, 1, disc(5));

      expect(cache.keep(first)).toBe(false);
    });

    it("lets go of parts to make room for a texture held for another", async () => {
      const { cache } = await texturesIn({ count: 10, pixels: 1000 });
      const first = cache.paint("first", PALETTE, 1, disc(10));
      cache.hold("fur", 20, 20);
      cache.nextFrame();

      cache.paint("second", PALETTE, 1, disc(1));

      expect(cache.keep(first)).toBe(false);
    });
  });

  describe("a part let go", () => {
    it("leaves its texture a pixel of nothing until another part is painted there", async () => {
      const { run, cache } = await texturesIn({ count: 10, pixels: 2000 });
      cache.paint("first", PALETTE, 1, disc(10));
      const second = cache.paint("second", PALETTE, 1, disc(10));
      cache.nextFrame();

      cache.paint("third", PALETTE, 1, disc(20));

      const texture = canvasTexture(run.scene, second.key);
      expect([texture.width, texture.height]).toEqual([1, 1]);
    });

    it("leaves its texture to the next part painted, painted anew", async () => {
      const { cache } = await texturesIn({ count: 1, pixels: 1_000_000 });
      const first = cache.paint("first", PALETTE, 1, disc(5));
      cache.nextFrame();

      const second = cache.paint("second", PALETTE, 1, disc(5));

      expect({
        key: second.key === first.key,
        version: second.version > first.version,
      }).toEqual({ key: true, version: true });
    });

    it("is painted again once shown again", async () => {
      const { cache } = await texturesIn({ count: 1, pixels: 1_000_000 });
      cache.paint("first", PALETTE, 1, disc(5));
      cache.nextFrame();
      cache.paint("second", PALETTE, 1, disc(5));
      cache.nextFrame();
      const art = vi.fn(disc(5));

      cache.paint("first", PALETTE, 1, art);

      expect(art).toHaveBeenCalledOnce();
    });
  });

  describe("parts let go of by the start of their names", () => {
    it("are each part whose name starts so, and no other", async () => {
      const { cache } = await texturesIn();
      const wall = cache.paint("room:wall", PALETTE, 1, disc(5));
      const rug = cache.paint("room:rug", PALETTE, 2, disc(5));
      const hat = cache.paint("hat", PALETTE, 1, disc(5));
      cache.nextFrame();

      cache.letGoOf("room:");

      expect([
        cache.keep(wall),
        cache.keep(rug),
        cache.keep(hat),
        cache.count,
      ]).toEqual([false, false, true, 1]);
    });

    it("leave their textures a pixel of nothing", async () => {
      const { run, cache } = await texturesIn();
      const wall = cache.paint("room:wall", PALETTE, 1, disc(10));
      cache.nextFrame();

      cache.letGoOf("room:");

      const texture = canvasTexture(run.scene, wall.key);
      expect([texture.width, texture.height]).toEqual([1, 1]);
    });

    it("are none the frame has shown", async () => {
      const { cache } = await texturesIn();
      cache.paint("room:wall", PALETTE, 1, disc(5));
      cache.nextFrame();
      const rug = cache.paint("room:rug", PALETTE, 1, disc(5));

      cache.letGoOf("room:");

      expect([cache.keep(rug), cache.count]).toEqual([true, 1]);
    });
  });

  describe("parts let go of as another fuzzball takes the stage", () => {
    it("are each part the frame hasn't shown", async () => {
      const { cache } = await texturesIn();
      const hat = cache.paint("hat", PALETTE, 1, disc(5));
      const wall = cache.paint("room:wall", PALETTE, 1, disc(5));
      cache.nextFrame();
      const rug = cache.paint("room:rug", PALETTE, 1, disc(5));

      cache.letGoOfUnshown();

      expect([
        cache.keep(hat),
        cache.keep(wall),
        cache.keep(rug),
        cache.count,
      ]).toEqual([false, false, true, 1]);
    });

    it("leave their textures a pixel of nothing", async () => {
      const { run, cache } = await texturesIn();
      const hat = cache.paint("hat", PALETTE, 1, disc(10));
      cache.nextFrame();

      cache.letGoOfUnshown();

      const texture = canvasTexture(run.scene, hat.key);
      expect([texture.width, texture.height]).toEqual([1, 1]);
    });
  });

  it("paints each texture again as it was last painted once a lost context is restored", async () => {
    const { run, cache } = await texturesIn();
    const painted = cache.paint("dot", PALETTE, 2, disc(5, 0x445566));
    const context = canvasTexture(run.scene, painted.key).getContext();
    context.fillStyle = "none";
    await run.loseContext();

    await run.restoreContext();

    expect(context.fillStyle).toBe("rgba(68,85,102,1)");
  });

  it("lets go of its textures, and those it held for another, as the scene ends", async () => {
    const { run, cache } = await texturesIn();
    const painted = cache.paint("dot", PALETTE, 2, disc(5));
    paintTexture(run.scene, "fur", 1, 1, []);
    cache.hold("fur", 1, 1);

    run.game.scene.remove(run.scene.key);

    expect([
      run.game.textures.exists(painted.key),
      run.game.textures.exists("fur"),
    ]).toEqual([false, false]);
  });
});
