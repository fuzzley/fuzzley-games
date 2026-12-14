import type { PixelRect } from "@fz/phaser/layout";
import { imagesIn } from "@fz/phaser/testing";
import { GameObjects } from "phaser";
import { SHAKE_COST } from "../../rules/game/scoring";
import { ATLAS } from "../atlas";
import { gameOn } from "../../testing/game_on";
import { SceneShell, startBoard } from "../../testing/scene_shell";
import type { FrameName } from "../../view/art/frame_names";
import type { FuzzDumpScene } from "../fuzz_dump_scene";

/** Returns the images of a frame the scene shows. */
function showing(
  scene: FuzzDumpScene,
  frame: FrameName,
): readonly GameObjects.Image[] {
  return imagesIn(scene).filter(
    (image) => image.visible && image.frame.name === frame,
  );
}

/** Returns how many device pixels down an image shows, as its crop last cut it down, or its whole height. */
type ShownHeight = (image: GameObjects.Image) => number;

/**
 * Watches the crops images are set to from now on, till the test finishes,
 * and returns how far down each shows, as its last crop cut it.
 */
function watchCrops(): ShownHeight {
  const setCrop = vi.spyOn(GameObjects.Image.prototype, "setCrop");
  onTestFinished(() => {
    setCrop.mockRestore();
  });
  return (image) => {
    const { contexts, calls } = setCrop.mock;
    let last: (typeof calls)[number] | undefined;
    contexts.forEach((context, index) => {
      if (context === image) last = calls[index];
    });
    const height = last?.[3];
    return typeof height === "number" ? height : image.height;
  };
}

/** Returns where a run of tiles covers, from the first's top left to the last's foot, as each shows. */
function coveredBy(
  tiles: readonly GameObjects.Image[],
  shown: ShownHeight,
): PixelRect {
  const tops = tiles.map(({ y }) => y);
  const feet = tiles.map((tile) => tile.y + shown(tile));
  const first = tiles[0];
  return {
    x: first?.x ?? 0,
    y: Math.min(...tops),
    width: first?.width ?? 0,
    height: Math.max(...feet) - Math.min(...tops),
  };
}

/** Returns the tiles of a frame the scene shows at a place across. */
function tilesAt(
  scene: FuzzDumpScene,
  frame: FrameName,
  x: number,
): readonly GameObjects.Image[] {
  return showing(scene, frame).filter((image) => image.x === x);
}

/** Returns a shell whose game has a meter as full as given, out of the static a shake costs, and no clump in play. */
function withStatic(static_: number): SceneShell {
  const game = gameOn(["........"], null);
  game.static = static_;
  return new SceneShell(game);
}

/** The rails, by the side of the tray each stands. */
const SIDES = ["left", "right"] as const;

/** Returns whether an image lies in a rail's room. */
function inRail(rail: PixelRect): (image: GameObjects.Image) => boolean {
  return ({ x }) => x >= rail.x && x < rail.x + rail.width;
}

/** Describes what of a rail the scene shows: its round top's places, its static's run and its empty run, each as far down as it shows. */
interface RailDrawn {
  readonly top: readonly number[];
  readonly fill: { readonly y: number; readonly height: number };
  readonly empty: { readonly y: number; readonly foot: number };
}

/** Returns what of a rail on a side of the tray the scene shows. */
function railDrawn(
  scene: FuzzDumpScene,
  side: (typeof SIDES)[number],
  shown: ShownHeight,
): RailDrawn {
  const within = inRail(scene.layout.rails[side]);
  const fill = showing(scene, "rail-fill").filter(within);
  const empty = coveredBy(showing(scene, "rail").filter(within), shown);
  const filled = coveredBy(fill, shown);
  return {
    top: showing(scene, "rail-fill-end")
      .filter(within)
      .map(({ y }) => y),
    fill:
      fill.length === 0
        ? { y: 0, height: 0 }
        : { y: filled.y, height: filled.height },
    empty: { y: empty.y, foot: empty.y + empty.height },
  };
}

/** Returns an image's place among what its layer draws, back to front. */
function orderOf(image: GameObjects.Image): number {
  return image.displayList.getIndex(image);
}

