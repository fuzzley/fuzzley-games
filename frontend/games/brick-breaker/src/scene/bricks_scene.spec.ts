import { SpritePlayer } from "@fz/phaser/sound";
import { imagesIn, objectsIn } from "@fz/phaser/testing";
import { Core, Textures } from "phaser";
import { hitBrick } from "../rules/bricks/bricks";
import { reshapeField } from "../rules/field/field";
import { cellIndex, cellMiddleX } from "../rules/grid";
import { paddleTopOf } from "../rules/paddle/paddle";
import { stepsIn } from "../rules/stepper";
import { BRICKS_TOP, FIELD_HEIGHT, TALLEST_FIELD } from "../rules/tuning";
import {
  brickAt,
  eventsOf,
  playWithoutBall,
  stepTimes,
  throwBall,
} from "../testing/field_picture";
import { PICTURE_FRAMES, atlasFrames } from "../view/art/art";
import { paddleShape } from "../view/art/paddle_art";
import { toCanvasY, toFieldX } from "../view/field/field_metrics";
import { SOUNDS } from "../view/effects/effects";
import { MOST_FINGERS } from "../view/steering/steering";
import {
  DROP_IN_MS,
  GLOW_AFTER_MS,
  GLOW_PULSE_MS,
  HOLD_MS,
  RING_MS,
} from "../view/effects/timing";
import { ATLAS } from "./atlas";
import spritemap from "./sounds/sounds.json";
import {
  DARK,
  type FakeShell,
  LIGHT,
  ROWS_DRAWN,
  aiming,
  letAim,
  metricsAt,
  showing,
  startBoard,
  stillness,
  tallestMetrics,
} from "./testing/board";
import {
  GATED,
  clearLevel,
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
  turnOffBumper,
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

  describe("the keys", () => {
    it("push the paddle while an arrow is held", async () => {
      const { shell, run } = await startBoard();

      run.key("keydown", "ArrowLeft");
      run.advance(16);

      expect(shell.lastSteer().push).toBe(-1);
    });

    it("stop pushing once the arrow is let go", async () => {
      const { shell, run } = await startBoard();
      run.key("keydown", "ArrowLeft");
      run.advance(16);

      run.key("keyup", "ArrowLeft");
      run.advance(16);

      expect(shell.lastSteer().push).toBe(0);
    });

    it("are let go as the window loses the player", async () => {
      const { shell, run } = await startBoard();
      run.key("keydown", "ArrowRight");
      run.advance(16);

      run.game.events.emit(Core.Events.BLUR);
      run.advance(16);

      expect(shell.lastSteer().push).toBe(0);
    });

    it("are let go as the page hides", async () => {
      const { shell, run } = await startBoard();
      run.key("keydown", "ArrowRight");
      run.advance(16);

      run.game.events.emit(Core.Events.HIDDEN);
      run.advance(16);

      expect(shell.lastSteer().push).toBe(0);
    });

    it("stay held as the focus moves to a button over the field", async () => {
      const { shell, run, keys } = await startBoard();
      const resume = document.createElement("button");
      keys.append(resume);
      run.key("keydown", "ArrowRight");
      run.advance(16);

      keys.dispatchEvent(new FocusEvent("focusout", { relatedTarget: resume }));
      run.advance(16);

      expect(shell.lastSteer().push).toBe(1);
    });

    it("keep a key held that is let go and pressed again within a frame, whatever comes after", async () => {
      const { shell, run } = await startBoard();
      run.key("keydown", "ArrowLeft");
      run.advance(16);

      run.key("keyup", "ArrowLeft");
      run.key("keydown", "ArrowLeft");
      run.key("keydown", "KeyQ", "q");
      run.advance(16);

      expect(shell.lastSteer().push).toBe(-1);
    });

    it("are let go as the focus leaves the field", async () => {
      const { shell, run, keys } = await startBoard();
      run.key("keydown", "ArrowRight");
      run.advance(16);

      keys.dispatchEvent(new FocusEvent("focusout", { relatedTarget: null }));
      run.advance(16);

      expect(shell.lastSteer().push).toBe(0);
    });

    it("turn into the commands they ask for, each once, however many come in a frame", async () => {
      const { shell, run } = await startBoard();

      run.key("keydown", "Space", " ");
      run.key("keydown", "Escape");
      run.key("keydown", "KeyP", "p");
      run.key("keydown", "Enter");
      run.advance(16);

      expect(shell.commands).toEqual(["launch", "pause", "toggle", "go"]);
    });

    it.each([
      ["a held key's repeat", "Space", " ", { repeat: true }],
      ["a shortcut with Ctrl", "KeyP", "p", { ctrlKey: true }],
      ["a shortcut with Alt", "KeyP", "p", { altKey: true }],
      ["a shortcut with Meta", "KeyP", "p", { metaKey: true }],
      ["a key the game doesn't use", "KeyQ", "q", {}],
    ] as const)("ignore %s", async (_, code, key, modifiers) => {
      const { shell, run } = await startBoard();

      run.key("keydown", code, key, modifiers);
      run.advance(16);

      expect(shell.commands).toEqual([]);
    });
  });

  describe("the pointer", () => {
    it("launches as the mouse is pressed", async () => {
      const { shell, run } = await startBoard();

      run.pointer("down", 200, 300);

      expect(shell.commands).toEqual(["launch"]);
    });

    it.each([
      ["the middle button", 1],
      ["the right button", 2],
      ["the back button", 3],
      ["the forward button", 4],
    ] as const)("doesn't launch at a press of %s", async (_, button) => {
      const { shell, run } = await startBoard();

      run.pointer("down", 200, 300, { button });
      run.pointer("up", 200, 300, { button });

      expect(shell.commands).toEqual([]);
    });

    it("steers the paddle to where the mouse moves", async () => {
      const { shell, run } = await startBoard();

      run.pointer("move", 150, 300);
      run.advance(16);

      expect(shell.lastSteer().to).toBe(toFieldX(metricsAt(), 150));
    });

    it("steers through the field as laid out on the frame it moved in", async () => {
      const { shell, run } = await startBoard();

      run.pointer("move", 150, 300);
      run.game.scale.resize(600, 400);
      run.advance(16);

      expect(shell.lastSteer().to).toBe(toFieldX(metricsAt(600, 400), 150));
    });

    it("follows a finger where the player asks it to", async () => {
      const { shell, run } = await startBoard((each) => {
        each.steering = "follow";
      });

      run.touch("start", 200, 300);
      run.touch("move", 150, 300);
      run.advance(16);

      expect(shell.lastSteer().to).toBe(toFieldX(metricsAt(), 150));
    });

    it("launches at a tap", async () => {
      const { shell, run } = await startBoard();

      run.touch("start", 200, 300);
      run.touch("end", 200, 300);

      expect(shell.commands).toEqual(["launch"]);
    });

    it("doesn't launch at a touch the browser takes away", async () => {
      const { shell, run } = await startBoard();

      run.touch("start", 200, 300);
      run.touch("cancel", 200, 300);

      expect(shell.commands).toEqual([]);
    });

    it("launches at a tap after a touch the browser took away", async () => {
      const { shell, run } = await startBoard();
      run.touch("start", 200, 300);
      run.touch("move", 230, 300);
      run.touch("cancel", 230, 300);

      run.touch("start", 200, 300);
      run.touch("end", 200, 300);

      expect(shell.commands).toEqual(["launch"]);
    });

    it("drags the paddle as a finger moves", async () => {
      const { shell, run } = await startBoard();

      run.touch("start", 200, 300);
      run.touch("move", 226, 300);
      run.advance(16);

      expect(shell.lastSteer().by).toBe(26 / metricsAt().unit);
    });
  });

  describe("the serve's aim", () => {
    it("is held by a launch key pressed while a ball waits, where the ball looks, launching nothing yet", async () => {
      const { shell, run } = await startBoard(aiming);

      run.key("keydown", "Space", " ");
      run.advance(16);

      expect({ commands: shell.commands, steer: shell.lastSteer() }).toEqual({
        commands: [],
        steer: {
          to: null,
          by: 0,
          push: 0,
          aim: 20,
          showsGuide: false,
          turnEnded: false,
        },
      });
    });

    it("launches as the launch key holding it is let go, once the next frame hands its aim on", async () => {
      const { shell, run } = await startBoard(aiming);
      run.key("keydown", "Space", " ");
      run.advance(16);

      run.key("keyup", "Space", " ");
      const atOnce = [...shell.commands];
      run.advance(16);

      expect({
        atOnce,
        commands: shell.commands,
        at: shell.aimsAtCommands,
      }).toEqual({ atOnce: [], commands: ["launch"], at: [20] });
    });

    it.each([
      [
        "the shell lets no press aim",
        (each: FakeShell) => {
          letAim(each, false);
        },
      ],
      ["the shell says nothing of it", () => undefined],
      [
        "no ball waits",
        (each: FakeShell) => {
          aiming(each);
          playWithoutBall(each.field);
        },
      ],
    ])(
      "isn't held while %s, a launch key launching at once",
      async (_, setUp) => {
        const { shell, run } = await startBoard(setUp);

        run.key("keydown", "Space", " ");
        run.advance(16);

        expect({
          commands: shell.commands,
          aim: shell.lastSteer().aim,
        }).toEqual({
          commands: ["launch"],
          aim: null,
        });
      },
    );

    it("turns by the arrows pressed while a launch key holds it", async () => {
      const { shell, run } = await startBoard(aiming);
      run.key("keydown", "Space", " ");

      run.key("keydown", "ArrowRight");
      run.advance(100, 100);

      expect(shell.lastSteer()).toMatchObject({ aim: 25, showsGuide: true });
    });

    it("shows the guide once a press is held long enough", async () => {
      const { shell, run } = await startBoard(aiming);
      run.key("keydown", "Space", " ");

      const shown = Array.from({ length: 10 }, () => {
        run.advance(16);
        return shell.lastSteer().showsGuide;
      });

      // 9 frames come to 144 ms, the 10th to 160.
      expect(shown.lastIndexOf(false)).toBe(8);
    });

    it("is called off as Esc pauses, its key launching nothing as it is let go", async () => {
      const { shell, run } = await startBoard(aiming);
      run.key("keydown", "Space", " ");
      run.advance(16);

      run.key("keydown", "Escape");
      run.key("keyup", "Space", " ");
      run.advance(16);

      expect({ commands: shell.commands, aim: shell.lastSteer().aim }).toEqual({
        commands: ["pause"],
        aim: null,
      });
    });

    it("launches nothing let go of once the shell lets no press aim, as the run pauses", async () => {
      const { shell, run } = await startBoard(aiming);
      run.pointer("down", 200, 300);
      run.pointer("up", 200, 300);

      letAim(shell, false);
      run.advance(16);

      expect(shell.commands).toEqual([]);
    });

    it("is called off as the player looks away", async () => {
      const { shell, run } = await startBoard(aiming);
      run.key("keydown", "Space", " ");
      run.advance(16);

      run.game.events.emit(Core.Events.BLUR);
      run.key("keyup", "Space", " ");
      run.advance(16);

      expect({ commands: shell.commands, aim: shell.lastSteer().aim }).toEqual({
        commands: [],
        aim: null,
      });
    });

    it("is held by the mouse pressed while a ball waits, which launches as it is let go", async () => {
      const { shell, run } = await startBoard(aiming);

      run.pointer("down", 200, 300);
      const pressed = [...shell.commands];
      run.pointer("up", 200, 300);
      run.advance(16);

      expect({ pressed, let: shell.commands }).toEqual({
        pressed: [],
        let: ["launch"],
      });
    });

    it("turns the way the mouse drags", async () => {
      const { shell, run } = await startBoard(aiming);
      run.pointer("down", 200, 300);

      run.pointer("move", 230, 270);
      run.advance(16);

      expect(shell.lastSteer()).toMatchObject({
        to: null,
        aim: 45,
        showsGuide: true,
      });
    });

    it("launches as the mouse is let go past the canvas", async () => {
      const { shell, run } = await startBoard(aiming);
      run.pointer("down", 200, 300);
      run.pointer("move", 230, 270);

      run.pointer("up", 230, 270, { on: document.body });
      run.advance(16);

      expect({ commands: shell.commands, at: shell.aimsAtCommands }).toEqual({
        commands: ["launch"],
        at: [45],
      });
    });

    it("is called off at a right-click, the mouse launching nothing as it is let go", async () => {
      const { shell, run } = await startBoard(aiming);
      run.pointer("down", 200, 300);

      run.pointer("down", 200, 300, { button: 2 });
      run.pointer("up", 200, 300, { button: 2 });
      run.pointer("up", 200, 300);
      run.advance(16);

      expect(shell.commands).toEqual([]);
    });

    it("turns the way a finger drags up, which launches at it as it lifts, though no frame came between", async () => {
      const { shell, run } = await startBoard(aiming);
      run.touch("start", 200, 300);
      run.touch("move", 230, 270);

      run.touch("end", 230, 270);
      run.advance(16);

      expect({ commands: shell.commands, at: shell.aimsAtCommands }).toEqual({
        commands: ["launch"],
        at: [45],
      });
    });

    it("is called off as the browser takes an aiming finger's touch away", async () => {
      const { shell, run } = await startBoard(aiming);
      run.touch("start", 200, 300);
      run.touch("move", 200, 270);

      run.touch("cancel", 200, 270);
      run.advance(16);

      expect({ commands: shell.commands, aim: shell.lastSteer().aim }).toEqual({
        commands: [],
        aim: null,
      });
    });

    it("listens for a second finger, whose press calls it off", async () => {
      const { scene } = await startBoard(aiming);

      expect(scene.input.manager.pointersTotal).toBe(MOST_FINGERS);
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

  describe("the sounds", () => {
    /**
     * Returns each sound the scenes play from now on, with how far it rose,
     * as they play it. The sprite can't load headless, so playing leaves
     * nothing else to look at.
     */
    function soundsPlayed(): [string, number][] {
      const played: [string, number][] = [];
      vi.spyOn(SpritePlayer.prototype, "play").mockImplementation(
        (name: string, config) => {
          played.push([name, config?.detune ?? 0]);
        },
      );
      return played;
    }

    afterEach(() => {
      vi.restoreAllMocks();
    });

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

    it("play a broken brick's, risen along its streak's scale", async () => {
      const { shell, run } = await startBoard();
      const played = soundsPlayed();
      shell.field.streak = 4;

      hitBrick(shell.field, brickAt(shell.field, 0, 0), 1, 3);
      run.advance(16);

      expect(played).toEqual([["broken", 900]]);
    });

    it("play a key's chime, risen along its streak's scale, and the gates' sweep as the last key opens them", async () => {
      const { shell, run } = await startBoard((each) => {
        each.showField(["ok="]);
      });
      const played = soundsPlayed();
      shell.field.streak = 2;

      hitBrick(shell.field, brickAt(shell.field, 1, 0), 3, BRICKS_TOP + 1);
      run.advance(16);

      expect(played).toEqual([
        ["key", 400],
        ["gates", 0],
      ]);
    });

    it("rattle a cage's bars as a hit bends one", async () => {
      const { shell, run } = await startBoard((each) => {
        each.showField(["oc"]);
      });
      const played = soundsPlayed();

      hitBrick(shell.field, brickAt(shell.field, 1, 0), 3, BRICKS_TOP + 1);
      run.advance(16);

      expect(played).toEqual([["cage", 0]]);
    });

    it("play a broken brick's bloop and a cage's rattle as it frees its friend", async () => {
      const { shell, run } = await startBoard((each) => {
        each.showField(["oc"]);
        playWithoutBall(each.field);
      });
      const cage = brickAt(shell.field, 1, 0);
      hitBrick(shell.field, cage, 3, BRICKS_TOP + 1);
      run.advance(16);
      const played = soundsPlayed();

      hitBrick(shell.field, cage, 3, BRICKS_TOP + 1);
      run.advance(16);

      expect(played).toEqual([
        ["broken", 0],
        ["cage", 0],
      ]);
    });

    it("boing a bumper as a ball turns off it", async () => {
      const played = soundsPlayed();

      await turnOffBumper();

      expect(played).toEqual([["bumper", 0]]);
    });

    it("boing a bumper as a bolt strikes it", async () => {
      const { shell, run } = await startBoard((each) => {
        each.showField(["oO"]);
      });
      const played = soundsPlayed();

      hitBrick(shell.field, brickAt(shell.field, 1, 0), 3, BRICKS_TOP + 1);
      run.advance(16);

      expect(played).toEqual([["bumper", 0]]);
    });

    it("whoosh as a ball comes out of a portal's twin", async () => {
      const { shell, run } = await startBoard((each) => {
        each.showField(["o", "......@", "", "", "", "", "", "", "......@"]);
      });
      throwBall(shell.field, cellMiddleX(cellIndex(6, 8)), 12, 0);
      stepTimes(shell.field, 4);
      const played = soundsPlayed();

      run.advance(16);

      expect({ events: eventsOf(shell.field), played }).toEqual({
        events: ["portalled"],
        played: [["portal", 0]],
      });
    });

    it("play nothing as a slider steps on the field's beat", async () => {
      const { shell, run } = await stepSlider();
      const played = soundsPlayed();

      run.advance(16);

      expect({ events: eventsOf(shell.field), played }).toEqual({
        events: ["slid"],
        played: [],
      });
    });

    it("play the clear's chord once the last brick's hit has held", async () => {
      const { shell, run } = await startBoard();
      const played = soundsPlayed();
      clearLevel(shell);
      run.advance(16);

      run.advance(HOLD_MS - 16);
      const holding = [...played];
      run.advance(16);

      expect({ holding, held: played }).toEqual({
        holding: [["broken", 200]],
        held: [
          ["broken", 200],
          ["cleared", 0],
        ],
      });
    });

    it("play the clear's chord after the hold where the player prefers less motion too", async () => {
      const { shell, run } = await startBoard(stillness);
      const played = soundsPlayed();
      clearLevel(shell);
      run.advance(16);

      run.advance(HOLD_MS - 16);
      const holding = [...played];
      run.advance(16);

      expect({ holding, held: played }).toEqual({
        holding: [["broken", 200]],
        held: [
          ["broken", 200],
          ["cleared", 0],
        ],
      });
    });

    it("play the chime once, after the hold, as the points bring a life with the clear", async () => {
      const { shell, run } = await startBoard();
      const played = soundsPlayed();
      clearLevel(shell);
      shell.chimesCalled += 1;
      run.advance(16);

      run.advance(HOLD_MS - 16);
      const holding = [...played];
      run.advance(16);

      expect({ holding, held: played }).toEqual({
        holding: [["broken", 200]],
        held: [
          ["broken", 200],
          ["cleared", 0],
        ],
      });
    });

    it("play the last level's chord at once as a new level starts during its wait", async () => {
      const { shell, run } = await startBoard(stillness);
      const played = soundsPlayed();
      clearLevel(shell);
      run.advance(16);

      shell.showField(ROWS_DRAWN);
      run.advance(16);

      expect(played).toEqual([
        ["broken", 200],
        ["cleared", 0],
      ]);
    });

    it("play the chime each time the shell calls for it", async () => {
      const { shell, run } = await startBoard();
      const played = soundsPlayed();

      shell.chimesCalled += 1;
      run.advance(16);
      run.advance(16);
      shell.chimesCalled += 1;
      run.advance(16);

      expect(played).toEqual([
        ["cleared", 0],
        ["cleared", 0],
      ]);
    });

    it("play no chime the shell called for before the scene began", async () => {
      const played = soundsPlayed();

      await startBoard((shell) => {
        shell.chimesCalled = 3;
      });

      expect(played).toEqual([]);
    });

    it("leave the field playing where they can't be loaded", async () => {
      const { shell, run, scene } = await startBoard();

      hitBrick(shell.field, brickAt(shell.field, 0, 0), 1, 3);
      run.advance(16);

      expect(scene.sounds.loaded).toBe(false);
      expect(shardsOf(scene)).not.toHaveLength(0);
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
