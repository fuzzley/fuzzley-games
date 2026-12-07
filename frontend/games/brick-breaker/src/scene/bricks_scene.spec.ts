import { imagesIn, objectsIn } from "@fz/phaser/testing";
import { Core, Textures } from "phaser";
import { hitBrick } from "../rules/bricks/bricks";
import { reshapeField } from "../rules/field/field";
import { cellIndex } from "../rules/grid";
import { paddleTopOf } from "../rules/paddle/paddle";
import { stepsIn } from "../rules/stepper";
import { BRICKS_TOP, FIELD_HEIGHT, TALLEST_FIELD } from "../rules/tuning";
import { brickAt, throwBall } from "../testing/field_picture";
import { PICTURE_FRAMES, atlasFrames } from "../view/art/art";
import { paddleShape } from "../view/art/paddle_art";
import { toCanvasY } from "../view/field/field_metrics";
import {
  DROP_IN_MS,
  GLOW_AFTER_MS,
  GLOW_PULSE_MS,
  RING_MS,
} from "../view/effects/timing";
import { ATLAS } from "./atlas";
import {
  DARK,
  LIGHT,
  ROWS_DRAWN,
  metricsAt,
  showing,
  startBoard,
  stillness,
  tallestMetrics,
} from "./testing/board";
import {
  GATED,
  countShown,
  fadingEyes,
  flyAcross,
  imagesOf,
  leftOfPlace,
  markedAt,
  meetPaddle,
  openGates,
  openingGates,
  scaleOf,
  shardsOf,
  stepSlider,
  stepTo,
  tailDotsOf,
} from "./testing/scene_helpers";

