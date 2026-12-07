import { Core } from "phaser";
import { playWithoutBall } from "../testing/field_picture";
import { toFieldX } from "../view/field/field_metrics";
import { MOST_FINGERS } from "../view/steering/steering";
import { type FakeShell, aiming, metricsAt, startBoard } from "./testing/board";

describe("BricksScene input", () => {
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
          each.letAim(false);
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

      shell.letAim(false);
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
});
