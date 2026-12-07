import { COLUMNS, RADIUS } from "@fz/brick-wall/rules/field";
import { wallFrom } from "@fz/brick-wall/rules/level_picture";
import { thirdsOf } from "@fz/brick-wall/rules/wall";
import { FLASH_ALPHA } from "@fz/brick-wall/scene/effects";
import { toCanvas } from "@fz/brick-wall/view/field_metrics";
import { FLASH_MS, SHARDS, SWELL_MS } from "@fz/brick-wall/view/timing";
import { RING_FROM, SWELL } from "@fz/core/motion";
import type { GameObjects } from "phaser";
import type { FlightEvent } from "../../rules/flight/events";
import { WALL_LEGEND } from "../../rules/levels/legend";
import type { Brick, Wall } from "../../rules/wall/wall";
import { FLIGHT_FRAMES } from "../../view/art/field_art";
import { FRAMES } from "../../view/art/frames";
import { brickColor } from "../../view/colors/brick_colors";
import { BOLT_MS, HOP_MS } from "../../view/effects/timing";
import {
  LANDING,
  LIGHT,
  PLAIN,
  PLAIN_BREAK,
  type ReachedEvent,
  STRIKE_8,
  cameraOf,
  frameOf,
  metricsAt,
  placesInLayer,
  rounded,
  showing,
  startBoard,
  stillness,
} from "../testing/wall_scene_harness";
import type { WallScene } from "../wall_scene";

/** The player's fuzzball flying off up and to the left. */
const LAUNCH_LEFT: FlightEvent = {
  kind: "launch",
  at: 0,
  ball: 0,
  role: "player",
  x: 4.5,
  y: RADIUS,
  dx: -0.8,
  dy: 0.6,
  charge: 2,
  hot: false,
};

/** A row zap from wall cell 4 of the plain round's wall, reaching the rest of its row. */
const ROW_ZAP: FlightEvent = {
  kind: "zap",
  at: 1,
  cell: 4,
  pattern: "row",
  reaches: [0, 1, 2, 3, 5, 6, 7, 8],
};

/** A column zap from wall cell 0 of the plain round's wall, reaching eight rows up, past the ceiling. */
const COLUMN_ZAP: FlightEvent = {
  kind: "zap",
  at: 1,
  cell: 0,
  pattern: "column",
  reaches: [9, 18, 27, 36, 45, 54, 63, 72],
};

/** An X zap from wall cell 4 of the plain round's wall, reaching the cell up and to its right. */
const X_ZAP: FlightEvent = {
  kind: "zap",
  at: 1,
  cell: 4,
  pattern: "x",
  reaches: [14],
};

/** A bomb's blast at wall cell 8. */
const BLAST: FlightEvent = {
  kind: "zap",
  at: 1,
  cell: 8,
  pattern: "blast",
  reaches: [7, 17],
};

/** A friend freed in ink 3 from a cage at wall cell 8. */
const FREE: FlightEvent = { kind: "free", at: 1, cell: 8, ink: 3 };

/** Returns the brick at a wall cell, failing where there is none. */
function brickAt(wall: Wall, cell: number): Brick {
  const brick = wall.bricks[cell];
  if (!brick) throw new Error(`No brick at ${String(cell)}.`);
  return brick;
}

/** Returns the images of the swell over a field row and column that show, from the bottom of its stack up: none where no brick swells there. */
function swellAt(
  scene: WallScene,
  row: number,
  column: number,
): GameObjects.Image[] {
  const swelling = scene.wall.swellings.find(
    ({ cell }) => cell === row * COLUMNS + column,
  );
  return swelling?.images.filter((image) => image.visible) ?? [];
}

/** Returns an object's place in the list it is drawn from, counted from the back, or -1 where there is none. */
function placeInLayer(object: GameObjects.GameObject | undefined): number {
  return object?.displayList.getIndex(object) ?? -1;
}

