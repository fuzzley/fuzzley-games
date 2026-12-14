import { itemAt } from "@fz/core/records";
import { BakedAtlas } from "@fz/phaser/scene";
import type { Point } from "@fz/phaser/shapes";
import { runBareScene } from "@fz/phaser/testing";
import { GameObjects } from "phaser";
import { SHAKE_COST } from "../../rules/game/scoring";
import { gameOn } from "../../testing/game_on";
import { LIGHT, SceneShell, startBoard } from "../../testing/scene_shell";
import { boltLookOf, SPARK_HALO_ALPHA } from "../../view/art/static";
import type { EffectDraw } from "../../view/board/frame";
import { BOARD_ATLAS } from "../atlas";
import { StaticPainter } from "./static_painter";

/** Returns how wide an image shows, as its crop last cut it: a crop's width, for one cropped. */
type CroppedWidth = (image: GameObjects.Image) => number | undefined;

/** Watches the crops images are set to from now on, till the test finishes, and returns how wide each last cut its image. */
function watchCropWidths(): CroppedWidth {
  const setCrop = vi.spyOn(GameObjects.Image.prototype, "setCrop");
  onTestFinished(() => {
    setCrop.mockRestore();
  });
  return (image) => {
    const { contexts, calls } = setCrop.mock;
    const index = contexts.lastIndexOf(image);
    const width = index === -1 ? undefined : calls[index]?.[2];
    return typeof width === "number" ? width : undefined;
  };
}

/** The scale the bare scene's art is baked at. */
const SCALE = { unit: 40, pixelRatio: 1 } as const;

/** Describes a static painter in a scene of its own, and the atlas it draws from. */
interface Bare {
  readonly painter: StaticPainter;
  readonly atlas: BakedAtlas<typeof LIGHT>;
}

/** Returns a static painter in a scene of its own, the atlas baked at {@link SCALE}, till the test finishes. */
async function barePainter(): Promise<Bare> {
  const run = await runBareScene();
  onTestFinished(() => {
    run.destroy();
  });
  const { scene } = run;
  const atlas = new BakedAtlas(scene, BOARD_ATLAS, LIGHT, SCALE);
  return {
    painter: new StaticPainter(scene, scene.add.layer(), atlas.scale),
    atlas,
  };
}

/** A bolt along a row, from 100 across to 400, its head come halfway, as a spec changes it. */
function boltOf(
  changes: Partial<Extract<EffectDraw, { what: "bolt" }>> = {},
): EffectDraw {
  return {
    what: "bolt",
    frame: "bolt-0",
    from: { x: 100, y: 200 },
    to: { x: 400, y: 200 },
    head: { x: 250, y: 200 },
    alpha: 1,
    ...changes,
  };
}

/** A spark over a rail's top at a place, so strong. */
function sparkAt(at: Point, alpha = 1): EffectDraw {
  return { what: "spark", spark: "rail", at, alpha };
}

describe("StaticPainter", () => {
  it("sets a bolt's start in its frame where the bolt starts", async () => {
    const { painter } = await barePainter();

    painter.draw([boltOf()]);

    const bolt = itemAt(painter.bolts, 0);
    const { start } = boltLookOf(SCALE);
    expect([
      bolt?.x,
      bolt?.y,
      bolt?.displayOriginX,
      bolt?.displayOriginY,
    ]).toEqual([100, 200, start.x, start.y]);
  });

  it("turns a bolt toward where it runs", async () => {
    const { painter } = await barePainter();

    painter.draw([
      boltOf({ to: { x: 100, y: 500 }, head: { x: 100, y: 300 } }),
    ]);

    expect(itemAt(painter.bolts, 0).rotation).toBeCloseTo(Math.PI / 2, 9);
  });

  it("cuts a bolt off at its head", async () => {
    const widthOf = watchCropWidths();
    const { painter } = await barePainter();

    painter.draw([boltOf()]);

    expect(widthOf(itemAt(painter.bolts, 0))).toBe(
      boltLookOf(SCALE).start.x + 150,
    );
  });

  it("hides a bolt it showed once its head is behind where its line starts", async () => {
    const { painter } = await barePainter();
    painter.draw([boltOf()]);

    painter.draw([boltOf({ head: { x: 90, y: 200 } })]);

    expect(itemAt(painter.bolts, 0).visible).toBe(false);
  });

  it("takes where a bolt starts in its frame anew once the art is baked at a new scale", async () => {
    const { painter, atlas } = await barePainter();
    const scale = { unit: 60, pixelRatio: 1 };
    atlas.bakeFor(LIGHT, scale);

    painter.paint(atlas.scale);
    painter.draw([boltOf()]);

    expect(itemAt(painter.bolts, 0).displayOriginX).toBe(
      boltLookOf(scale).start.x,
    );
  });

  it("shows a spark as its halo at part strength and its core, both where it is", async () => {
    const { painter } = await barePainter();

    painter.draw([sparkAt({ x: 50, y: 60 }, 0.5)]);

    const { halo, core } = itemAt(painter.sparks, 0);
    expect(
      [halo, core].map((image) => ({
        frame: image.frame.name,
        at: [image.x, image.y],
        alpha: image.alpha,
      })),
    ).toEqual([
      { frame: "spark-rail-halo", at: [50, 60], alpha: 0.5 * SPARK_HALO_ALPHA },
      { frame: "spark-rail-core", at: [50, 60], alpha: 0.5 },
    ]);
  });

  it("draws the bolts beneath the sparks' halos, and the halos beneath their cores", async () => {
    const { painter } = await barePainter();

    painter.draw([boltOf(), sparkAt({ x: 250, y: 200 })]);

    const bolt = itemAt(painter.bolts, 0);
    const { halo, core } = itemAt(painter.sparks, 0);
    expect(bolt.depth < halo.depth && halo.depth < core.depth).toBe(true);
  });

  it("hides the bolts and sparks a frame no longer draws", async () => {
    const { painter } = await barePainter();
    painter.draw([
      boltOf(),
      boltOf(),
      sparkAt({ x: 1, y: 1 }),
      sparkAt({ x: 2, y: 2 }),
    ]);

    painter.draw([boltOf(), sparkAt({ x: 1, y: 1 })]);

    expect({
      bolts: painter.bolts.filter(({ visible }) => visible).length,
      sparks: painter.sparks.filter(({ core }) => core.visible).length,
    }).toEqual({ bolts: 1, sparks: 1 });
  });

  it("makes more bolts for a frame that draws more than it was made for", async () => {
    const { painter } = await barePainter();

    painter.draw(Array.from({ length: 6 }, () => boltOf()));

    expect(painter.bolts.filter(({ visible }) => visible)).toHaveLength(6);
  });

  it("makes more sparks for a frame that draws more than it was made for", async () => {
    const { painter } = await barePainter();

    painter.draw(Array.from({ length: 8 }, () => sparkAt({ x: 1, y: 1 })));

    expect(painter.sparks.filter(({ core }) => core.visible)).toHaveLength(8);
  });

  it("draws the sparks over full rails where the frame has them", async () => {
    const game = gameOn(["........"], null);
    game.static = SHAKE_COST;

    const { scene } = await startBoard(new SceneShell(game));

    const sparks = scene.frame.effects.flatMap((effect) =>
      effect.what === "spark" ? [[effect.at.x, effect.at.y]] : [],
    );
    expect({
      shown: scene.staticPainter.sparks
        .filter(({ core }) => core.visible)
        .map(({ core }) => [core.x, core.y]),
      overRails: sparks.length,
    }).toEqual({ shown: sparks, overRails: 2 });
  });
});
