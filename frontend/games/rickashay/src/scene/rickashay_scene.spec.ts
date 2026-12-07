import { cellAt, columnOf, fieldRowOf } from "@fz/brick-wall/rules/grid";
import { wallFrom } from "@fz/brick-wall/rules/level_picture";
import { positionAt } from "@fz/brick-wall/rules/track";
import { ATLAS } from "@fz/brick-wall/scene/atlas";
import { MOST_FLASHES, MOST_RINGS } from "@fz/brick-wall/scene/effects";
import { MOST_STRUCK } from "@fz/brick-wall/scene/guide";
import { WALL_BAKE } from "@fz/brick-wall/scene/wall_painter";
import { marginInsets } from "@fz/brick-wall/testing/canvases";
import { STRAIGHT_UP } from "@fz/brick-wall/view/aim_settings";
import {
  type FieldMetrics,
  fieldMetrics,
  fieldShape,
  frameBounds,
  toCanvas,
} from "@fz/brick-wall/view/field_metrics";
import { TINT } from "@fz/brick-wall/view/inks";
import { RING_MS } from "@fz/brick-wall/view/timing";
import { colorsOf, objectsIn, stampsIn } from "@fz/phaser/testing";
import { viewport } from "@fz/phaser/testing/pure";
import type { Wall } from "../rules/catalog/kinds";
import { WALL_LEGEND } from "../rules/levels/legend";
import { FLIGHT_RULES, type FlightRules } from "../rules/tuning";
import { FLIGHT_FIXTURES } from "../testing/flight_fixtures";
import { brickLayers, wallAtlasFrames } from "../view/art/atlas_frames";
import { FIELD_FRAMES } from "../view/art/field_frames";
import { FRAMES } from "../view/art/frames";
import { GUIDE_FRAMES } from "../view/art/guide_frames";
import { lockTint } from "../view/art/lock_tint";
import { PICTURE_FRAMES } from "../view/art/pictures";
import { brickColor } from "../view/colors/brick_colors";
import {
  KICK_MS,
  PORTAL_MS,
  RAMP_FLASH_MS,
  SPARK_MS,
} from "../view/effects/timing";
import {
  type GuideFlight,
  MOST_GUIDE_DOTS,
  MOST_GUIDE_RINGS,
  wallGuideOf,
} from "../view/field/guide";
import {
  MOST_PUFFS,
  MOST_SPARKS,
  MOST_SWIRLS,
} from "./painters/effects_painter";
import {
  type Board,
  DARK,
  INSETS,
  LIGHT,
  PLAIN,
  brickIn,
  firstOf,
  layerPlaceOf,
  metricsAt,
  resizeTo,
  shownOf,
  startBoard,
  viewOf,
} from "./testing/scene_harness";

/** Returns the frames the wall's bake was last stamped with in a field row and column, from the bottom of its stack up. */
function framesAt(
  board: Board,
  metrics: FieldMetrics,
  depth: number,
  row: number,
  column: number,
): string[] {
  const { unit } = metrics;
  const x = column * unit + unit / 2;
  const y = (depth - 1 - row) * unit + unit / 2;
  const stamps = stampsIn(board.bakedFromStart(WALL_BAKE)).filter(
    (stamp) => stamp.x === x && stamp.y === y,
  );
  return stamps.map((stamp) => stamp.frame);
}

/** Returns the frames the brick standing in a field row and column of a wall shows, as the art draws it, or none. */
function layersAt(wall: Wall, row: number, column: number): readonly string[] {
  const brick = wall.bricks[cellAt(wall, column, row)];
  return brick ? brickLayers(brick) : [];
}

/**
 * Returns a flight as the rules cast the guide of its shot: stopped in the
 * air `guidePast` past its `guideTurns`th turn, as rules set them, its
 * events to there, or whole where it lands first.
 */