describe("TrayPainter", () => {
  describe("the lanes", () => {
    it("lays every other column's lane, from the second, from the rim to the floor", async () => {
      const shown = watchCrops();
      const { scene } = await startBoard(withStatic(0));

      const { lanes } = scene.layout;
      expect(
        [1, 3, 5, 7].map((column) =>
          coveredBy(tilesAt(scene, "lane", lanes[column]?.x ?? -1), shown),
        ),
      ).toEqual(
        [1, 3, 5, 7].map((column) => ({
          ...lanes[column],
          width: scene.layout.square,
        })),
      );
    });

    it("lays no lane in the first column, nor in every other from it", async () => {
      const { scene } = await startBoard(withStatic(0));

      expect(showing(scene, "lane").map(({ x }) => x)).not.toContain(
        scene.layout.lanes[0]?.x,
      );
    });

    it("lights the lanes under the clump in play, whole columns from the rim to the floor", async () => {
      const shell = new SceneShell(
        gameOn(["........"], { shape: "square", turn: 0, at: { x: 2, y: 0 } }),
      );

      const shown = watchCrops();
      const { scene } = await startBoard(shell);

      const lit = showing(scene, "lane-lit");
      const { lanes } = scene.layout;
      expect({
        columns: [...new Set(lit.map(({ x }) => x))].sort((a, b) => a - b),
        covered: coveredBy(
          tilesAt(scene, "lane-lit", lanes[2]?.x ?? -1),
          shown,
        ),
      }).toEqual({
        columns: [lanes[2]?.x, lanes[3]?.x],
        covered: { ...lanes[2], width: scene.layout.square },
      });
    });
  });

  describe("the rails", () => {
    it("shows each rail empty from its top to the floor while the meter is empty", async () => {
      const shown = watchCrops();
      const { scene } = await startBoard(withStatic(0));

      const { rails } = scene.layout;
      expect(
        SIDES.map((side) => {
          const drawn = railDrawn(scene, side, shown);
          return {
            empty: drawn.empty,
            static: drawn.top.length + drawn.fill.height,
          };
        }),
      ).toEqual(
        SIDES.map((side) => ({
          empty: { y: rails[side].y, foot: rails[side].y + rails[side].height },
          static: 0,
        })),
      );
    });

    it("centers each empty rail in its room, as wide as the atlas bakes it", async () => {
      const { scene } = await startBoard(withStatic(0));

      const empty = scene.textures.getFrame(ATLAS, "rail").width;
      const { rails } = scene.layout;
      expect(
        SIDES.map((side) => [
          ...new Set(
            showing(scene, "rail")
              .filter(inRail(rails[side]))
              .map(({ x }) => x),
          ),
        ]),
      ).toEqual(
        SIDES.map((side) => [rails[side].x + (rails[side].width - empty) / 2]),
      );
    });

    it("fills each rail with the static as high as the meter, its round top inside, the empty rail only above it", async () => {
      const shown = watchCrops();
      const { scene } = await startBoard(withStatic(SHAKE_COST / 2));

      const top = scene.textures.getFrame(ATLAS, "rail-fill-end").height;
      expect(SIDES.map((side) => railDrawn(scene, side, shown))).toEqual(
        SIDES.map((side) => {
          const standing = scene.frame.railStatic[side];
          const foot = standing.y + standing.height;
          return {
            top: [standing.y],
            fill: { y: standing.y + top, height: foot - standing.y - top },
            empty: { y: scene.layout.rails[side].y, foot: standing.y },
          };
        }),
      );
    });

    it("shows the static, its round top and all, as strong as the frame says while the meter fills", async () => {
      const { scene } = await startBoard(withStatic(SHAKE_COST / 2));

      const static_ = [
        ...showing(scene, "rail-fill"),
        ...showing(scene, "rail-fill-end"),
      ];
      expect(new Set(static_.map(({ alpha }) => alpha))).toEqual(
        new Set([scene.frame.railStaticAlpha]),
      );
    });

    it("shows the static whole once the meter is full", async () => {
      const { scene } = await startBoard(withStatic(SHAKE_COST));

      const static_ = [
        ...showing(scene, "rail-fill"),
        ...showing(scene, "rail-fill-end"),
      ];
      expect(new Set(static_.map(({ alpha }) => alpha))).toEqual(new Set([1]));
    });

    it("cuts the last tile of a run down where its length ends", async () => {
      const shown = watchCrops();
      const { scene } = await startBoard(withStatic(0));

      const { left } = scene.layout.rails;
      const empty = showing(scene, "rail").filter(inRail(left));
      const last = empty.reduce((low, tile) => (tile.y > low.y ? tile : low));
      expect({
        cropped: shown(last) < last.height,
        foot: last.y + shown(last),
      }).toEqual({ cropped: true, foot: left.y + left.height });
    });

    it("sets each knob on the middle of its rail's top, empty until the meter is full", async () => {
      const { scene } = await startBoard(withStatic(SHAKE_COST - 1));

      const { left, right } = scene.layout.rails;
      expect(showing(scene, "rail-knob").map(({ x, y }) => ({ x, y }))).toEqual(
        [
          { x: left.x + left.width / 2, y: left.y },
          { x: right.x + right.width / 2, y: right.y },
        ],
      );
    });

    it("shows the knobs full once the meter is full", async () => {
      const { scene } = await startBoard(withStatic(SHAKE_COST));

      expect([
        showing(scene, "rail-knob").length,
        showing(scene, "rail-knob-full").length,
      ]).toEqual([0, 2]);
    });
  });

  it("lays the floor under the tray and both rails", async () => {
    const { scene } = await startBoard();

    const [floor] = showing(scene, "floor");
    expect({ x: floor?.x, y: floor?.y, width: floor?.width }).toEqual({
      x: scene.layout.floor.x,
      y: scene.layout.floor.y,
      width: scene.layout.floor.width,
    });
  });

  it("lays the rim's line on the line between the sky and the tray", async () => {
    const { scene } = await startBoard();

    const [rim] = showing(scene, "rim");
    const { tray } = scene.layout;
    expect({
      x: rim?.x,
      above: tray.y - (rim?.y ?? 0),
      below: (rim?.y ?? 0) + (rim?.height ?? 0) - tray.y,
    }).toEqual({
      x: tray.x,
      above: Math.floor((rim?.height ?? 0) / 2),
      below: Math.ceil((rim?.height ?? 0) / 2),
    });
  });

  it("draws the rim over every lane, and each knob over its rail's tiles", async () => {
    const { scene } = await startBoard(withStatic(SHAKE_COST / 2));

    const lanes = showing(scene, "lane").map(orderOf);
    const knobs = SIDES.map((side) => {
      const within = inRail(scene.layout.rails[side]);
      const tiles = (["rail", "rail-fill"] as const).flatMap((frame) =>
        showing(scene, frame).filter(within).map(orderOf),
      );
      const [knob] = showing(scene, "rail-knob").filter(
        ({ x }) =>
          x === scene.layout.rails[side].x + scene.layout.rails[side].width / 2,
      );
      return knob !== undefined && orderOf(knob) > Math.max(...tiles);
    });
    expect({
      rim: orderOf(scene.tray.rim) > Math.max(...lanes),
      knobs,
    }).toEqual({ rim: true, knobs: [true, true] });
  });
});