describe("EffectsPainter", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("the flourishes", () => {
    it("swell a struck brick as the strike lands, and settle it back", async () => {
      const { shell, run, scene } = await startBoard();
      // The view hands over another wall as the strike wears the brick.
      const bricks = [...PLAIN.start.wall.bricks];
      bricks[8] = { ...brickAt(PLAIN.start.wall, 8), hits: 1 };
      shell.showWall({ ...PLAIN.start.wall, bricks });
      shell.reach([STRIKE_8, ["swell"]]);
      run.advance(16);
      const swollen = swellAt(scene, 5, 8)[0]?.scale ?? 0;

      run.advance(SWELL_MS);

      expect({
        swollen: rounded(swollen),
        settled: swellAt(scene, 5, 8),
      }).toEqual({ swollen: rounded(1 + SWELL), settled: [] });
    });

    it("burst a broken brick into shards of its color", async () => {
      const { shell, run, scene } = await startBoard();

      shell.reach([PLAIN_BREAK, ["shards"]]);
      run.advance(16);

      const tints: number[] = [];
      scene.effects.shards.forEachAlive((shard) => {
        tints.push(shard.tint);
      }, null);
      expect(tints).toEqual(
        Array.from({ length: SHARDS }, () =>
          brickColor(brickAt(PLAIN.start.wall, 0), LIGHT),
        ),
      );
    });

    it("throw no shards for a brick it never drew", async () => {
      const { shell, run, scene } = await startBoard();

      shell.reach([{ ...PLAIN_BREAK, cell: 80 }, ["shards"]]);
      run.advance(16);

      expect(scene.effects.shards.getAliveParticleCount()).toBe(0);
    });

    it("burst a brick broken since the last frame, as the wall drawn then held it", async () => {
      const { shell, run, scene } = await startBoard();
      const bricks = [...PLAIN.start.wall.bricks];
      bricks[0] = null;

      shell.showWall({ ...PLAIN.start.wall, bricks });
      shell.reach([PLAIN_BREAK, ["shards"]]);
      run.advance(16);

      expect(scene.effects.shards.getAliveParticleCount()).toBe(SHARDS);
    });

    it("draw a punch's streak through its brick, the way its fuzzball flew", async () => {
      const { shell, run, scene } = await startBoard();

      shell.reach([LAUNCH_LEFT, []], [STRIKE_8, ["streak"]]);
      run.advance(16);

      const [streak] = scene.effects.streaks.all.filter(
        ({ image }) => image.visible,
      );
      expect({
        x: streak?.image.x,
        y: streak?.image.y,
        rotation: streak?.image.rotation,
        frame: streak?.image.frame.name,
      }).toEqual({
        ...toCanvas(metricsAt(), 8.5, 5.5),
        rotation: Math.atan2(-0.6, -0.8),
        frame: FLIGHT_FRAMES.streak,
      });
    });

    it("draw the streak of a fuzzball the scene never saw fly off straight up", async () => {
      const { shell, run, scene } = await startBoard();

      shell.reach([STRIKE_8, ["streak"]]);
      run.advance(16);

      const [streak] = scene.effects.streaks.all.filter(
        ({ image }) => image.visible,
      );
      expect(streak?.image.rotation).toBe(-Math.PI / 2);
    });

    it("draw a zap's bolt along the row it reaches, a piece a cell, from the zapper's middle", async () => {
      const { shell, run, scene } = await startBoard();

      shell.reach([ROW_ZAP, ["bolt"]]);
      run.advance(16);

      expect(
        scene.effects.bolts.all
          .filter(({ image }) => image.visible)
          .map(({ image }) => ({ x: image.x, y: image.y }))
          .sort((a, b) => a.x - b.x),
      ).toEqual(
        [1, 2, 3, 4, 5, 6, 7, 8].map((x) => toCanvas(metricsAt(), x, 5.5)),
      );
    });

    it("draw a zap's bolt up its column, to the field's ceiling and no further", async () => {
      const { shell, run, scene } = await startBoard();

      shell.reach([COLUMN_ZAP, ["bolt"]]);
      run.advance(16);

      expect(
        scene.effects.bolts.all
          .filter(({ image }) => image.visible)
          .map(({ image }) => ({
            y: image.y,
            rotation: image.rotation,
          }))
          .sort((a, b) => b.y - a.y),
      ).toEqual(
        [6, 7, 8, 9, 10, 11].map((y) => ({
          y: toCanvas(metricsAt(), 0, y).y,
          rotation: -Math.PI / 2,
        })),
      );
    });

    it("draw a zap's bolt down its column, to the floor and no further", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        // Rows of the wall under the floor, which the zapper's column
        // reaches down into from the floor's row.
        each.showWall(
          wallFrom(["o........", "o........", "o........"], WALL_LEGEND, {
            lowestRow: -2,
          }),
        );
      });

      shell.reach([
        { kind: "zap", at: 1, cell: 18, pattern: "column", reaches: [0, 9] },
        ["bolt"],
      ]);
      run.advance(16);

      expect(
        scene.effects.bolts.all
          .filter(({ image }) => image.visible)
          .map(({ image }) => image.y),
      ).toEqual([toCanvas(metricsAt(), 0, 0).y]);
    });

    it("draw a zap's bolt along the diagonals it reaches, each piece stretched across its cell's corners", async () => {
      const { shell, run, scene } = await startBoard();

      shell.reach([X_ZAP, ["bolt"]]);
      run.advance(16);

      const [piece] = scene.effects.bolts.all.filter(
        ({ image }) => image.visible,
      );
      expect({
        x: piece?.image.x,
        y: piece?.image.y,
        stretch: piece?.image.scaleX,
        rotation: rounded(piece?.image.rotation ?? 0),
      }).toEqual({
        ...toCanvas(metricsAt(), 5, 6),
        stretch: Math.SQRT2,
        rotation: rounded(-Math.PI / 4),
      });
    });

    it("fade a zap's bolt through its time, then hide it", async () => {
      const { shell, run, scene } = await startBoard();
      shell.reach([ROW_ZAP, ["bolt"]]);
      run.advance(16);
      run.advance(BOLT_MS / 2);
      const [piece] = scene.effects.bolts.all;
      const halfway = piece?.image.alpha ?? 0;

      run.advance(BOLT_MS);

      expect({
        halfway: Math.round(halfway * 10) / 10,
        after: piece?.image.visible,
      }).toEqual({ halfway: 0.5, after: false });
    });

    it("draw a zap's bolt over the shards and under the rings", async () => {
      const { scene } = await startBoard();
      const { shards, bolts, rings } = scene.effects;
      const [ring] = rings.all;

      const shard = placeInLayer(shards);
      const pieces = placesInLayer(bolts.all.map(({ image }) => image));
      const ringPlace = placeInLayer(ring?.image);

      expect({
        overShards: Math.min(...pieces) > shard,
        underRings: Math.max(...pieces) < ringPlace,
        sameLayer: bolts.all[0]?.image.displayList === shards.displayList,
      }).toEqual({ overShards: true, underRings: true, sameLayer: true });
    });

    it("spread a blast's ring from the bomb", async () => {
      const { shell, run, scene } = await startBoard();

      shell.reach([BLAST, ["ring"]]);
      run.advance(16);

      const [ring] = scene.effects.rings.all.filter(
        ({ image }) => image.visible,
      );
      expect({
        x: ring?.image.x,
        y: ring?.image.y,
        scale: ring?.image.scale,
      }).toEqual({
        ...toCanvas(metricsAt(), 8.5, 5.5),
        scale: RING_FROM,
      });
    });

    it.each<
      [
        string,
        ReachedEvent,
        number,
        (scene: WallScene) => readonly GameObjects.Image[],
      ]
    >([
      [
        "bolt",
        [ROW_ZAP, ["bolt"]],
        BOLT_MS,
        (scene) => scene.effects.bolts.all.map(({ image }) => image),
      ],
      [
        "hop",
        [FREE, ["hop"]],
        HOP_MS,
        (scene) => scene.effects.hops.all.map(({ body }) => body),
      ],
    ])(
      "show a second %s through its own time, past the end of the first's, then hide it",
      async (_, reached, ms, imagesOf) => {
        const { shell, run, scene } = await startBoard();
        shell.reach(reached);
        run.advance(16);
        const one = showing(imagesOf(scene));
        run.advance(ms / 2);
        shell.reach(reached);
        run.advance(16);
        const both = showing(imagesOf(scene));
        run.advance(ms * 0.75);
        const second = showing(imagesOf(scene));

        run.advance(ms);

        expect({
          shown: one > 0,
          both,
          second,
          after: showing(imagesOf(scene)),
        }).toEqual({ shown: true, both: 2 * one, second: one, after: 0 });
      },
    );

    it("hop a freed friend from its cage down to the floor, then hide it", async () => {
      const { shell, run, scene } = await startBoard();
      shell.reach([FREE, ["hop"]]);
      run.advance(16);
      const [hop] = scene.effects.hops.all;
      const start = { y: hop?.body.y, frame: hop?.body.frame.name };
      run.advance(HOP_MS / 4);
      const risen = (hop?.body.y ?? 0) < (start.y ?? 0);

      run.advance(HOP_MS);

      expect({ start, risen, after: hop?.body.visible }).toEqual({
        start: {
          y: toCanvas(metricsAt(), 8.5, 5.5).y,
          frame: FRAMES.friend(3),
        },
        risen: true,
        after: false,
      });
    });

    it("hop a friend freed in an ink the art has none of in the first ink", async () => {
      const { shell, run, scene } = await startBoard();

      shell.reach([{ ...FREE, ink: 99 }, ["hop"]]);
      run.advance(16);

      const [hop] = scene.effects.hops.all;
      expect(hop?.body.frame.name).toBe(FRAMES.friend(0));
    });

    it("flash the jump line as the wall jumps, then fade it", async () => {
      const { shell, run, scene } = await startBoard();
      shell.beat("jump");
      run.advance(16);
      const metrics = metricsAt();
      const flash = {
        y: scene.effects.flash.y,
        width: scene.effects.flash.width,
        alpha: scene.effects.flash.fillAlpha,
        color: scene.effects.flash.fillColor,
      };
      run.advance(FLASH_MS / 2);
      const halfway = scene.effects.flash.fillAlpha;

      run.advance(FLASH_MS);

      expect({
        flash,
        halfway: rounded(halfway),
        after: scene.effects.flash.visible,
      }).toEqual({
        flash: {
          y: metrics.y + thirdsOf(11).jump * metrics.unit,
          width: metrics.width,
          alpha: FLASH_ALPHA,
          color: LIGHT.jumpLine,
        },
        halfway: rounded(FLASH_ALPHA / 2),
        after: false,
      });
    });

    it("shake the field as the level is lost, moving the camera's viewport by whole pixels, the world it looks at still", async () => {
      const { shell, run, scene } = await startBoard();
      const rest = cameraOf(scene);
      shell.beat("lost");
      run.advance(16);

      run.advance(16);

      const shaken = cameraOf(scene);
      expect({
        moved: shaken.x !== rest.x || shaken.y !== rest.y,
        whole: Number.isInteger(shaken.x) && Number.isInteger(shaken.y),
        scrolled: [shaken.scrollX, shaken.scrollY],
      }).toEqual({
        moved: true,
        whole: true,
        scrolled: [rest.scrollX, rest.scrollY],
      });
    });

    it("play a flight's last flourishes where their bricks still show, as the wall that comes down is handed over", async () => {
      const { shell, run, scene } = await startBoard();

      // The frame that reaches the flight's last events hands over the
      // wall the round leaves, a row lower, drawn where the flight's stood.
      shell.bringDown(PLAIN.round.next.wall, 0);
      shell.reach([ROW_ZAP, ["bolt", "ring"]]);
      run.advance(16);

      const middle = toCanvas(metricsAt(), 4.5, 5.5).y;
      const rows = scene.effects.bolts.all
        .filter(({ image }) => image.visible)
        .map(({ image }) => image.y);
      expect({
        bolts: [...new Set(rows)],
        ring: scene.effects.rings.all.find(({ image }) => image.visible)?.image
          .y,
      }).toEqual({ bolts: [middle], ring: middle });
    });

    it("play none where the player prefers less motion", async () => {
      const { shell, run, scene } = await startBoard(stillness);

      shell.reach([STRIKE_8, ["swell"]], [PLAIN_BREAK, ["shards"]]);
      shell.beat("jump", "lost");
      // A shake moves nothing the frame it starts, so a frame after it.
      run.advance(32);

      const frame = frameOf(scene);
      expect({
        swollen: swellAt(scene, 5, 8),
        shards: scene.effects.shards.getAliveParticleCount(),
        flash: scene.effects.flash.visible,
        camera: cameraOf(scene),
      }).toEqual({
        swollen: [],
        shards: 0,
        flash: false,
        camera: { ...frame, scrollX: frame.x, scrollY: frame.y },
      });
    });

    it("play none an event has no place for", async () => {
      const { shell, run, scene } = await startBoard();

      shell.reach([
        LANDING,
        ["swell", "shards", "streak", "bolt", "ring", "hop"],
      ]);
      run.advance(16);

      expect({
        swollen: swellAt(scene, 5, 8),
        shards: scene.effects.shards.getAliveParticleCount(),
        bursts: [
          ...scene.effects.streaks.all,
          ...scene.effects.bolts.all,
          ...scene.effects.rings.all,
        ].filter(({ image }) => image.visible).length,
        hops: scene.effects.hops.all.filter(({ body }) => body.visible).length,
      }).toEqual({ swollen: [], shards: 0, bursts: 0, hops: 0 });
    });

    it("leave the flourishes of the events and the beats the view reached before the scene began unplayed", async () => {
      const { scene } = await startBoard((shell) => {
        shell.reach([BLAST, ["ring"]]);
        shell.beat("jump");
      });

      expect({
        rings: scene.effects.rings.all.filter(({ image }) => image.visible)
          .length,
        flash: scene.effects.flash.visible,
      }).toEqual({ rings: 0, flash: false });
    });
  });
});