function castOf(
  flight: GuideFlight,
  { guideTurns, guidePast }: FlightRules = FLIGHT_RULES,
): GuideFlight {
  const { track, events } = flight;
  const last = events.filter(({ kind }) => kind === "turn")[guideTurns - 1];
  const end = last && positionAt(track, last.at + guidePast);
  if (!last || !end) return flight;
  return {
    track: {
      ...track,
      waypoints: [...track.waypoints.filter(({ at }) => at < end.at), end],
    },
    events: events.filter(({ at, kind }) => at <= end.at && kind !== "land"),
  };
}

/** The rally mark the fixtures' rounds are released toward, past every hand-made flight's rally. */
const RALLY_MARK = 20;

/** Returns the most of some times, in order, that start within some milliseconds of one another: the most of a pool that show at once, each for that long. */
function mostAtOnce(times: readonly number[], ms: number): number {
  return Math.max(
    0,
    ...times.map(
      (time, at) =>
        times.filter((other, before) => before <= at && time - other < ms)
          .length,
    ),
  );
}

describe("RickashayScene", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("each frame", () => {
    it("hands the shell the time each frame took", async () => {
      const { shell, run } = await startBoard();

      run.advance(60, 20);

      expect(shell.ticks.slice(-3)).toEqual([20, 20, 20]);
    });

    it("hands the shell the aim straight up, nothing let fly, before the player aims", async () => {
      const { shell } = await startBoard();

      expect(shell.lastAim()).toEqual({
        aim: STRAIGHT_UP,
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
      const deeper = fieldShape(viewport(400, 400, 1, INSETS), 14);

      shell.fieldShape = deeper;
      run.advance(16);

      expect(shell.layouts.at(-1)).toEqual(
        fieldMetrics(viewport(400, 400, 1, INSETS), deeper),
      );
    });

    it("lays the field out again as the chrome over it changes", async () => {
      const { shell, run } = await startBoard();

      shell.chrome = marginInsets(40);
      run.advance(16);

      expect(shell.layouts.at(-1)).toEqual(
        fieldMetrics(viewport(400, 400, 1, marginInsets(40)), shell.fieldShape),
      );
    });

    it("lays the field out once for a frame of no change", async () => {
      const { shell, run } = await startBoard();

      run.advance(48);

      expect(shell.layouts).toHaveLength(1);
    });

    it("keeps its layout while the canvas has no room inside its chrome", async () => {
      const { shell, run } = await startBoard();

      shell.chrome = marginInsets(300);
      run.advance(16);

      expect(shell.layouts).toEqual([metricsAt()]);
    });

    it("frames the camera on the field's frame, so nothing drawn shows past it", async () => {
      const { scene, shell } = await startBoard();
      const frame = frameBounds(metricsAt(), shell.fieldShape);
      const camera = scene.cameras.main;

      expect({
        x: camera.x,
        y: camera.y,
        width: camera.width,
        height: camera.height,
      }).toEqual(frame);
    });
  });

  describe("the atlas", () => {
    it("holds every frame the art draws for the field", async () => {
      const { scene } = await startBoard();
      const atlas = scene.textures.get(ATLAS);

      expect(
        wallAtlasFrames(LIGHT, metricsAt()).filter(
          (frame) => !atlas.has(frame.name),
        ),
      ).toEqual([]);
    });

    it("holds the floor bounces' springs, unlit and lit", async () => {
      const { scene } = await startBoard();
      const atlas = scene.textures.get(ATLAS);

      expect([atlas.has(FRAMES.bounceOff), atlas.has(FRAMES.bounceOn)]).toEqual(
        [true, true],
      );
    });

    it("holds a picture of each drawn kind of brick", async () => {
      const { scene } = await startBoard();
      const atlas = scene.textures.get(ATLAS);

      expect(
        Object.values(PICTURE_FRAMES.bricks).filter(
          (frame) => !atlas.has(frame),
        ),
      ).toEqual([]);
    });

    it("hands the shell the kinds' pictures as it bakes, and again as it bakes in a new palette", async () => {
      const { shell, run } = await startBoard();
      const handed = shell.pictures.length;

      shell.colors = DARK;
      run.advance(16);

      expect([handed, shell.pictures.length]).toEqual([1, 2]);
    });

    it("pictures each drawn kind, once asked, as a PNG's data: URL", async () => {
      const { shell } = await startBoard();

      const pictures = shell.pictures[0]?.();

      expect(
        Object.values(pictures?.bricks ?? {}).map((picture) =>
          picture.startsWith("data:image/png"),
        ),
      ).toEqual(Object.values(PICTURE_FRAMES.bricks).map(() => true));
    });

    it("pictures a floor bounce's spring, unlit and lit, once asked, each a PNG's data: URL", async () => {
      const { shell } = await startBoard();

      const springs = shell.pictures[0]?.().springs;

      expect([springs?.off, springs?.on]).toEqual([
        expect.stringMatching(/^data:image\/png/),
        expect.stringMatching(/^data:image\/png/),
      ]);
    });

    it("bakes again in a new palette, the field painted in it", async () => {
      const { shell, run, scene } = await startBoard();

      shell.colors = DARK;
      run.advance(16);

      expect(colorsOf(scene.field.rim)).toContain(DARK.band);
    });
  });

  describe("the wall", () => {
    it("stamps each brick's frames in its cell of the wall's bake, from the bottom of its stack up", async () => {
      const board = await startBoard();
      const metrics = metricsAt();
      const { depth } = board.shell.fieldShape;

      expect({
        brick: framesAt(board, metrics, depth, 5, 0),
        tough: framesAt(board, metrics, depth, 5, 8),
      }).toEqual({
        brick: layersAt(PLAIN.start.wall, 5, 0),
        tough: layersAt(PLAIN.start.wall, 5, 8),
      });
    });

    it("stamps a tough brick's tile and its pips", async () => {
      const board = await startBoard();

      expect(
        framesAt(board, metricsAt(), board.shell.fieldShape.depth, 5, 8).slice(
          1,
        ),
      ).toEqual([FRAMES.pips(2)]);
    });

    // A lock of 3 bolts, 2 of them drawn back, as the view writes its look.
    it("stamps a lock's tile and its slots, its bolts by the look the view gives it", async () => {
      const wall = wallFrom(["o..z....."], WALL_LEGEND, { lowestRow: 3 });
      const bricks = wall.bricks.map((brick) =>
        brick?.kind === "lock"
          ? { ...brick, tint: lockTint(brick.tint, 2) }
          : brick,
      );
      const board = await startBoard((each) => {
        each.round = viewOf({ ...wall, bricks });
      });

      expect(
        framesAt(board, metricsAt(), board.shell.fieldShape.depth, 3, 3),
      ).toEqual([FRAMES.tile(TINT.violet), FRAMES.lock("3-1")]);
    });

    it("frames each brick the level needs one step from losing it in the field's warning frame", async () => {
      const wall = wallFrom(["o..#....."], WALL_LEGEND, { lowestRow: 0 });
      const { scene } = await startBoard((each) => {
        each.round = viewOf(wall);
      });

      expect(
        scene.wall.warnings
          .filter((warning) => warning.visible)
          .map((warning) => warning.frame.name),
      ).toEqual([FIELD_FRAMES.warning]);
    });
  });

  describe("the guide", () => {
    /** The plain round's flight, which turns twice, strikes a tough brick and lands, as the guide of its shot. */
    const GUIDE = castOf(PLAIN.round.flight);

    /** The hot shot's flight, which turns five times, as the guide of its shot casts it, stopped past its third turn. */
    const FADING = castOf(FLIGHT_FIXTURES.hot.round.flight);

    it("shows nothing while no guide shows", async () => {
      const { scene } = await startBoard();

      expect(
        shownOf([
          ...scene.guide.dots,
          ...scene.guide.rings,
          ...scene.guide.marks,
        ]),
      ).toEqual([]);
    });

    it("lays a dot about each of the guide's places, on whole pixels, as strongly as each shows, fading past its last turn", async () => {
      const { scene, shell, run } = await startBoard();
      const metrics = metricsAt();
      const { dots } = wallGuideOf(FADING, FLIGHT_RULES);

      shell.guideFlight = FADING;
      run.advance(16);

      expect(
        scene.guide.dots.slice(0, dots.length).map((dot) => ({
          x: Math.round(dot.x),
          y: Math.round(dot.y),
          alpha: dot.alpha,
        })),
      ).toEqual(
        dots.map(({ x, y, alpha }) => {
          const place = toCanvas(metrics, x, y);
          return {
            x: Math.round(place.x),
            y: Math.round(place.y),
            alpha: alpha ?? 1,
          };
        }),
      );
    });

    it("hides the dots past the guide's last", async () => {
      const { scene, shell, run } = await startBoard();
      const { dots } = wallGuideOf(GUIDE, FLIGHT_RULES);

      shell.guideFlight = GUIDE;
      run.advance(16);

      expect(shownOf(scene.guide.dots.slice(dots.length))).toEqual([]);
    });

    it("rings each of its turns", async () => {
      const { scene, shell, run } = await startBoard();
      const metrics = metricsAt();
      const { turns } = wallGuideOf(GUIDE, FLIGHT_RULES);

      shell.guideFlight = GUIDE;
      run.advance(16);

      expect(shownOf(scene.guide.rings)).toEqual(
        turns.map(({ x, y }) => ({
          frame: FRAMES.guideRing,
          ...toCanvas(metrics, x, y),
        })),
      );
    });

    it("marks each brick the shot strikes, about its cell's middle", async () => {
      const { scene, shell, run } = await startBoard();
      const metrics = metricsAt();
      const { wall } = PLAIN.start;
      const { struck } = wallGuideOf(GUIDE, FLIGHT_RULES);

      shell.guideFlight = GUIDE;
      run.advance(16);

      expect(shownOf(scene.guide.marks)).toEqual(
        struck.map((cell) => ({
          frame: GUIDE_FRAMES.struck,
          ...toCanvas(
            metrics,
            columnOf(cell) + 0.5,
            fieldRowOf(wall, cell) + 0.5,
          ),
        })),
      );
    });

    it("follows the guide as it is cast again", async () => {
      const { scene, shell, run } = await startBoard((each) => {
        each.guideFlight = GUIDE;
      });
      shell.guideFlight = FADING;
      run.advance(16);

      expect(shownOf(scene.guide.rings)).toHaveLength(
        wallGuideOf(FADING, FLIGHT_RULES).turns.length,
      );
    });

    it("draws the guide again as the rules are retuned, and it is cast again by them", async () => {
      const { scene, shell, run } = await startBoard((each) => {
        each.guideFlight = FADING;
      });
      const retuned = { ...FLIGHT_RULES, guidePast: 3 };
      const recast = castOf(FLIGHT_FIXTURES.hot.round.flight, retuned);
      const { dots } = wallGuideOf(recast, retuned);

      shell.flightRules = retuned;
      shell.guideFlight = recast;
      run.advance(16);

      expect(
        scene.guide.dots.slice(0, dots.length).map((dot) => dot.alpha),
      ).toEqual(dots.map(({ alpha }) => alpha ?? 1));
    });

    it("hides as the guide goes, as it does once the shot flies", async () => {
      const { scene, shell, run } = await startBoard((each) => {
        each.guideFlight = GUIDE;
      });

      shell.guideFlight = null;
      run.advance(16);

      expect(
        shownOf([
          ...scene.guide.dots,
          ...scene.guide.rings,
          ...scene.guide.marks,
        ]),
      ).toEqual([]);
    });

    it("lies over the wall's lines and under the jump line's count and the fuzzball", async () => {
      const { scene } = await startBoard();
      const guide = layerPlaceOf(scene, firstOf(scene.guide.dots));

      expect({
        overLines: guide > layerPlaceOf(scene, scene.field.strips.jump),
        underCount: guide < layerPlaceOf(scene, firstOf(scene.field.countDots)),
        underFuzzball: guide < layerPlaceOf(scene, scene.balls.body),
      }).toEqual({ overLines: true, underCount: true, underFuzzball: true });
    });
  });

  describe("drawing", () => {
    it("holds as many of each pool as may show at once", async () => {
      const { scene } = await startBoard();

      expect({
        sparks: scene.effects.sparks.all.length,
        swirls: scene.effects.swirls.all.length,
        puffs: scene.effects.puffs.all.length,
        dots: scene.guide.dots.length,
        rings: scene.guide.rings.length,
        marks: scene.guide.marks.length,
        springs: scene.springs.springs.length,
      }).toEqual({
        sparks: MOST_SPARKS,
        swirls: MOST_SWIRLS,
        puffs: MOST_PUFFS,
        dots: MOST_GUIDE_DOTS,
        rings: MOST_GUIDE_RINGS,
        marks: MOST_STRUCK,
        springs: FLIGHT_RULES.mostBounces,
      });
    });

    it("makes no game object after the first frame, through a new palette, the guide cast and retuned, and a new layout", async () => {
      const board = await startBoard();
      const first = objectsIn(board.scene);

      board.shell.colors = DARK;
      board.shell.guideFlight = castOf(PLAIN.round.flight);
      board.run.advance(16);
      board.shell.flightRules = { ...FLIGHT_RULES, guideTurns: 1 };
      resizeTo(board, 600, 500);

      expect(objectsIn(board.scene)).toBe(first);
    });

    it.each(Object.entries(FLIGHT_FIXTURES))(
      "makes no game object, and starts no more of a flourish within its time than its pool holds, through the %s round's flight, its wall coming down and its rest",
      async (_, fixture) => {
        const { shell, run, scene } = await startBoard();
        const play = shell.aim(fixture);
        run.advance(16);
        const { effects } = scene;
        const before = objectsIn(scene);
        const shards = effects.shards.getParticleCount();
        const sparks = vi.spyOn(effects, "spark");
        const swirls = vi.spyOn(effects, "swirl");
        const puffs = vi.spyOn(effects, "puff");
        const ramps = vi.spyOn(effects, "flashRamp");
        const rings = vi.spyOn(effects, "ring");

        play.release(fixture.round, RALLY_MARK);
        run.advance(600 * 16, 16);

        expect({
          objects: objectsIn(scene),
          shards: effects.shards.getParticleCount(),
          phase: play.phase,
          rested: play.view.wall,
          sparks:
            mostAtOnce(
              sparks.mock.calls.map(([, , now]) => now),
              SPARK_MS,
            ) <= MOST_SPARKS,
          swirls:
            mostAtOnce(
              swirls.mock.calls.map(([, , , now]) => now),
              PORTAL_MS,
            ) <= MOST_SWIRLS,
          puffs:
            mostAtOnce(
              puffs.mock.calls.map(([, , now]) => now),
              KICK_MS,
            ) <= MOST_PUFFS,
          ramps:
            mostAtOnce(
              ramps.mock.calls.map(([, , now]) => now),
              RAMP_FLASH_MS,
            ) <= MOST_FLASHES,
          rings:
            mostAtOnce(
              rings.mock.calls.map(([, , now]) => now),
              RING_MS,
            ) <= MOST_RINGS,
        }).toEqual({
          objects: before,
          shards,
          phase: "settling",
          rested: fixture.round.next.wall,
          sparks: true,
          swirls: true,
          puffs: true,
          ramps: true,
          rings: true,
        });
      },
    );

    it("bursts a brick the round's flight breaks into shards of its color, as the play hands on its next copy of the wall", async () => {
      const { shell, run, scene } = await startBoard();
      const fixture = FLIGHT_FIXTURES.jumped;
      const play = shell.aim(fixture);
      run.advance(16);
      const brick = brickIn(
        fixture.start.wall,
        cellAt(fixture.start.wall, 8, 5),
      );
      const shatter = vi.spyOn(scene.effects, "shatter");

      play.release(fixture.round, RALLY_MARK);
      run.advance(600 * 16, 16);

      expect(shatter.mock.calls.map(([, , color]) => color)).toEqual([
        brickColor(brick, LIGHT),
      ]);
    });
  });
});
