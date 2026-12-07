import { fadeAlpha } from "@fz/core/math";
import { hitBrick } from "../../rules/bricks/bricks";
import { catchCapsule } from "../../rules/bricks/capsules";
import { cellIndex, cellMiddleX, cellMiddleY } from "../../rules/grid";
import { BRICKS_TOP, FIELD_HEIGHT, PADDLE_TOP } from "../../rules/tuning";
import {
  ballOf,
  brickAt,
  stepTimes,
  throwBall,
} from "../../testing/field_picture";
import { BALL_EYES_FRAME, ballFrame } from "../../view/art/ball_art";
import { brickFrame } from "../../view/art/brick_art";
import { brickColor } from "../../view/colors/brick_colors";
import { toCanvasX, toCanvasY } from "../../view/field/field_metrics";
import { openingHeight, shardTint } from "../../view/effects/flourish";
import {
  FADE_MS,
  HOLD_MS,
  OPEN_MS,
  RING_MS,
  SHARDS,
  SHARDS_MS,
} from "../../view/effects/timing";
import type { BricksScene } from "../bricks_scene";
import {
  DARK,
  LIGHT,
  metricsAt,
  placed,
  showing,
  startBoard,
} from "../testing/board";
import {
  GATED,
  type Shard,
  clearLevel,
  fadingEyes,
  imagesOf,
  openGates,
  openingGates,
  shardsOf,
} from "../testing/scene_helpers";

/** Returns where each shard alive is, left to right and top to bottom. */
function shardPlacesOf(scene: BricksScene): { x: number; y: number }[] {
  return shardsOf(scene)
    .map(({ x, y }) => ({ x, y }))
    .sort((a, b) => a.x - b.x || a.y - b.y);
}

/** Returns the tint each shard should have, dimmed from its brick's color toward a field's. */
function dimmedTints(
  shards: readonly Shard[],
  color: number,
  field: number,
): readonly number[] {
  return shards.map(({ done }) => shardTint(color, field, done));
}

/** Returns the frames of the lost balls' fades that show. */
function fadingFrames(scene: BricksScene): readonly string[] {
  return imagesOf(scene.effects.fades)
    .filter((fade) => fade.visible)
    .map((fade) => fade.frame.name);
}

