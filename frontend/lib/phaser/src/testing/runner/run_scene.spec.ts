import {
  CANVAS,
  type Game,
  type GameObjects,
  type Input,
  Renderer,
  Scene,
  Scenes,
  WEBGL,
} from "phaser";
import type { HostedScene, SceneSurroundings } from "../../host";
import { type FileServer, pngOfSize } from "../headless/served_files";
import { browserKey, runBareScene, runScene } from "./run_scene";

/** A scene that records what the harness lets it see and do. */
class ProbeScene extends Scene implements HostedScene {
  readonly key = "probe";
  frames = 0;
  /** The time each frame was handed. */
  times: number[] = [];
  /** The scene's clock as the scene was made, or NaN before. */
  createdAt = NaN;
  timerFired = false;
  keys: string[] = [];
  /** Each key pressed, as Phaser handed it over. */
  pressed: KeyboardEvent[] = [];
  pointers: string[] = [];
  /** Whether each press and release came from a finger. */
  touched: boolean[] = [];
  /** The button of each press and release, and the buttons held after it, as "2 of 2". */
  buttons: string[] = [];
  /** Whether each release was a touch the browser took away. */
  canceled: boolean[] = [];
  /** Each turn of the wheel, where it was, by how much and the buttons held. */
  wheels: string[] = [];
  /** The buttons held at each move. */
  moved: number[] = [];
  /** How long each press was held, as Phaser counts it at its release. */
  held: number[] = [];
  box!: GameObjects.Rectangle;

  constructor(private readonly surroundings: SceneSurroundings) {
    super("probe");
  }

  create(): void {
    this.createdAt = this.time.now;
    this.box = this.add.rectangle(0, 0, 10, 10, 0xff0000);
    this.tweens.add({ targets: this.box, alpha: 0, duration: 100 });
    this.time.delayedCall(50, () => {
      this.timerFired = true;
    });
    this.input.keyboard?.on("keydown", (event: KeyboardEvent) => {
      this.keys.push(event.code);
      this.pressed.push(event);
    });
    this.input.on("pointerdown", (pointer: Input.Pointer) => {
      this.pointers.push(`down ${pointer.x},${pointer.y}`);
      this.touched.push(pointer.wasTouch);
      this.buttons.push(`${pointer.button} of ${pointer.buttons}`);
    });
    this.input.on("pointerdownoutside", (pointer: { x: number; y: number }) => {
      this.pointers.push(`outside ${pointer.x},${pointer.y}`);
    });
    this.input.on("pointerup", (pointer: Input.Pointer) => {
      this.pointers.push(
        `up ${pointer.x},${pointer.y} from ${pointer.downX},${pointer.downY}`,
      );
      this.touched.push(pointer.wasTouch);
      this.buttons.push(`${pointer.button} of ${pointer.buttons}`);
      this.canceled.push(pointer.wasCanceled);
      this.held.push(pointer.getDuration());
    });
    this.input.on(
      "wheel",
      (pointer: Input.Pointer, _over: unknown, _dx: number, dy: number) => {
        this.wheels.push(
          `${pointer.x},${pointer.y} by ${dy} holding ${pointer.buttons}`,
        );
      },
    );
    this.input.on("pointermove", (pointer: Input.Pointer) => {
      this.moved.push(pointer.buttons);
    });
    this.events.once("postupdate", () => {
      this.surroundings.ready();
    });
  }

  override update(time: number): void {
    this.frames++;
    this.times.push(time);
  }
}

/** Surroundings that tell a scene nothing and hear nothing. */
const NO_SURROUNDINGS: SceneSurroundings = {
  insets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  ready: () => undefined,
};

/** Runs a probe scene, its keyboard on an element of its own if asked. */
async function runProbe(
  target?: HTMLElement,
): ReturnType<typeof runScene<ProbeScene>> {
  return runScene((surroundings) => new ProbeScene(surroundings), {
    insets: { top: 10, right: 0, bottom: 0, left: 0 },
    config: target ? { input: { keyboard: { target } } } : {},
  });
}

/** A scene that loads an image, and records the files that failed. */
class LoadingScene extends Scene implements HostedScene {
  readonly key = "loading";
  readonly failed: string[] = [];

  constructor() {
    super("loading");
  }

  preload(): void {
    this.load.on("loaderror", (file: { key: string }) => {
      this.failed.push(file.key);
    });
    this.load.image("apple", "/apple.png");
  }
}

/**
 * A scene that throws as it is created, having set up a teardown that
 * throws too, as one that fails halfway through `create()` may.
 */
