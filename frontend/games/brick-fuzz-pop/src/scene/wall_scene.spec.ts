import { COLUMNS } from "@fz/brick-wall/rules/field";
import { cellAt } from "@fz/brick-wall/rules/grid";
import { wallFrom } from "@fz/brick-wall/rules/level_picture";
import { ATLAS, MOST_BAKED_UNIT } from "@fz/brick-wall/scene/atlas";
import { FIELD_BAKE } from "@fz/brick-wall/scene/field_painter";
import { WALL_BAKE } from "@fz/brick-wall/scene/wall_painter";
import { PIXEL_RATIOS } from "@fz/brick-wall/testing/art_frames";
import { marginInsets } from "@fz/brick-wall/testing/canvases";
import { STRAIGHT_UP } from "@fz/brick-wall/view/aim_settings";
import {
  FRAME_CSS_PX,
  type Place,
  bandPixels,
  fieldMetrics,
  lintelPixels,
  toCanvas,
} from "@fz/brick-wall/view/field_metrics";
import { recordOf } from "@fz/core/records";
import { type PixelRect, framePixels } from "@fz/phaser/layout";
import { atlasSize } from "@fz/phaser/shapes";
import {
  colorsOf,
  fillsIn,
  imagesIn,
  objectsIn,
  recordBakes,
  stampsIn,
  watchUploads,
} from "@fz/phaser/testing";
import { frameNamed, viewport } from "@fz/phaser/testing/pure";
import { type GameObjects, Textures } from "phaser";
import { BRICK_KIND_IDS } from "../rules/catalog/bricks";
import { WALL_LEGEND } from "../rules/levels/legend";
import { MOST_CHARGE } from "../rules/tuning";
import type { Brick, Wall } from "../rules/wall/wall";
import { looksOf } from "../testing/art_frames";
import { FLIGHT_FIXTURES } from "../testing/flight_fixtures";
import { brickLayers } from "../view/art/art";
import { atlasFrames } from "../view/art/atlas_frames";
import { FIELD_FRAMES, fieldFrames, flightFrames } from "../view/art/field_art";
import { FRAMES } from "../view/art/frames";
import {
  PICTURE_FRAMES,
  type Pictures,
  pictureFrames,
} from "../view/art/pictures";
import { wallPalette } from "../view/colors/palette";
import { SOUNDS } from "../view/effects/effects";
import type { RoundPlay } from "../view/round_play";
import type { FieldCommand } from "../view/steering/controls";
import { MOST_LAYERS, wallAtlasFrames } from "./atlas";
import spritemap from "./sounds/sounds.json";
import {
  type Board,
  CANVAS,
  type FakeShell,
  INSETS,
  LIGHT,
  PLAIN,
  PLAIN_BREAK,
  STRIKE_8,
  cameraOf,
  frameOf,
  layerPlaceOf,
  metricsAt,
  rectsIn,
  resizeTo,
  shapeAt,
  showing,
  startBoard,
  stillness,
} from "./testing/wall_scene_harness";
import type { WallScene } from "./wall_scene";

/** A dark palette, its roles each a color no other role takes. */
const DARK = wallPalette(
  {
    field: "#1c2329",
    fieldLine: "#3a444d",
    fieldText: "#eceff1",
    fieldMuted: "#9aa5ae",
    page: "#11161a",
    accent: "#e0b13a",
    danger: "#f47c74",
    warning: "#f39a4b",
  },
  "dark",
);

/** A round whose zap leaves the lower two-thirds clear, so the wall jumps three rows. */
const ZAP = FLIGHT_FIXTURES.zap;

/** Asks the scene for the pictures of the atlas as last baked, as How to play does as it opens. */
function askPictures(shell: FakeShell): Pictures {
  const pictures = shell.bakes.at(-1);
  if (!pictures) throw new Error("No bake yet.");
  return pictures();
}

/**
 * Returns the frames the wall's bake shows in a field row and column, from
 * the bottom of the stack up, as the commands it rendered since the board
 * started stamped and cleared them.
 */
function framesAt(board: Board, row: number, column: number): string[] {
  const { image } = board.scene.wall;
  const unit = image.width / COLUMNS;
  const depth = image.height / unit;
  const middle = { x: (column + 0.5) * unit, y: (depth - row - 0.5) * unit };
  let drawn: string[] = [];
  let shown: string[] = [];
  for (const command of board.baked(WALL_BAKE)) {
    if (command.kind === "render") shown = [...drawn];
    if (command.kind === "clear" && covers(command.rect, middle)) drawn = [];
    if (
      command.kind === "stamp" &&
      command.x === middle.x &&
      command.y === middle.y
    ) {
      drawn.push(command.frame);
    }
  }
  return shown;
}