describe("EffectsPainter", () => {
  describe("what happens on the field", () => {
    it("throws a broken brick's shards from its middle, in its color", async () => {
      const { shell, run, scene } = await startBoard();
      const plain = brickAt(shell.field, 0, 0);
      hitBrick(shell.field, plain, 1, BRICKS_TOP + 1);
      const metrics = metricsAt();
      const middle = {
        x: toCanvasX(metrics, cellMiddleX(plain.cell)),
        y: toCanvasY(metrics, cellMiddleY(plain.cell)),
      };

      run.advance(16);

      expect({
        places: shardsOf(scene).map(({ x, y }) => ({ x, y })),
        tints: new Set(shardsOf(scene).map(({ tint }) => tint)),
      }).toEqual({
        places: Array.from({ length: SHARDS }, () => middle),
        tints: new Set([brickColor(plain, LIGHT)]),
      });
    });

    it("sends the shards flying apart from the brick, falling faster and faster", async () => {
      const { shell, run, scene } = await startBoard();
      const plain = brickAt(shell.field, 0, 0);
      hitBrick(shell.field, plain, 1, BRICKS_TOP + 1);
      run.advance(16);
      const thrown = shardsOf(scene);

      run.advance(160);
      const flying = shardsOf(scene);

      expect({
        apart: flying.some((shard, i) => shard.x !== thrown[i]?.x),
        falling: flying.map((shard, i) => shard.fall > (thrown[i]?.fall ?? 0)),
      }).toEqual({
        apart: true,
        falling: Array.from({ length: SHARDS }, () => true),
      });
    });

    it("fades and dims a broken brick's shards toward the field as they fall", async () => {
      const { shell, run, scene } = await startBoard();
      const plain = brickAt(shell.field, 0, 0);
      hitBrick(shell.field, plain, 1, BRICKS_TOP + 1);
      const color = brickColor(plain, LIGHT);
      run.advance(16);

      run.advance(SHARDS_MS / 2);
      const falling = shardsOf(scene);

      expect({
        count: falling.length,
        faded: falling.every(({ alpha }) => alpha < 0.6),
        tints: falling.map(({ tint }) => tint),
      }).toEqual({
        count: SHARDS,
        faded: true,
        tints: dimmedTints(falling, color, LIGHT.field),
      });
    });

    it("keeps dimming a broken brick's shards from its color as the field is laid out again", async () => {
      const { shell, run, scene } = await startBoard();
      const plain = brickAt(shell.field, 0, 0);
      hitBrick(shell.field, plain, 1, BRICKS_TOP + 1);
      const color = brickColor(plain, LIGHT);
      run.advance(16);

      shell.fingerSpace = 40;
      run.advance(SHARDS_MS / 2);
      const falling = shardsOf(scene);

      expect({
        count: falling.length,
        tints: falling.map(({ tint }) => tint),
      }).toEqual({
        count: SHARDS,
        tints: dimmedTints(falling, color, LIGHT.field),
      });
    });

    it("dims the shards toward a new palette's field", async () => {
      const { shell, run, scene } = await startBoard();
      const plain = brickAt(shell.field, 0, 0);
      hitBrick(shell.field, plain, 1, BRICKS_TOP + 1);
      const color = brickColor(plain, LIGHT);
      run.advance(16);

      shell.colors = DARK;
      run.advance(SHARDS_MS / 2);
      const falling = shardsOf(scene);

      expect({
        count: falling.length,
        tints: falling.map(({ tint }) => tint),
      }).toEqual({
        count: SHARDS,
        tints: dimmedTints(falling, color, DARK.field),
      });
    });

    it("has shed a broken brick's shards once their time is up", async () => {
      const { shell, run, scene } = await startBoard();
      hitBrick(shell.field, brickAt(shell.field, 0, 0), 1, BRICKS_TOP + 1);
      run.advance(16);

      run.advance(SHARDS_MS + 16);

      expect(shardsOf(scene)).toEqual([]);
    });

    it("keeps each broken brick's shards in its own color as another breaks", async () => {
      // A third brick keeps the level from clearing, which would hold them.
      const { shell, run, scene } = await startBoard((each) => {
        each.showField(["o3o"]);
      });
      const first = brickAt(shell.field, 0, 0);
      const second = brickAt(shell.field, 1, 0);
      hitBrick(shell.field, first, 1, BRICKS_TOP + 1);
      run.advance(16);

      hitBrick(shell.field, second, 3, BRICKS_TOP + 1, "breaks");
      run.advance(16);
      run.advance(SHARDS_MS / 4);
      const falling = shardsOf(scene);

      expect({
        count: falling.length,
        tints: falling.map(({ tint }) => tint),
      }).toEqual({
        count: 2 * SHARDS,
        tints: [
          ...dimmedTints(
            falling.slice(0, SHARDS),
            brickColor(first, LIGHT),
            LIGHT.field,
          ),
          ...dimmedTints(
            falling.slice(SHARDS),
            brickColor(second, LIGHT),
            LIGHT.field,
          ),
        ],
      });
    });

    it("spreads a blast's ring once, from where it went off, and shakes the field", async () => {
      const { shell, run, scene } = await startBoard();
      shell.field.events.add("blast", 5, 4, cellIndex(2, 2));
      const ring = imagesOf(scene.effects.rings)[0];

      run.advance(16);
      const started = {
        x: ring?.x,
        y: ring?.y,
        scale: ring?.scale ?? 0,
        alpha: ring?.alpha ?? 0,
        shaking: scene.cameras.main.shakeEffect.isRunning,
      };
      run.advance(RING_MS / 2);
      const spreading = { scale: ring?.scale ?? 0, alpha: ring?.alpha ?? 1 };
      run.advance(RING_MS);

      expect({
        at: [started.x, started.y],
        shaking: started.shaking,
        spreads: spreading.scale > started.scale,
        fades: spreading.alpha < started.alpha,
        after: showing(imagesOf(scene.effects.rings)),
      }).toEqual({
        at: [toCanvasX(metricsAt(), 5), toCanvasY(metricsAt(), 4)],
        shaking: true,
        spreads: true,
        fades: true,
        after: 0,
      });
    });

    it("fades a lost ball out where it fell, in the frame it flew in, its eyes over it looking ahead", async () => {
      const { shell, run, scene } = await startBoard();
      shell.field.ballKind = "blast";
      run.advance(16);
      shell.field.events.add("lost", 6, FIELD_HEIGHT);
      const where = {
        x: toCanvasX(metricsAt(), 6),
        y: toCanvasY(metricsAt(), FIELD_HEIGHT),
      };

      run.advance(16);
      const fading = imagesOf(scene.effects.fades)[0];
      const eyes = fadingEyes(scene.effects.fades)[0];
      const seen = { body: placed(fading), eyes: placed(eyes) };
      run.advance(FADE_MS / 2);
      const halfway = [fading?.alpha ?? 1, eyes?.alpha ?? 1];
      run.advance(FADE_MS);

      expect({
        ...seen,
        halfway: halfway.map((alpha) => alpha < 1 && alpha > 0),
        together: halfway[0] === halfway[1],
        after: [fading?.visible, eyes?.visible],
      }).toEqual({
        body: { visible: true, frame: ballFrame("blast", 0), ...where },
        eyes: { visible: true, frame: BALL_EYES_FRAME, ...where },
        halfway: [true, true],
        together: true,
        after: [false, false],
      });
    });

    it("fades a ball lost in a streak in the fur it flew in, though the streak ends as it is lost", async () => {
      const { shell, run, scene } = await startBoard();
      throwBall(shell.field, 3, FIELD_HEIGHT - 0.5, 180);
      shell.field.streak = 12;
      run.advance(16);

      stepTimes(shell.field, 30);
      run.advance(16);

      expect({
        streak: shell.field.streak,
        fading: fadingFrames(scene),
      }).toEqual({ streak: 0, fading: [ballFrame("normal", 12)] });
    });

    it("fades a friend lost in a streak in its ink and the fur it flew in", async () => {
      const { shell, run, scene } = await startBoard();
      throwBall(shell.field, 13, 20, 0);
      throwBall(shell.field, 3, FIELD_HEIGHT - 0.5, 180, 1).ink = 2;
      shell.field.streak = 20;
      run.advance(16);

      stepTimes(shell.field, 30);
      run.advance(16);

      expect(fadingFrames(scene)).toEqual([ballFrame("normal", 20, 2)]);
    });

    it("fades the last ball lost in its kind, though its effect ends as it is lost", async () => {
      const { shell, run, scene } = await startBoard();
      catchCapsule(shell.field, "fire", 13, PADDLE_TOP);
      throwBall(shell.field, 3, FIELD_HEIGHT - 0.5, 180);
      run.advance(16);

      stepTimes(shell.field, 30);
      run.advance(16);

      expect({
        kind: shell.field.ballKind,
        fading: imagesOf(scene.effects.fades)
          .filter((fade) => fade.visible)
          .map((fade) => fade.frame.name),
      }).toEqual({ kind: "normal", fading: [ballFrame("fire", 0)] });
    });

    it("fades a lost friend in its ink", async () => {
      const { shell, run, scene } = await startBoard();
      throwBall(shell.field, 13, 20, 0);
      throwBall(shell.field, 3, FIELD_HEIGHT - 0.5, 180, 1).ink = 2;
      run.advance(16);

      stepTimes(shell.field, 30);
      run.advance(16);

      expect(fadingFrames(scene)).toEqual([ballFrame("normal", 0, 2)]);
    });

    it("fades each ball lost at once in its own ink", async () => {
      const { shell, run, scene } = await startBoard();
      throwBall(shell.field, 3, FIELD_HEIGHT - 0.5, 180);
      throwBall(shell.field, 9, FIELD_HEIGHT - 0.5, 180, 1).ink = 2;
      run.advance(16);

      stepTimes(shell.field, 30);
      run.advance(16);

      expect([...fadingFrames(scene)].sort()).toEqual(
        [ballFrame("normal", 0), ballFrame("normal", 0, 2)].sort(),
      );
    });

    it("fades a lost friend in its ink, not in that of another record lost at its place", async () => {
      const { shell, run, scene } = await startBoard();
      throwBall(shell.field, 13, 20, 0);
      const friend = throwBall(shell.field, 3, FIELD_HEIGHT - 0.5, 180, 2);
      friend.ink = 2;
      run.advance(16);
      stepTimes(shell.field, 30);

      Object.assign(ballOf(shell.field, 1), { x: friend.x, ink: 4 });
      run.advance(16);

      expect(fadingFrames(scene)).toEqual([ballFrame("normal", 0, 2)]);
    });

    it("fades a lost friend in the ink its event keeps, though a cage frees another into its record before the event plays", async () => {
      const { shell, run, scene } = await startBoard((board) => {
        board.showField(["co"]);
      });
      throwBall(shell.field, 13, 20, 0);
      throwBall(shell.field, 3, FIELD_HEIGHT - 0.5, 180, 1).ink = 2;
      run.advance(16);
      stepTimes(shell.field, 30);

      hitBrick(
        shell.field,
        brickAt(shell.field, 0, 0),
        1,
        BRICKS_TOP,
        "breaks",
      );
      run.advance(16);

      const record = ballOf(shell.field, 1);
      expect({
        fading: fadingFrames(scene),
        record: { live: record.live, ink: record.ink },
      }).toEqual({
        fading: [ballFrame("normal", 0, 2)],
        record: { live: true, ink: 0 },
      });
    });

    it("opens each gate where it stood, in its frame, as the last key breaks", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        each.showField(GATED);
      });
      const metrics = metricsAt();
      openGates(shell);

      run.advance(16);

      expect(openingGates(scene)).toEqual(
        [1, 3].map((column) => ({
          x: toCanvasX(metrics, cellMiddleX(cellIndex(column, 0))),
          y: toCanvasY(metrics, cellMiddleY(cellIndex(column, 0))),
          frame: brickFrame(brickAt(shell.field, column, 0)),
          height: 1,
          alpha: 1,
          done: 0,
        })),
      );
    });

    it("thins each gate to a line along its middle and fades it as it opens", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        each.showField(GATED);
      });
      openGates(shell);
      run.advance(16);

      run.advance(OPEN_MS / 2);
      const halfway = openingGates(scene);

      expect(halfway).toMatchObject(
        [1, 3].map((_, i) => {
          const done = halfway[i]?.done ?? NaN;
          return {
            height: openingHeight(done),
            alpha: expect.closeTo(fadeAlpha(done)) as number,
            done: expect.closeTo(0.5, 1) as number,
          };
        }),
      );
    });

    it("has opened every gate once its time is up, and not before", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        each.showField(GATED);
      });
      openGates(shell);
      run.advance(16);

      run.advance(OPEN_MS - 32);
      const opening = openingGates(scene).length;
      run.advance(48);

      expect({ opening, opened: openingGates(scene).length }).toEqual({
        opening: 2,
        opened: 0,
      });
    });
  });

  describe("the last brick's hold", () => {
    it("holds the last brick's shards where they were thrown, then lets them fly", async () => {
      const { shell, run, scene } = await startBoard();
      clearLevel(shell);
      run.advance(16);
      const thrown = shardPlacesOf(scene);

      run.advance(HOLD_MS - 16);
      const held = shardPlacesOf(scene);
      run.advance(32);
      const flying = shardPlacesOf(scene);

      expect({
        held,
        moved: flying.some((place, i) => place.x !== thrown[i]?.x),
      }).toEqual({
        held: thrown,
        moved: true,
      });
    });

    it("holds the gates opening as the last brick's hit holds, then opens them on", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        each.showField(GATED);
      });
      openGates(shell);
      run.advance(16);
      hitBrick(shell.field, brickAt(shell.field, 0, 1), 1, BRICKS_TOP + 2);
      run.advance(16);
      const opening = openingGates(scene).map(({ done }) => done);

      run.advance(HOLD_MS - 16);
      const held = openingGates(scene).map(({ done }) => done);
      run.advance(32);
      const after = openingGates(scene).map(({ done }) => done);

      expect({
        opening: opening.length,
        held,
        on: after.map((done, i) => done > (opening[i] ?? 1)),
      }).toEqual({ opening: 2, held: opening, on: [true, true] });
    });

    it("holds a ring that plays as the level clears, then spreads it on", async () => {
      const { shell, run, scene } = await startBoard();
      shell.field.events.add("blast", 5, 4, cellIndex(2, 2));
      clearLevel(shell);
      run.advance(16);
      const ring = imagesOf(scene.effects.rings)[0];
      const thrown = ring?.scale;

      run.advance(HOLD_MS - 16);
      const held = ring?.scale;
      run.advance(32);

      expect({ held, spread: (ring?.scale ?? 0) > (thrown ?? 0) }).toEqual({
        held: thrown,
        spread: true,
      });
    });
  });
});