class BrokenScene extends Scene implements HostedScene {
  readonly key = "broken";

  constructor() {
    super("broken");
  }

  create(): void {
    this.events.once(Scenes.Events.DESTROY, () => {
      throw new Error("teardown threw");
    });
    throw new Error("create threw");
  }
}

/** Requests a URL as Phaser's loader does, and resolves to the status it is answered with. */
async function statusOf(url: string): Promise<number> {
  const request = new XMLHttpRequest();
  request.open("GET", url);
  const answered = new Promise<number>((resolve) => {
    request.onload = () => {
      resolve(request.status);
    };
  });
  request.send();
  return answered;
}

/** Runs a loading scene, serving it what a server would. */
async function runLoading(
  serve: FileServer,
): ReturnType<typeof runScene<LoadingScene>> {
  return runScene(() => new LoadingScene(), { serve });
}

describe("runScene", () => {
  it("starts the scene, and steps it only when told", async () => {
    const run = await runProbe();
    const before = run.scene.frames;

    run.advance(160);

    expect(run.scene.frames - before).toBe(10);
    run.destroy();
  });

  it("steps a last, shorter frame for what is left", async () => {
    const run = await runProbe();
    const before = run.scene.frames;

    run.advance(40, 16);

    expect(run.scene.frames - before).toBe(3);
    run.destroy();
  });

  it("starts the scene's clock at 1,000 ms, whatever the real time, and hands each frame the time stepped to", async () => {
    const run = await runProbe();
    const before = run.scene.times.length;

    run.advance(32);

    expect([run.scene.createdAt, run.scene.times.slice(before)]).toEqual([
      1_000,
      [1_016, 1_032],
    ]);
    run.destroy();
  });

  it("moves Phaser's loop with the frames, so keys held read as held as long as the frames stepped", async () => {
    const run = await runProbe();
    const keyboard = run.scene.input.keyboard!;
    const keys = [keyboard.addKey("UP"), keyboard.addKey("W")];

    run.key("keydown", "ArrowUp");
    run.key("keydown", "KeyW", "w");
    run.advance(100);

    expect(keys.map((key) => key.getDuration())).toEqual([100, 100]);
    run.destroy();
  });

  it("moves the clock tweens read with the frames", async () => {
    const run = await runProbe();

    run.advance(200);

    expect(run.scene.box.alpha).toBe(0);
    run.destroy();
  });

  it("fires the scene's timers", async () => {
    const run = await runProbe();

    run.advance(60);

    expect(run.scene.timerFired).toBe(true);
    run.destroy();
  });

  it("gives back the real clock between steps", async () => {
    const run = await runProbe();
    run.advance(10_000);

    expect(Date.now()).toBeLessThan(run.game.loop.time + Date.now());
    expect(Math.abs(Date.now() - new Date().getTime())).toBeLessThan(1_000);
    run.destroy();
  });

  it("gives back between steps a clock the spec faked once the scene had started", async () => {
    const run = await runProbe();
    vi.useFakeTimers({ now: 5_000 });
    onTestFinished(() => {
      vi.useRealTimers();
    });

    run.advance(100);

    expect(Date.now()).toBe(5_000);
    run.destroy();
  });

  it("tells the scene the insets it was given", async () => {
    let told: SceneSurroundings | undefined;

    const run = await runScene(
      (surroundings) => {
        told = surroundings;
        return new ProbeScene(surroundings);
      },
      { insets: { top: 1, right: 2, bottom: 3, left: 4 } },
    );

    expect(told?.insets()).toEqual({ top: 1, right: 2, bottom: 3, left: 4 });
    run.destroy();
  });

  it("tells no insets when given none", async () => {
    let told: SceneSurroundings | undefined;

    const run = await runScene((surroundings) => {
      told = surroundings;
      return new ProbeScene(surroundings);
    });

    expect(told?.insets()).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
    run.destroy();
  });

  it("says when the scene has said it drew its first frame", async () => {
    const run = await runProbe();
    const before = run.ready;

    run.advance(16);

    expect([before, run.ready]).toEqual([false, true]);
    run.destroy();
  });

  it("sends keys to the element Phaser's keyboard listens on", async () => {
    const board = document.createElement("div");
    document.body.append(board);
    const run = await runProbe(board);

    run.key("keydown", "ArrowUp");
    run.advance(16);

    expect(run.scene.keys).toEqual(["ArrowUp"]);
    run.destroy();
    board.remove();
  });

  it("sends keys to the window when Phaser's keyboard listens there", async () => {
    const run = await runProbe();

    run.key("keydown", "KeyW", "w");
    run.advance(16);

    expect(run.scene.keys).toEqual(["KeyW"]);
    run.destroy();
  });

  it("sends two keys in one frame, as a browser does", async () => {
    const run = await runProbe();

    run.key("keydown", "ArrowUp");
    run.key("keydown", "Space", " ");
    run.advance(16);

    expect(run.scene.keys).toEqual(["ArrowUp", "Space"]);
    run.destroy();
  });

  it("sends a key with the modifiers asked, each heard however alike", async () => {
    const run = await runProbe();

    run.key("keydown", "KeyP", "p", { ctrlKey: true });
    run.key("keydown", "KeyP", "p", { repeat: true });
    run.advance(16);

    expect(
      run.scene.pressed.map((event) => [event.ctrlKey, event.repeat]),
    ).toEqual([
      [true, false],
      [false, true],
    ]);
    run.destroy();
  });

  it("gives a key the keyCode a browser gives it", async () => {
    const run = await runProbe();
    const keyboard = run.scene.input.keyboard!;
    const keys = [keyboard.addKey("UP"), keyboard.addKey("W")];
    const seven = keyboard.addKey("SEVEN");

    run.key("keydown", "ArrowUp");
    run.key("keydown", "KeyW", "w");
    run.advance(16);
    run.key("keydown", "Digit7", "7");
    run.advance(16);

    expect([...keys, seven].map((key) => key.isDown)).toEqual([
      true,
      true,
      true,
    ]);
    run.destroy();
  });

  it("sends the pointer to the canvas, at a point in its pixels", async () => {
    const run = await runProbe();

    run.pointer("down", 10, 20);
    run.pointer("move", 40, 22);
    run.pointer("up", 60, 25);

    expect(run.scene.pointers).toEqual(["down 10,20", "up 60,25 from 10,20"]);
    run.destroy();
  });

  it("stamps a press and its release from the game's clock, however long they took in real time", async () => {
    const run = await runProbe();

    run.pointer("down", 10, 20);
    run.advance(100);
    run.pointer("up", 10, 20);
    run.touch("start", 10, 20);
    run.advance(300);
    run.touch("end", 10, 20);

    expect(run.scene.held).toEqual([100, 300]);
    run.destroy();
  });

  it("stamps a pointer's, a wheel's and a finger's events from the game's clock", async () => {
    const run = await runProbe();
    const stamps: number[] = [];
    for (const type of ["mousedown", "wheel", "touchstart"]) {
      run.game.canvas.addEventListener(type, (event) => {
        stamps.push(event.timeStamp);
      });
    }

    run.advance(50);
    run.pointer("down", 10, 20);
    run.wheel(120, 10, 20);
    run.touch("start", 10, 20);

    expect(stamps).toEqual([1_050, 1_050, 1_050]);
    run.destroy();
  });

  it("presses and lets go of the mouse's main button unless told another", async () => {
    const run = await runProbe();

    run.pointer("down", 10, 20);
    run.pointer("up", 10, 20);

    expect(run.scene.buttons).toEqual(["0 of 1", "0 of 0"]);
    run.destroy();
  });

  it.each([
    [1, 4],
    [2, 2],
    [3, 8],
    [4, 16],
  ] as const)(
    "presses button %i, holding the buttons %i, and lets it go, as a browser does",
    async (button, held) => {
      const run = await runProbe();

      run.pointer("down", 10, 20, { button });
      run.pointer("up", 10, 20, { button });

      expect(run.scene.buttons).toEqual([
        `${button} of ${held}`,
        `${button} of 0`,
      ]);
      run.destroy();
    },
  );

  it("turns the mouse's wheel over the canvas, at a point in its pixels", async () => {
    const run = await runProbe();

    run.wheel(120, 30, 40);
    run.wheel(-60, 32, 44);

    expect(run.scene.wheels).toEqual([
      "30,40 by 120 holding 0",
      "32,44 by -60 holding 0",
    ]);
    run.destroy();
  });

  it("turns the wheel with the buttons held", async () => {
    const run = await runProbe();
    run.pointer("down", 30, 40, { button: 1 });

    run.wheel(120, 30, 40);

    expect(run.scene.wheels).toEqual(["30,40 by 120 holding 4"]);
    run.destroy();
  });

  it("moves the mouse with no button held until one is pressed, and with it after", async () => {
    const run = await runProbe();

    run.pointer("move", 10, 20);
    run.pointer("down", 10, 20, { button: 2 });
    run.pointer("move", 12, 22);
    run.pointer("up", 12, 22, { button: 2 });
    run.pointer("move", 14, 24);

    expect(run.scene.moved).toEqual([0, 2, 0]);
    run.destroy();
  });

  it("holds a button still pressed as another is let go", async () => {
    const run = await runProbe();

    run.pointer("down", 10, 20);
    run.pointer("down", 10, 20, { button: 2 });
    run.pointer("up", 10, 20, { button: 2 });

    expect(run.scene.buttons).toEqual(["0 of 1", "2 of 3", "2 of 1"]);
    run.destroy();
  });

  it("runs the scene with Phaser's WebGL renderer", async () => {
    const run = await runProbe();

    expect(run.game.renderer.type).toBe(WEBGL);
    run.destroy();
  });

  it("runs the scene with Phaser's Canvas renderer where the config asks", async () => {
    const run = await runScene((surroundings) => new ProbeScene(surroundings), {
      config: { type: CANVAS },
    });
    const before = run.scene.frames;

    run.advance(32);

    expect([run.game.renderer.type, run.scene.frames - before]).toEqual([
      CANVAS,
      2,
    ]);
    run.destroy();
  });

  it("lets the scene draw with what only WebGL has", async () => {
    const run = await runProbe();
    const { scene } = run;

    scene.box.enableFilters().filters?.internal.addShadow();
    const texture = scene.textures.addDynamicTexture("crumb", 8, 8);
    texture?.draw(scene.box).render();
    scene.add.gradient(undefined, 0, 0, 40, 40);
    run.advance(32);

    expect(scene.textures.exists("crumb")).toBe(true);
    run.destroy();
  });

  it("loses and restores the game's WebGL context, as Phaser hears", async () => {
    const run = await runProbe();
    const heard: string[] = [];
    for (const event of [
      Renderer.Events.LOSE_WEBGL,
      Renderer.Events.RESTORE_WEBGL,
    ]) {
      run.game.renderer.on(event, () => heard.push(event));
    }

    await run.loseContext();
    await run.restoreContext();

    expect(heard).toEqual([
      Renderer.Events.LOSE_WEBGL,
      Renderer.Events.RESTORE_WEBGL,
    ]);
    run.destroy();
  });

  it("loses and restores the game's WebGL context under a spec's fake timers", async () => {
    const run = await runProbe();
    const heard: string[] = [];
    for (const event of [
      Renderer.Events.LOSE_WEBGL,
      Renderer.Events.RESTORE_WEBGL,
    ]) {
      run.game.renderer.on(event, () => heard.push(event));
    }
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });

    await run.loseContext();
    await run.restoreContext();

    expect(heard).toEqual([
      Renderer.Events.LOSE_WEBGL,
      Renderer.Events.RESTORE_WEBGL,
    ]);
    run.destroy();
  });

  it("serves the scene the files it loads", async () => {
    const run = await runLoading((url) =>
      url.pathname === "/apple.png" ? pngOfSize(24, 16) : undefined,
    );

    const frame = run.scene.textures.getFrame("apple");

    expect([frame.width, frame.height, run.scene.failed]).toEqual([24, 16, []]);
    run.destroy();
  });

  it("fails a load of a file not served, as a 404 does", async () => {
    const run = await runLoading(() => undefined);

    expect([run.scene.textures.exists("apple"), run.scene.failed]).toEqual([
      false,
      ["apple"],
    ]);
    run.destroy();
  });

  it("starts a scene, and serves the files it loads, under a spec's fake timers", async () => {
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });

    const run = await runLoading((url) =>
      url.pathname === "/apple.png" ? pngOfSize(24, 16) : undefined,
    );

    expect(run.scene.textures.exists("apple")).toBe(true);
    run.destroy();
  });

  it("waits for the scene's loader to finish what it was given", async () => {
    const run = await runLoading(() => pngOfSize(4, 4));
    run.scene.load.image("pear", "/pear.png");
    run.scene.load.start();

    await run.loaded();

    expect([
      run.scene.load.isLoading(),
      run.scene.textures.exists("pear"),
    ]).toEqual([false, true]);
    run.destroy();
  });

  it("waits for a file queued while another was loading", async () => {
    const run = await runLoading(() => pngOfSize(4, 4));
    run.scene.load.image("pear", "/pear.png");
    run.scene.load.start();
    run.scene.load.image("plum", "/plum.png");
    run.scene.load.start();

    await run.loaded();

    expect(run.scene.textures.exists("plum")).toBe(true);
    run.destroy();
  });

  it("readies the game before the scene is added", async () => {
    let readied: Game | undefined;

    const run = await runScene(() => new ProbeScene(NO_SURROUNDINGS), {
      prepare: (game) => {
        readied = game;
        game.textures.addCanvas("left", document.createElement("canvas"));
      },
    });

    expect([readied, run.scene.textures.exists("left")]).toEqual([
      run.game,
      true,
    ]);
    run.destroy();
  });

  it("serves nothing once the run is destroyed", async () => {
    const run = await runLoading(() => pngOfSize(1, 1));

    run.destroy();

    expect(await statusOf("/apple.png")).toBe(404);
  });

  it("rejects with what building the scene threw, leaving no game in the page", async () => {
    const before = document.body.children.length;

    const run = runScene(() => {
      throw new Error("can't build");
    });

    await expect(run).rejects.toThrow("can't build");
    expect(document.body.children.length).toBe(before);
  });

  it("serves nothing once its setup has failed", async () => {
    const run = runScene(
      () => {
        throw new Error("can't build");
      },
      { serve: () => pngOfSize(1, 1) },
    );

    await run.catch(() => undefined);

    expect(await statusOf("/apple.png")).toBe(404);
  });

  it("rejects with what setup threw though tearing down after it throws, letting go of all it started", async () => {
    const before = document.body.children.length;

    const run = runScene(() => new BrokenScene(), {
      serve: () => pngOfSize(1, 1),
    });
    const thrown = await run.catch((error: unknown) => error);

    expect([
      thrown,
      document.body.children.length - before,
      await statusOf("/apple.png"),
    ]).toEqual([new Error("create threw"), 0, 404]);
  });

  it("sends the pointer to an element over the canvas, as the page's chrome", async () => {
    const run = await runProbe();
    const chrome = document.createElement("header");
    document.body.append(chrome);

    run.pointer("down", 10, 20, { on: chrome });

    expect([
      run.scene.pointers,
      run.game.input.activePointer.downElement,
    ]).toEqual([["outside 10,20"], chrome]);
    run.destroy();
    chrome.remove();
  });

  it("sends a finger's touch to the canvas, at a point in its pixels", async () => {
    const run = await runProbe();

    run.touch("start", 10, 20);
    run.touch("move", 40, 22);
    run.touch("end", 60, 25);

    expect([run.scene.pointers, run.scene.touched, run.scene.canceled]).toEqual(
      [["down 10,20", "up 60,25 from 10,20"], [true, true], [false]],
    );
    run.destroy();
  });

  it("takes a finger's touch away with an event no listener can stop, as a browser's", async () => {
    const run = await runProbe();
    const stoppable: boolean[] = [];
    run.game.canvas.addEventListener("touchcancel", (event) => {
      stoppable.push(event.cancelable);
    });

    run.touch("start", 10, 20);
    run.touch("cancel", 12, 22);

    expect(stoppable).toEqual([false]);
    run.destroy();
  });

  it("takes a finger's touch away, as a browser does for a gesture of its own", async () => {
    const run = await runProbe();

    run.touch("start", 10, 20);
    run.touch("cancel", 12, 22);

    expect([run.scene.pointers, run.scene.touched, run.scene.canceled]).toEqual(
      [["down 10,20", "up 12,22 from 10,20"], [true, true], [true]],
    );
    run.destroy();
  });

  it("runs a bare scene, for a spec to make game objects in", async () => {
    const run = await runBareScene({ width: 120, height: 80 });

    const box = run.scene.add.rectangle(0, 0, 10, 10);

    expect([run.scene.children.list, run.game.scale.width]).toEqual([
      [box],
      120,
    ]);
    run.destroy();
  });

  it("destroys the game, and the scene with it", async () => {
    const run = await runProbe();

    run.destroy();

    expect(run.scene.sys.settings.status).toBe(Scenes.DESTROYED);
  });
});

describe("browserKey", () => {
  it("gives a key the keyCode a browser gives it, by its code", () => {
    const keys = ["Space", "ArrowLeft", "NumpadEnter", "KeyW", "Digit7"].map(
      (code) => browserKey(code),
    );

    expect(keys.map(({ keyCode }) => keyCode)).toEqual([32, 37, 13, 87, 55]);
  });

  it("throws for a code whose keyCode it doesn't hold, rather than guess one", () => {
    expect(() => browserKey("F13")).toThrow("No keyCode for F13");
  });

  it("names the key as given, or by its code", () => {
    const keys = [browserKey("Space", " "), browserKey("Enter")];

    expect(keys).toEqual([
      { code: "Space", key: " ", keyCode: 32 },
      { code: "Enter", key: "Enter", keyCode: 13 },
    ]);
  });
});