describe("BricksScene", () => {
  describe("each frame", () => {
    it("hands the shell the time each frame took", async () => {
      const { shell, run } = await startBoard();

      run.advance(48, 16);

      expect(shell.ticks.slice(-3).map((tick) => tick.deltaMs)).toEqual([
        16, 16, 16,
      ]);
    });

    it("says it is ready once it has drawn its first frame", async () => {
      const { run } = await startBoard();

      expect(run.ready).toBe(true);
    });

    it("plays each event once, however many frames pass", async () => {
      const { shell, run, scene } = await startBoard();
      shell.field.events.add("blast", 5, 4, cellIndex(2, 2));

      run.advance(RING_MS * 3);

      expect(showing(imagesOf(scene.effects.rings))).toBe(0);
    });
  });

  describe("the layout", () => {
    it("tells the shell where the field lies", async () => {
      const { shell } = await startBoard();

      expect(shell.layouts).toEqual([metricsAt()]);
    });

    it("lays the field out again when the canvas changes size", async () => {
      const { shell, run } = await startBoard();

      run.game.scale.resize(600, 400);
      run.advance(16);

      expect(shell.layouts.at(-1)).toEqual(metricsAt(600, 400));
    });

    it("lays the field out again as it is reshaped", async () => {
      const { shell, run } = await startBoard();

      reshapeField(shell.field, TALLEST_FIELD);
      run.advance(16);

      expect(shell.layouts.at(-1)).toEqual(tallestMetrics());
    });

    it("draws a field reshaped in the shell's tick at its new layout that frame", async () => {
      const { shell, run, scene } = await startBoard();
      shell.heightAsked = TALLEST_FIELD;

      run.advance(16);

      expect(scene.paddle.body.y).toBe(
        toCanvasY(tallestMetrics(), paddleTopOf(TALLEST_FIELD)),
      );
    });

    it("leaves the room for a finger under the field the shell asks for", async () => {
      const { shell, run } = await startBoard();

      shell.fingerSpace = 64;
      run.advance(16);

      expect(shell.layouts.at(-1)).toEqual(metricsAt(400, 400, 64));
    });

    it("bakes the atlas again at a new unit", async () => {
      const { run, scene } = await startBoard();

      run.game.scale.resize(600, 600);
      run.advance(16);

      expect(scene.textures.getFrame(ATLAS, "plain-0").width).toBe(
        2 * metricsAt(600, 600).unit,
      );
    });

    it("has every image take up its frame anew at a new unit, and the paddle's bar its new height", async () => {
      const { run, scene } = await startBoard();

      run.game.scale.resize(600, 600);
      run.advance(16);

      expect({
        stale: imagesIn(scene)
          .filter(
            (image) =>
              image.width !== image.frame.width ||
              image.displayOriginX !== image.originX * image.frame.width,
          )
          .map((image) => image.frame.name),
        paddle: scene.paddle.body.height,
      }).toEqual({
        stale: [],
        paddle: paddleShape(metricsAt(600, 600)).bar,
      });
    });

    it("bakes once for a new unit and a new palette in the same frame", async () => {
      const { shell, run } = await startBoard();
      const baked = shell.bakes.length;

      run.game.scale.resize(600, 600);
      shell.colors = DARK;
      run.advance(16);

      expect(shell.bakes.length - baked).toBe(1);
    });
  });

  describe("the atlas", () => {
    it("holds every frame of the view's art", async () => {
      const { scene } = await startBoard();
      const names = atlasFrames(LIGHT, metricsAt()).map((frame) => frame.name);

      const missing = names.filter(
        (name) => !scene.textures.get(ATLAS).has(name),
      );

      expect(missing).toEqual([]);
    });
  });

  describe("where the player prefers less motion", () => {
    it("plays no flourish", async () => {
      const { shell, run, scene } = await startBoard(stillness);
      throwBall(shell.field, 4, 20, 0);
      shell.field.ballKind = "fire";
      hitBrick(shell.field, brickAt(shell.field, 1, 0), 3, BRICKS_TOP + 1);
      hitBrick(shell.field, brickAt(shell.field, 0, 0), 1, BRICKS_TOP + 1);
      shell.field.events.add("blast", 5, 4, cellIndex(2, 2));
      shell.field.events.add("lost", 6, FIELD_HEIGHT);
      shell.field.events.add("regrown", 1, BRICKS_TOP + 0.5, cellIndex(0, 0));

      run.advance(16);

      expect({
        shards: shardsOf(scene).length,
        embers: scene.balls.embers.getAliveParticleCount(),
        rings: showing(imagesOf(scene.effects.rings)),
        fades: showing(imagesOf(scene.effects.fades)),
        eyes: showing(fadingEyes(scene.effects.fades)),
        shaking: scene.cameras.main.shakeEffect.isRunning,
        scaled: scene.bricks.images.filter((image) => image.scale !== 1).length,
      }).toEqual({
        shards: 0,
        embers: 0,
        rings: 0,
        fades: 0,
        eyes: 0,
        shaking: false,
        scaled: 0,
      });
    });

    it("opens the gates at once as the last key breaks", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        stillness(each);
        each.showField(GATED);
      });
      openGates(shell);

      run.advance(16);

      expect({
        opening: openingGates(scene),
        shown: [1, 3].map(
          (column) => scene.bricks.images[cellIndex(column, 0)]?.visible,
        ),
      }).toEqual({ opening: [], shown: [false, false] });
    });

    it("squashes no ball and dips no pad as they meet", async () => {
      const { shell, scene } = await meetPaddle(stillness);
      const metrics = metricsAt();

      expect({
        ball: scaleOf(scene.balls.images[0]),
        pad: scene.paddle.pad.y,
      }).toEqual({
        ball: [1, 1],
        pad:
          toCanvasY(metrics, shell.field.paddle.top) +
          paddleShape(metrics).pad.top,
      });
    });

    it("shows a slider that stepped at its new cell at once", async () => {
      const { run, scene } = await stepSlider(stillness);

      run.advance(16);

      expect({
        left: scene.bricks.images[cellIndex(0, 0)]?.visible,
        shown: scene.bricks.images[cellIndex(1, 0)]?.visible,
        behind: leftOfPlace(scene, cellIndex(1, 0)),
      }).toEqual({ left: false, shown: true, behind: 0 });
    });

    it("plays no streak's step", async () => {
      const { scene } = await stepTo(5, stillness);

      expect({
        ring: scene.streak.ring.visible,
        count: countShown(scene),
      }).toEqual({ ring: false, count: undefined });
    });

    it("plays nothing as a broken brick takes the streak to the level's mark", async () => {
      const { scene } = await stepTo(15, (shell) => {
        markedAt(15)(shell);
        stillness(shell);
      });

      expect({
        ring: scene.streak.ring.visible,
        count: countShown(scene),
      }).toEqual({ ring: false, count: undefined });
    });

    it("draws no ball's tail in a streak", async () => {
      const { scene } = await flyAcross(20, stillness);

      const shown = tailDotsOf(scene);

      expect(shown).toEqual([]);
    });

    it("holds the last bricks' glow still", async () => {
      const { shell, run, scene } = await startBoard(stillness);

      shell.field.steps = stepsIn(GLOW_AFTER_MS + GLOW_PULSE_MS / 2);
      run.advance(16);

      expect(scene.glow.images[0]?.alpha).toBe(1);
    });

    it("holds the last bricks' glow still once the player turns motion off", async () => {
      const { shell, run, scene } = await startBoard();
      stillness(shell);

      shell.field.steps = stepsIn(GLOW_AFTER_MS + GLOW_PULSE_MS / 2);
      run.advance(16);

      expect(scene.glow.images[0]?.alpha).toBe(1);
    });
  });

  describe("a new level", () => {
    it("makes no game object after the first", async () => {
      const { shell, run, scene } = await startBoard();
      const first = objectsIn(scene);

      shell.showField(["*?~+#"]);
      throwBall(shell.field, 4, 20, 0);
      shell.field.ballKind = "fire";
      hitBrick(shell.field, brickAt(shell.field, 0, 0), 1, BRICKS_TOP + 1);
      shell.field.events.add("lost", 6, FIELD_HEIGHT);
      shell.field.effects.net.capsule = "net";
      run.advance(DROP_IN_MS);

      expect(objectsIn(scene)).toBe(first);
    });

    it("stops what the last level set off", async () => {
      const { shell, run, scene } = await startBoard();
      throwBall(shell.field, 4, 20, 0);
      shell.field.ballKind = "fire";
      hitBrick(shell.field, brickAt(shell.field, 0, 0), 1, BRICKS_TOP + 1);
      hitBrick(shell.field, brickAt(shell.field, 1, 0), 3, BRICKS_TOP + 1);
      shell.field.events.add("blast", 5, 4, cellIndex(2, 2));
      shell.field.events.add("lost", 6, FIELD_HEIGHT);
      run.advance(16);

      shell.showField(ROWS_DRAWN);
      run.advance(16);

      expect({
        shards: shardsOf(scene).length,
        embers: scene.balls.embers.getAliveParticleCount(),
        rings: showing(imagesOf(scene.effects.rings)),
        fades: showing(imagesOf(scene.effects.fades)),
        eyes: showing(fadingEyes(scene.effects.fades)),
        shaking: scene.cameras.main.shakeEffect.isRunning,
        scaled: scene.bricks.images.filter((image) => image.scale !== 1).length,
      }).toEqual({
        shards: 0,
        embers: 0,
        rings: 0,
        fades: 0,
        eyes: 0,
        shaking: false,
        scaled: 0,
      });
    });

    it("stops the last level's gates opening", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        each.showField(GATED);
      });
      openGates(shell);
      run.advance(16);

      shell.showField(ROWS_DRAWN);
      run.advance(16);

      expect(openingGates(scene)).toEqual([]);
    });

    it("stops the last level's streak's step", async () => {
      const { shell, run, scene } = await stepTo(5);

      shell.showField(ROWS_DRAWN);
      run.advance(16);

      expect({
        ring: scene.streak.ring.visible,
        count: countShown(scene),
      }).toEqual({ ring: false, count: undefined });
    });

    it("rounds a ball and raises the pad the last level's meeting left", async () => {
      const { shell, run, scene } = await meetPaddle();
      const metrics = metricsAt();

      shell.showField(ROWS_DRAWN);
      run.advance(16);

      expect({
        ball: scaleOf(scene.balls.images[0]),
        pad: scene.paddle.pad.y,
      }).toEqual({
        ball: [1, 1],
        pad:
          toCanvasY(metrics, shell.field.paddle.top) +
          paddleShape(metrics).pad.top,
      });
    });

    it("starts each ball's tail anew", async () => {
      const { shell, run, scene } = await flyAcross(20);

      shell.showField(ROWS_DRAWN);
      throwBall(shell.field, 14.5, 20, 90);
      shell.field.streak = 20;
      run.advance(16);

      expect(tailDotsOf(scene)).toEqual([]);
    });

    it("plays the new level's events from its first", async () => {
      const { shell, run, scene } = await startBoard();
      shell.field.events.add("wall", 0, 5);
      shell.field.events.add("wall", 0, 6);
      run.advance(16);

      shell.showField(ROWS_DRAWN);
      shell.field.events.add("blast", 5, 4, cellIndex(2, 2));
      run.advance(16);

      expect(showing(imagesOf(scene.effects.rings))).toBe(1);
    });
  });

  describe("the pictures", () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("are none of them encoded as the atlas is baked", async () => {
      const encode = vi.spyOn(Textures.TextureManager.prototype, "getBase64");
      const { shell, run } = await startBoard();
      shell.colors = DARK;

      run.advance(16);

      expect(encode).not.toHaveBeenCalled();
    });

    it("hand How to play the atlas's picture of each brick, ball and capsule as the shell asks for them", async () => {
      const { shell, scene } = await startBoard();
      const baked = (frame: string): string =>
        scene.textures.getBase64(ATLAS, frame);

      const pictures = shell.askPictures();

      expect([
        pictures.bricks.tough,
        pictures.balls.fire,
        pictures.capsules.net,
      ]).toEqual([
        baked(PICTURE_FRAMES.bricks.tough),
        baked(PICTURE_FRAMES.balls.fire),
        baked(PICTURE_FRAMES.capsules.net),
      ]);
    });

    it("are kept until the atlas is baked again", async () => {
      const { shell, run } = await startBoard();
      const asked = shell.askPictures();
      run.advance(16);

      const again = shell.askPictures();

      expect(again).toBe(asked);
    });

    it("are encoded anew once the atlas is baked again, as in a new palette", async () => {
      const { shell, run } = await startBoard();
      const asked = shell.askPictures();
      shell.colors = DARK;
      run.advance(16);

      const again = shell.askPictures();

      // The headless canvas encodes a picture as its size alone, so only a
      // new encoding tells this bake's from the last.
      expect(again).not.toBe(asked);
    });
  });

  describe("once it ends", () => {
    it("calls the shell no more, and lets go of the game's events", async () => {
      const awayEvents = [Core.Events.BLUR, Core.Events.HIDDEN];
      let listening: number[] = [];
      const { shell, run, scene } = await startBoard(undefined, (game) => {
        listening = awayEvents.map((name) => game.events.listenerCount(name));
      });
      const calls = (): number =>
        shell.ticks.length + shell.layouts.length + shell.bakes.length;

      run.game.scene.stop(scene.key);
      const before = calls();
      run.advance(48);
      run.key("keydown", "Space", " ");
      run.advance(16);

      expect({
        calls: calls() - before,
        commands: shell.commands,
        listening: awayEvents.map((name) =>
          run.game.events.listenerCount(name),
        ),
      }).toEqual({ calls: 0, commands: [], listening });
    });
  });
});