/** Returns whether a clear's rectangle, or the whole bake where it names none, covers a place. */
function covers(rect: PixelRect | null, { x, y }: Place): boolean {
  return (
    rect === null ||
    (x >= rect.x &&
      x < rect.x + rect.width &&
      y >= rect.y &&
      y < rect.y + rect.height)
  );
}

/** Returns where the middle of a field row and column's cell shows on the canvas, as the wall's bake is shown. */
function placeAt(scene: WallScene, row: number, column: number): Place {
  const { image } = scene.wall;
  const unit = image.width / COLUMNS;
  const depth = image.height / unit;
  return {
    x: image.x + (column + 0.5) * unit,
    y: image.y + (depth - row - 0.5) * unit,
  };
}

/** Returns how many frames a wall's bricks stack in a field of a depth, each of which a bake stamped whole stamps. */
function wallStamps(wall: Wall, depth: number): number {
  let frames = 0;
  for (let row = 0; row < depth; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const brick = wall.bricks[cellAt(wall, column, row)];
      if (brick) frames += brickLayers(brick).length;
    }
  }
  return frames;
}

/** Returns where an image's top left lies on the canvas, and how large it shows. */
function rectOf(image: GameObjects.Image): PixelRect {
  return {
    x: image.x,
    y: image.y,
    width: image.displayWidth,
    height: image.displayHeight,
  };
}

/** Returns the brick at a wall cell, failing where there is none. */
function brickAt(wall: Wall, cell: number): Brick {
  const brick = wall.bricks[cell];
  if (!brick) throw new Error(`No brick at ${String(cell)}.`);
  return brick;
}

/** Returns the field column and row of each warning frame shown, from the floor. */
function framedIn(scene: WallScene): (readonly [number, number])[] {
  return scene.wall.warnings.flatMap((warning, at) =>
    warning.visible ? [[at % COLUMNS, Math.floor(at / COLUMNS)] as const] : [],
  );
}

/** Runs a board's frames until its shell's play is as asked, failing past a limit. */
function frameUntil(board: Board, reached: (play: RoundPlay) => boolean): void {
  for (let frame = 0; frame < 2000; frame++) {
    if (board.shell.play && reached(board.shell.play)) return;
    board.run.advance(16);
  }
  throw new Error("The play never got there.");
}

/** Returns whether the atlas holds a frame of a name. */
function atlasHas(scene: WallScene, name: string): boolean {
  return scene.textures.get(ATLAS).has(name);
}

describe("WallScene", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("each frame", () => {
    it("hands the shell the time each frame took", async () => {
      const { shell, run } = await startBoard();

      run.advance(60, 20);

      expect(shell.ticks.slice(-3)).toEqual([20, 20, 20]);
    });

    it("hands the shell the steering, the aim straight up, no charge and nothing let fly before the player steers", async () => {
      const { shell } = await startBoard();

      expect(shell.steers.at(-1)).toEqual({
        aim: STRAIGHT_UP,
        charge: 0,
        release: false,
        keyed: false,
        touch: false,
        touchX: 0,
        touchY: 0,
      });
    });

    it("says it is ready once it has drawn its first frame", async () => {
      const { run } = await startBoard();

      expect(run.ready).toBe(true);
    });
  });

  describe("the layout", () => {
    it("tells the shell where the field lies", async () => {
      const { shell } = await startBoard();

      expect(shell.layouts).toEqual([metricsAt()]);
    });

    it("lays the field out again when the canvas changes size", async () => {
      const board = await startBoard();

      resizeTo(board, 600, 500);

      expect(board.shell.layouts.at(-1)).toEqual(metricsAt(600, 500));
    });

    it("lays the field out again in a new shape", async () => {
      const { shell, run } = await startBoard();
      const deeper = { ...shell.fieldShape, depth: 12 };

      shell.fieldShape = deeper;
      run.advance(16);

      expect(shell.layouts.at(-1)).toEqual(
        fieldMetrics(viewport(CANVAS.width, CANVAS.height, 1, INSETS), deeper),
      );
    });

    it("lays the field out again as the chrome over it changes, in the shape it has", async () => {
      const { shell, run } = await startBoard();
      const roomy = marginInsets(24);

      shell.chrome = roomy;
      run.advance(16);

      expect(shell.layouts.at(-1)).toEqual(
        fieldMetrics(
          viewport(CANVAS.width, CANVAS.height, 1, roomy),
          shell.fieldShape,
        ),
      );
    });

    it("lays the field out again on a canvas resized mid-flight, in the shape it has, and paints it there", async () => {
      const { shell, run, scene } = await startBoard();
      const metrics = fieldMetrics(
        viewport(440, 400, 1, INSETS),
        shell.fieldShape,
      );

      run.game.scale.resize(440, 400);
      run.advance(16);

      expect({
        layout: shell.layouts.at(-1),
        ground: rectOf(scene.field.ground),
      }).toEqual({
        layout: metrics,
        ground: {
          x: metrics.x,
          y: metrics.y,
          width: metrics.width,
          height: metrics.height + bandPixels(shell.fieldShape, metrics.unit),
        },
      });
    });

    it("bakes the atlas again at a new pixel ratio, though the unit stays", async () => {
      const shape = { ...shapeAt(CANVAS.width, CANVAS.height), unit: 29 };
      const { shell, run } = await startBoard((each) => {
        each.fieldShape = shape;
      });
      const baked = shell.bakes.length;

      run.game.scale.displayScale.set(2, 2);
      shell.fieldShape = { ...shape, pixelRatio: 2 };
      run.advance(16);

      expect({
        unit: shell.layouts.at(-1)?.unit,
        ratio: shell.layouts.at(-1)?.pixelRatio,
        bakes: shell.bakes.length - baked,
      }).toEqual({ unit: 29, ratio: 2, bakes: 1 });
    });

    it("lays a field reshaped in the shell's tick out that frame", async () => {
      const board = await startBoard();
      const deeper = { ...board.shell.fieldShape, depth: 12 };
      board.shell.shapeAsked = deeper;

      board.run.advance(16);

      expect(framesAt(board, 11, 0)).toEqual([
        ...brickLayers(brickAt(PLAIN.start.wall, 6 * COLUMNS)),
      ]);
    });

    it("frames the camera on the field's frame, scrolled so the canvas's pixels are the world's, so nothing drawn shows past the frame", async () => {
      const { scene } = await startBoard();

      const frame = frameOf(scene);

      expect(cameraOf(scene)).toEqual({
        ...frame,
        scrollX: frame.x,
        scrollY: frame.y,
      });
    });

    it("frames the camera at the canvas's pixel ratio, around a frame as thick as the ratio makes it", async () => {
      const { shell, run, scene } = await startBoard();

      run.game.scale.displayScale.set(2, 2);
      shell.fieldShape = { ...shell.fieldShape, pixelRatio: 2 };
      run.advance(16);

      const frame = frameOf(scene);
      expect({
        frame: frame.width - (shell.layouts.at(-1)?.width ?? 0),
        camera: cameraOf(scene),
      }).toEqual({
        frame: 2 * framePixels(FRAME_CSS_PX, 2),
        camera: { ...frame, scrollX: frame.x, scrollY: frame.y },
      });
    });

    it("frames the camera again where the field is laid out again", async () => {
      const board = await startBoard();

      resizeTo(board, 600, 500);

      const frame = frameOf(board.scene);
      const { x, y, width, height, unit } = metricsAt(600, 500);
      const shape = shapeAt(600, 500);
      const lintel = lintelPixels(shape, unit);
      const band = bandPixels(shape, unit);
      expect({ frame, camera: cameraOf(board.scene) }).toEqual({
        frame: {
          x: x - FRAME_CSS_PX,
          y: y - lintel - FRAME_CSS_PX,
          width: width + 2 * FRAME_CSS_PX,
          height: lintel + height + band + 2 * FRAME_CSS_PX,
        },
        camera: { ...frame, scrollX: frame.x, scrollY: frame.y },
      });
    });

    it("lays the field out as it starts, on a canvas with no room yet too", async () => {
      const { shell } = await startBoard(undefined, { width: 20, height: 20 });

      expect(shell.layouts).toEqual([metricsAt(20, 20)]);
    });

    it("lays the field out once for a frame of no change", async () => {
      const { shell, run } = await startBoard();

      run.advance(48, 16);

      expect(shell.layouts).toHaveLength(1);
    });

    it("keeps its layout and its atlas while the canvas has no room inside its chrome", async () => {
      const board = await startBoard();
      const baked = board.shell.bakes.length;

      board.run.game.scale.resize(20, 20);
      board.run.advance(16);

      expect({
        layouts: board.shell.layouts,
        bakes: board.shell.bakes.length - baked,
      }).toEqual({ layouts: [metricsAt()], bakes: 0 });
    });

    it("lays the field out again once the canvas has room again", async () => {
      const board = await startBoard();
      board.run.game.scale.resize(20, 20);
      board.run.advance(16);

      resizeTo(board, 500, 500);

      expect(board.shell.layouts.at(-1)).toEqual(metricsAt(500, 500));
    });

    it("bakes the atlas again at a new unit", async () => {
      const board = await startBoard();

      resizeTo(board, 600, 600);

      expect(board.scene.textures.getFrame(ATLAS, "tile-0").width).toBe(
        metricsAt(600, 600).unit,
      );
    });

    it("has every image take up its frame anew at a new unit", async () => {
      const board = await startBoard();

      resizeTo(board, 600, 600);

      expect(
        imagesIn(board.scene)
          .filter(
            (image) =>
              image.width !== image.frame.width ||
              image.displayOriginX !== image.originX * image.frame.width,
          )
          .map((image) => image.frame.name),
      ).toEqual([]);
    });

    it("bakes once for a new unit and a new palette in the same frame", async () => {
      const board = await startBoard();
      const baked = board.shell.bakes.length;

      board.shell.colors = DARK;
      resizeTo(board, 600, 600);

      expect(board.shell.bakes.length - baked).toBe(1);
    });

    it("bakes the atlas at no more than its largest unit, and stamps a larger one's frames scaled up", async () => {
      const bakes = recordBakes(Textures.DynamicTexture.prototype);
      const board = await startBoard(undefined, { width: 1300, height: 1800 });
      const { unit } = metricsAt(1300, 1800);

      const [tile] = stampsIn(bakes(WALL_BAKE));

      expect({
        unit: unit > MOST_BAKED_UNIT,
        baked: board.scene.textures.getFrame(ATLAS, "tile-0").width,
        shown: (tile?.scale ?? 0) * MOST_BAKED_UNIT,
      }).toEqual({ unit: true, baked: MOST_BAKED_UNIT, shown: unit });
    });

    it("shows the field's dots scaled up with the wall's frames", async () => {
      const bakes = recordBakes(Textures.DynamicTexture.prototype);
      const { scene } = await startBoard(undefined, {
        width: 1300,
        height: 1800,
      });
      const scale = metricsAt(1300, 1800).unit / MOST_BAKED_UNIT;
      const [grid] = stampsIn(bakes(FIELD_BAKE));
      const [count] = scene.field.countDots;
      const edges = [
        grid?.x ?? Number.NaN,
        grid?.y ?? Number.NaN,
        ...(count
          ? [
              count.x - count.displayWidth / 2,
              count.x + count.displayWidth / 2,
              count.y - count.displayHeight / 2,
              count.y + count.displayHeight / 2,
            ]
          : []),
      ];

      // Baked at 128 px a unit, a grid dot is 7 px wide and a count's 18,
      // each shown scaled up to whole pixels, its edges on whole pixels.
      expect({
        scaledUp: scale > 1,
        sides: [grid?.scale, count?.displayWidth],
        offPixel: edges.filter((edge) => !Number.isInteger(edge)),
      }).toEqual({
        scaledUp: true,
        sides: [Math.round(7 * scale) / 7, Math.round(18 * scale)],
        offPixel: [],
      });
    });

    it("bakes nothing again for a new unit past its largest", async () => {
      const board = await startBoard(undefined, { width: 1300, height: 1800 });
      const baked = board.shell.bakes.length;

      resizeTo(board, 1400, 1900);

      expect({
        unit: metricsAt(1400, 1900).unit > metricsAt(1300, 1800).unit,
        bakes: board.shell.bakes.length - baked,
      }).toEqual({ unit: true, bakes: 0 });
    });

    it("stamps the whole wall afresh at a new unit past its largest, scaled up to it", async () => {
      const board = await startBoard(undefined, { width: 1300, height: 1800 });
      const bakes = recordBakes(Textures.DynamicTexture.prototype);

      resizeTo(board, 1400, 1900);

      const stamps = stampsIn(bakes(WALL_BAKE));
      expect({
        stamps: stamps.length,
        scales: [...new Set(stamps.map(({ scale }) => scale))],
      }).toEqual({
        stamps: wallStamps(PLAIN.start.wall, shapeAt(1400, 1900).depth),
        scales: [metricsAt(1400, 1900).unit / MOST_BAKED_UNIT],
      });
    });
  });

  describe("the atlas", () => {
    it("holds every frame of the view's art, and the scene's own", async () => {
      const { scene } = await startBoard();
      const art = atlasFrames(LIGHT, metricsAt());
      const names = [
        ...art,
        ...fieldFrames(LIGHT, metricsAt()),
        ...flightFrames(LIGHT, metricsAt()),
        ...pictureFrames(art, metricsAt()),
      ].map((frame) => frame.name);

      const missing = names.filter(
        (name) => !scene.textures.get(ATLAS).has(name),
      );

      expect(missing).toEqual([]);
    });

    it("bakes the cracks' frames empty under 30 CSS pixels a unit, and shows them", async () => {
      const worn = wallFrom(["2........"], WALL_LEGEND, { lowestRow: 1 });
      const hit = { ...brickAt(worn, 0), hits: 1 };
      const wall = { ...worn, bricks: [hit, ...worn.bricks.slice(1)] };

      const board = await startBoard(
        (shell) => {
          shell.showWall(wall);
        },
        { width: 300, height: 300 },
      );

      expect({
        drawn: frameNamed(atlasFrames(LIGHT, metricsAt(300, 300)), "cracks-1")
          .commands,
        cracks: atlasHas(board.scene, "cracks-1"),
        shown: framesAt(board, 1, 0),
      }).toEqual({
        drawn: [],
        cracks: true,
        shown: [...brickLayers(hit)],
      });
    });

    it("draws the atlas again once a lost WebGL context is restored", async () => {
      const { run, scene } = await startBoard();
      const atlas = scene.textures.get(ATLAS).getSourceImage();
      const uploaded: HTMLCanvasElement[] = [];
      await run.loseContext();
      watchUploads(scene, (canvas) => {
        uploaded.push(canvas);
      });

      await run.restoreContext();

      expect(uploaded).toContain(atlas);
    });

    it("draws a flight on through a lost context and its restore, every frame of its own in the atlas again", async () => {
      const { run, scene } = await startBoard((shell) => {
        shell.fly(PLAIN);
        shell.casting = () => ({ dots: [{ x: 3, y: 3 }], punched: [8] });
      });
      run.advance(48);
      const objects = objectsIn(scene);
      await run.loseContext();

      await run.restoreContext();
      run.advance(48);

      const missing = flightFrames(LIGHT, metricsAt())
        .map(({ name }) => name)
        .filter((name) => !atlasHas(scene, name));
      expect({
        missing,
        objects: objectsIn(scene),
        ball: scene.balls.bodies[0]?.frame.name,
        dot: scene.guide.dots[0]?.frame.name,
      }).toEqual({
        missing: [],
        objects,
        ball: FRAMES.fuzzball(PLAIN.shot.charge),
        dot: FRAMES.guideDot,
      });
    });
  });

  describe("the field", () => {
    it("is painted again in a new palette", async () => {
      const { shell, run, scene } = await startBoard();
      const bakes = recordBakes(Textures.DynamicTexture.prototype);

      shell.colors = DARK;
      run.advance(16);

      expect({
        ground: fillsIn(bakes(FIELD_BAKE)).map(({ color }) => color),
        rim: colorsOf(scene.field.rim),
      }).toEqual({
        ground: [DARK.field, DARK.band],
        rim: [DARK.band, DARK.line],
      });
    });

    it("draws its lintel, its ceiling and its frame over all the rest, so nothing that bursts from the wall or flies covers them", async () => {
      const { scene } = await startBoard();
      const [ring] = scene.effects.rings.all;
      const [hop] = scene.effects.hops.all;
      const [ball] = scene.balls.bodies;

      const rim = layerPlaceOf(scene, scene.field.rim);

      expect({
        last: rim === scene.children.length - 1,
        overShards: rim > layerPlaceOf(scene, scene.effects.shards),
        overRings: rim > layerPlaceOf(scene, ring?.image),
        overHops: rim > layerPlaceOf(scene, hop?.body),
        overBalls: rim > layerPlaceOf(scene, ball),
      }).toEqual({
        last: true,
        overShards: true,
        overRings: true,
        overHops: true,
        overBalls: true,
      });
    });

    it("draws its cells and the floor's band under the wall", async () => {
      const { scene } = await startBoard();

      const ground = layerPlaceOf(scene, scene.field.ground);

      expect(ground).toBeLessThan(layerPlaceOf(scene, scene.wall.image));
    });
  });

  describe("the lines", () => {
    it("count no brick the level doesn't need", async () => {
      const { scene } = await startBoard((shell) => {
        shell.showWall(wallFrom(["#o#o#####"], WALL_LEGEND, { lowestRow: 1 }));
      });

      expect(showing(scene.field.countDots)).toBe(2);
    });

    it("draw the count over the guide, so an outline under it leaves its dots whole, and under what bursts from the wall", async () => {
      const { scene } = await startBoard();
      const [count] = scene.field.countDots;
      const [dot] = scene.guide.dots;
      const [punch] = scene.guide.marks;

      const counted = layerPlaceOf(scene, count);

      expect({
        overDot: counted > layerPlaceOf(scene, dot),
        overPunch: counted > layerPlaceOf(scene, punch),
        overLines: counted > layerPlaceOf(scene, scene.field.strips.jump),
        underShards: counted < layerPlaceOf(scene, scene.effects.shards),
      }).toEqual({
        overDot: true,
        overPunch: true,
        overLines: true,
        underShards: true,
      });
    });
  });

  describe("the wall", () => {
    it("stacks deep enough for every look a brick takes", () => {
      const deepest = Math.max(
        ...BRICK_KIND_IDS.flatMap((kind) =>
          looksOf(kind).map((look) => brickLayers(look).length),
        ),
      );

      expect(deepest).toBe(MOST_LAYERS);
    });

    it("eases the wall the round leaves down from where the flight's stood, as the round played hands it over", async () => {
      const board = await startBoard((shell) => {
        shell.fly(PLAIN);
      });
      const { unit } = metricsAt();

      frameUntil(board, ({ view }) => view.wallDrop < 1);

      const { wallDrop } = board.shell.play?.view ?? { wallDrop: 1 };
      expect(placeAt(board.scene, 4, 8).y).toBe(
        toCanvas(metricsAt(), 8.5, 4.5).y - Math.round((1 - wallDrop) * unit),
      );
    });

    it("comes down at once once the player turns motion off", async () => {
      const { shell, run, scene } = await startBoard();
      stillness(shell);

      shell.bringDown(PLAIN.round.next.wall, 0);
      run.advance(16);

      expect(placeAt(scene, 4, 8)).toEqual(toCanvas(metricsAt(), 8.5, 4.5));
    });
  });

  describe("the danger", () => {
    /** A wall whose row over the floor's holds bricks the level needs in columns 0, 2 and 4, and steel. */
    const ENDANGERING = wallFrom(["o#o.o.#.."], WALL_LEGEND, { lowestRow: 1 });

    it("frames none while only bricks the level doesn't need stand there", async () => {
      const { scene } = await startBoard((shell) => {
        shell.showWall(
          wallFrom(["ooo......", "###......"], WALL_LEGEND, { lowestRow: 1 }),
        );
      });

      expect(framedIn(scene)).toEqual([]);
    });

    it("keeps the warning's frames on the bricks, and the line lit, through the step that loses the level", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        each.showWall(ENDANGERING);
      });

      shell.bringDown(
        wallFrom(["o#o.o.#.."], WALL_LEGEND, { lowestRow: 0 }),
        0.5,
      );
      run.advance(16);

      // Halfway down from the row over the floor's to the floor's.
      expect({
        framed: framedIn(scene),
        frame: scene.wall.warnings[0]?.frame.name,
        y: scene.wall.warnings[0]?.y,
        lit: rectsIn(scene.field.lines, LIGHT.dangerLine).length,
      }).toEqual({
        framed: [
          [0, 0],
          [2, 0],
          [4, 0],
        ],
        frame: FIELD_FRAMES.warning,
        y: toCanvas(metricsAt(), 0.5, 0.5).y - 16,
        lit: 1,
      });
    });
  });

  describe("the keys", () => {
    it("ask the run to pause and go on", async () => {
      const { shell, run } = await startBoard();

      run.key("keydown", "Escape", "Escape");
      run.key("keydown", "Enter", "Enter");
      run.advance(16);

      expect(shell.commands).toEqual<FieldCommand[]>(["pause", "go"]);
    });

    it.each<[string, string, FieldCommand]>([
      ["KeyP", "p", "toggle"],
      ["KeyX", "x", "drop"],
      ["KeyF", "f", "fast"],
      ["KeyR", "r", "read"],
      ["NumpadEnter", "Enter", "go"],
    ])("ask what %s asks of the game", async (code, key, command) => {
      const { shell, run } = await startBoard();

      run.key("keydown", code, key);
      run.advance(16);

      expect(shell.commands).toEqual([command]);
    });

    it("ask nothing again as a key held repeats", async () => {
      const { shell, run } = await startBoard();

      run.key("keydown", "Escape", "Escape");
      run.key("keydown", "Escape", "Escape", { repeat: true });
      run.advance(16);

      expect(shell.commands).toEqual(["pause"]);
    });

    it("leave the browser its shortcuts", async () => {
      const { shell, run } = await startBoard();

      run.key("keydown", "Enter", "Enter", { ctrlKey: true });
      run.advance(16);

      expect(shell.commands).toEqual([]);
    });

    it("ask nothing of a key the game doesn't use", async () => {
      const { shell, run } = await startBoard();

      run.key("keydown", "Tab", "Tab");
      run.advance(16);

      expect(shell.commands).toEqual([]);
    });
  });

  describe("the pictures", () => {
    it("are none of them encoded as the atlas is baked", async () => {
      const encode = vi.spyOn(Textures.TextureManager.prototype, "getBase64");
      const { shell, run } = await startBoard();
      shell.colors = DARK;

      run.advance(16);

      expect(encode).not.toHaveBeenCalled();
    });

    it("hand over the atlas's picture of each kind of brick, one a kind, as the shell asks for them", async () => {
      const { shell, scene } = await startBoard();
      const baked = recordOf(BRICK_KIND_IDS, (kind) =>
        scene.textures.getBase64(ATLAS, PICTURE_FRAMES.bricks[kind]),
      );

      const pictures = askPictures(shell);

      expect(pictures).toEqual({ bricks: baked });
    });

    it("are kept until the atlas is baked again", async () => {
      const { shell, run } = await startBoard();
      const asked = askPictures(shell);
      run.advance(16);

      const again = askPictures(shell);

      expect(again).toBe(asked);
    });

    it("are encoded anew once the atlas is baked again, as in a new palette", async () => {
      const { shell, run } = await startBoard();
      const asked = askPictures(shell);
      shell.colors = DARK;
      run.advance(16);

      const again = askPictures(shell);

      expect(again).not.toBe(asked);
    });
  });

  describe("the sounds", () => {
    it("are the view's, in the sprite's order", () => {
      expect(Object.keys(spritemap.spritemap)).toEqual(SOUNDS);
    });

    it("can be heard while the player wants them", async () => {
      const { scene } = await startBoard();

      expect(scene.sound.mute).toBe(false);
    });

    it("are muted while the player wants none", async () => {
      const { shell, run, scene } = await startBoard();

      shell.wantsSound = false;
      run.advance(16);

      expect(scene.sound.mute).toBe(true);
    });

    it("leave the field drawn where they can't be loaded", async () => {
      const board = await startBoard();

      expect({
        loaded: board.scene.sounds.loaded,
        shown: framesAt(board, 5, 0).length,
      }).toEqual({ loaded: false, shown: 1 });
    });
  });

  describe("drawing", () => {
    it("makes no game object after the first frame, through a step, a new layout and a new palette", async () => {
      const board = await startBoard();
      const first = objectsIn(board.scene);

      board.shell.bringDown(PLAIN.start.wall, 0.5);
      board.shell.colors = DARK;
      resizeTo(board, 600, 500);
      board.shell.bringDown(PLAIN.start.wall, 1);
      board.run.advance(16);

      expect(objectsIn(board.scene)).toBe(first);
    });

    it("makes no game object through 600 frames of a flight, its wall's jump and its rest", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        each.aim(ZAP);
      });
      const before = objectsIn(scene);
      const shards = scene.effects.shards.getParticleCount();

      shell.play?.release(ZAP.round);
      run.advance(600 * 16);

      expect({
        objects: objectsIn(scene),
        shards: scene.effects.shards.getParticleCount(),
        settled: shell.play?.phase,
        rested: shell.play?.view.wall,
      }).toEqual({
        objects: before,
        shards,
        settled: "settling",
        rested: ZAP.round.next.wall,
      });
    });
  });

  describe("the sounds of a round", () => {
    it("play each sound the frame's events call for once, at the most it rose", async () => {
      const { shell, run, scene } = await startBoard();
      const played = vi.spyOn(scene.sounds, "playRisen");

      shell.reach(
        [{ ...PLAIN_BREAK, streak: 3 }, [], "break"],
        [{ ...PLAIN_BREAK, streak: 2 }, [], "break"],
        [STRIKE_8, [], "strike"],
      );
      run.advance(16);

      expect(played.mock.calls).toEqual([
        ["strike", 0],
        ["break", 200],
      ]);
    });

    it("play each beat's sound", async () => {
      const { shell, run, scene } = await startBoard();
      const played = vi.spyOn(scene.sounds, "playRisen");

      shell.beat("step", "danger");
      run.advance(16);

      expect(played.mock.calls).toEqual([
        ["step", 0],
        ["danger", 0],
      ]);
    });

    it("play the sounds of a flight as it reaches them", async () => {
      const { run, scene } = await startBoard((shell) => {
        shell.fly(PLAIN);
      });
      const played = vi.spyOn(scene.sounds, "playRisen");

      run.advance(10000);

      expect(played.mock.calls.map(([name]) => name)).toEqual(
        expect.arrayContaining(["knock", "strike", "land", "step"]),
      );
    });

    it("tick a notch as the charge rises and falls, a semitone higher for each notch over the first, but not to none, while the fuzzball waits", async () => {
      const { run, scene } = await startBoard((shell) => {
        shell.waiting = 3;
      });
      const played = vi.spyOn(scene.sounds, "playRisen");

      for (const key of [
        ...Array.from({ length: MOST_CHARGE }, () => "ArrowUp"),
        ...Array.from({ length: MOST_CHARGE }, () => "ArrowDown"),
      ]) {
        run.key("keydown", key, key);
        run.advance(16);
      }

      expect(played.mock.calls).toEqual(
        [0, 100, 200, 300, 400, 300, 200, 100, 0].map((cents) => [
          "notch",
          cents,
        ]),
      );
    });

    it.each<[string, (shell: FakeShell) => void]>([
      ["while the fuzzball flies", () => undefined],
      [
        "for a hot shot, whose charge is full",
        (shell) => {
          shell.waiting = 3;
          shell.carried = "hot";
        },
      ],
    ])("tick no notch %s", async (_, setUp) => {
      const { run, scene } = await startBoard(setUp);
      const played = vi.spyOn(scene.sounds, "playRisen");

      run.key("keydown", "ArrowUp", "ArrowUp");
      run.advance(16);

      expect(played).not.toHaveBeenCalled();
    });

    it("play the events of another play's log as it reaches them, from its first", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        each.reach([STRIKE_8, [], "strike"]);
      });
      const played = vi.spyOn(scene.sounds, "playRisen");
      shell.aim(PLAIN);
      run.advance(16);

      shell.play?.release(PLAIN.round);
      run.advance(16);

      expect(played.mock.calls).toEqual([["release", 0]]);
    });
  });

  describe("once it ends", () => {
    it("calls the shell no more, and turns no key into a command", async () => {
      const { shell, run, scene } = await startBoard();
      const calls = (): number =>
        shell.ticks.length + shell.layouts.length + shell.bakes.length;

      run.game.scene.stop(scene.key);
      const before = calls();
      run.advance(48);
      run.key("keydown", "Escape", "Escape");
      run.advance(16);

      expect({ calls: calls() - before, commands: shell.commands }).toEqual({
        calls: 0,
        commands: [],
      });
    });
  });
});

describe.each(PIXEL_RATIOS)(
  "the atlas at %s device pixels to a CSS pixel",
  (pixelRatio) => {
    it("fits every frame it bakes, the art's and the scene's, in 2048 × 2048 at the most it is baked at", () => {
      const frames = wallAtlasFrames(LIGHT, {
        unit: MOST_BAKED_UNIT,
        pixelRatio,
      });

      const { width, height } = atlasSize(frames);

      expect(Math.max(width, height)).toBeLessThanOrEqual(2048);
    });
  },
);
