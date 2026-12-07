import type { Game, Types } from "phaser";
import type { HostedScene, SceneSurroundings } from "../../host";
import { type Insets, NO_INSETS } from "../../insets";
import { realClearTimeout, realSetTimeout } from "../headless/real_timers";
import { type FileServer, serveFrom } from "../headless/served_files";
import { startGame, stopGame } from "./start_game";

/** Says how {@link runScene} sets up the game a scene runs in. */
export interface SceneRunOptions {
  /** The canvas's width, in pixels; 400 when not given. */
  readonly width?: number;
  /** The canvas's height, in pixels; 400 when not given. */
  readonly height?: number;
  /** What the scene is told the app's chrome covers; nothing when not given. */
  readonly insets?: Insets;
  /**
   * Answers the files the game asks for, until the run is destroyed or its
   * setup fails; every request is a 404 when not given. One run serves at a
   * time.
   */
  readonly serve?: FileServer;
  /**
   * Readies the game before the scene is added, as an earlier scene may have
   * left it, such as with textures loaded.
   */
  readonly prepare?: (game: Game) => void | Promise<void>;
  /**
   * Phaser's config, beyond what the harness sets, such as `input`, or
   * `type: CANVAS` for Phaser's Canvas renderer, which a browser without
   * WebGL draws with.
   */
  readonly config?: Omit<
    Types.Core.GameConfig,
    "parent" | "width" | "height" | "scene"
  >;
}

/**
 * Names a mouse button as `MouseEvent.button` numbers it: 0 is the main
 * one, 1 the middle, 2 the right, and 3 and 4 back and forward.
 */
export type MouseButton = 0 | 1 | 2 | 3 | 4;

/** Says how {@link SceneRun.pointer} sends the mouse. */
export interface PointerOptions {
  /**
   * The element the event is sent to, such as the page's chrome over the
   * canvas, which Phaser hears through the window; the canvas when not given.
   */
  readonly on?: Element;
  /** The button pressed or let go, the main one when not given; a move sends none. */
  readonly button?: MouseButton;
}

/** Says which modifier keys are held as a key is sent, and whether it is a held key's repeat. */
export type KeyModifiers = Pick<
  KeyboardEventInit,
  "ctrlKey" | "altKey" | "metaKey" | "shiftKey" | "repeat"
>;

/**
 * A scene running in a game that draws nothing, whose frames a spec steps by
 * hand.
 */
export interface SceneRun<S extends HostedScene> {
  /** The game the scene runs in. */
  readonly game: Game;
  /** The scene, created and running. */
  readonly scene: S;
  /** Whether the scene has said it drew its first frame. */
  readonly ready: boolean;
  /**
   * Steps the game `ms` forward, a frame of `frameMs` at a time, moving
   * Phaser's loop, and the clock its tweens read, with it. The game's time
   * starts at 1,000 ms whatever the real time, so a run is the same each
   * time, and frames of whole milliseconds sum exactly.
   */
  advance(ms: number, frameMs?: number): void;
  /**
   * Sends a key event to the element Phaser's keyboard listens on, as a
   * browser sends it, with the key's `keyCode` ({@link browserKey}), and the
   * modifiers and `repeat` given.
   *
   * Phaser hands it to the scene at once, and keeps it with the frame's
   * other keys until the next frame ends.
   */
  key(
    type: "keydown" | "keyup",
    code: string,
    key?: string,
    modifiers?: KeyModifiers,
  ): void;
  /**
   * Sends a mouse event to the canvas, at a point in its pixels, or to an
   * element in the page over it, as a press on the page's own chrome reaches
   * Phaser through the window. Phaser hears it at once.
   *
   * A press or a release is of the main button unless told another, and
   * every event carries the buttons still held (`buttons`), as a browser
   * sends them, so a move with none pressed is a hover.
   */
  pointer(
    type: "down" | "move" | "up",
    x: number,
    y: number,
    options?: PointerOptions,
  ): void;
  /**
   * Turns the mouse's wheel over the canvas, at a point in its pixels, by
   * `deltaY` pixels, down the page where it is positive, with the buttons
   * held. Phaser hears it at once.
   */
  wheel(deltaY: number, x: number, y: number): void;
  /**
   * Sends a touch of one finger to the canvas, at a point in its pixels, or
   * takes it away (`"cancel"`), as a browser does with one it keeps for a
   * gesture of its own. Phaser hears it at once.
   */
  touch(type: "start" | "move" | "end" | "cancel", x: number, y: number): void;
  /**
   * Resolves once the scene's loader has finished everything it was given,
   * each file loaded or failed, stepping a frame on each wait, as a browser's
   * frames go on while files load.
   */
  loaded(): Promise<void>;
  /**
   * Loses the game's WebGL context, as a browser may, through the context's
   * own `WEBGL_lose_context`, and resolves once Phaser has heard. It rejects
   * in a game on the Canvas renderer, which has no such context.
   */
  loseContext(): Promise<void>;
  /**
   * Restores the context {@link loseContext} lost, and resolves once Phaser
   * has heard.
   */
  restoreContext(): Promise<void>;
  /** Destroys the game, and with it the scene. */
  destroy(): void;
}

/** The bit of `MouseEvent.buttons` each button sets while it is held. */
const BUTTON_BITS: Readonly<Record<MouseButton, number>> = {
  0: 1,
  1: 4,
  2: 2,
  3: 8,
  4: 16,
};

/**
 * How long a scene may take to start before {@link runScene} gives up:
 * longer than a test's 5 s, so a slow start in a test runs to the test's own
 * timeout, and short enough of a hook's 10 s that one in a hook fails here,
 * naming the scene.
 */
const START_TIMEOUT_MS = 8_000;

/**
 * Runs a scene in a game, for a spec to step frame by frame: real Phaser, its
 * renderer included, drawing with WebGL unless the config says otherwise, on
 * a context that draws nothing.
 *
 * Call {@link installHeadlessPhaser} first, from the test setup. A spec
 * asserts on the scene's game objects, never on pixels, and needs to fake
 * no `Date`: the harness moves the clock Phaser's tweens read itself, and
 * stamps every event it sends from the game's time.
 */
export async function runScene<S extends HostedScene>(
  make: (surroundings: SceneSurroundings) => S,
  options: SceneRunOptions = {},
): Promise<SceneRun<S>> {
  const { insets = NO_INSETS } = options;
  let ready = false;
  const { game, scene, stopServing } = await setUp(
    make,
    {
      insets: () => insets,
      ready: () => {
        ready = true;
      },
    },
    options,
  );

  let time = game.loop.time;
  let wall = Date.now();
  /** The key event sent last, by what Phaser compares the next one with. */
  let lastKey:
    | {
        readonly keyCode: number;
        readonly type: string;
        readonly stamp: number;
      }
    | undefined;
  let held = 0;

  const advance = (ms: number, frameMs = 16): void => {
    // Read at each step, as a spec may have faked the clock since the last.
    const now = Object.getOwnPropertyDescriptor(Date, "now");
    Object.defineProperty(Date, "now", {
      configurable: true,
      writable: true,
      value: () => wall,
    });
    try {
      for (let passed = 0; passed < ms; passed += frameMs) {
        const delta = Math.min(frameMs, ms - passed);
        time += delta;
        wall += delta;
        // Phaser's loop sleeps, so only the harness moves the time its keys
        // and pointers count how long a press was held by.
        game.loop.time = time;
        game.loop.now = time;
        game.loop.delta = delta;
        game.step(time, delta);
      }
    } finally {
      if (now) Object.defineProperty(Date, "now", now);
    }
  };

  /**
   * Stamps an event from the game's time, as a browser stamps each from the
   * clock its frames read. jsdom stamps one from the real clock, by which
   * Phaser would count how long a press was held.
   */
  const stamped = <E extends Event>(event: E, stamp = time): E => {
    Object.defineProperty(event, "timeStamp", { value: stamp });
    return event;
  };

  return {
    game,
    scene,
    get ready() {
      return ready;
    },
    advance,
    key(type, code, key = code, modifiers = {}) {
      const target = (game.input.keyboard?.target ?? window) as EventTarget;
      const pressed = browserKey(code, key);
      // Phaser drops a key event of the keyCode, type and stamp of the one
      // before it, as a system's double of it; a browser stamps two such
      // events a fraction of a millisecond apart.
      const stamp =
        lastKey?.keyCode === pressed.keyCode &&
        lastKey.type === type &&
        lastKey.stamp >= time
          ? lastKey.stamp + 0.001
          : time;
      lastKey = { keyCode: pressed.keyCode, type, stamp };
      const event = new KeyboardEvent(type, {
        ...modifiers,
        ...pressed,
        bubbles: true,
        cancelable: true,
      });
      target.dispatchEvent(stamped(event, stamp));
    },
    pointer(type, x, y, { on = game.canvas, button = 0 } = {}) {
      if (type === "down") held |= BUTTON_BITS[button];
      if (type === "up") held &= ~BUTTON_BITS[button];
      on.dispatchEvent(
        stamped(
          new MouseEvent(`mouse${type}`, {
            clientX: x,
            clientY: y,
            button: type === "move" ? 0 : button,
            buttons: held,
            bubbles: true,
            cancelable: true,
          }),
        ),
      );
    },
    wheel(deltaY, x, y) {
      game.canvas.dispatchEvent(
        stamped(
          new WheelEvent("wheel", {
            deltaY,
            clientX: x,
            clientY: y,
            buttons: held,
            bubbles: true,
            cancelable: true,
          }),
        ),
      );
    },
    touch(type, x, y) {
      const canvas = game.canvas;
      const finger = {
        identifier: 0,
        target: canvas,
        clientX: x,
        clientY: y,
        pageX: x,
        pageY: y,
        screenX: x,
        screenY: y,
      };
      // jsdom has no Touch to build a TouchEvent from, and Phaser reads only
      // the lists of touches.
      // A browser can't be stopped from taking a touch away.
      const event = new Event(`touch${type}`, {
        bubbles: true,
        cancelable: type !== "cancel",
      });
      const down = type === "end" || type === "cancel" ? [] : [finger];
      Object.defineProperties(event, {
        changedTouches: { value: [finger] },
        touches: { value: down },
        targetTouches: { value: down },
      });
      canvas.dispatchEvent(stamped(event));
    },
    async loaded() {
      while (scene.load.isLoading()) {
        await nextTask();
        // Phaser takes in a file queued during a load only on a frame.
        advance(16);
      }
    },
    async loseContext() {
      const heard = canvasEvent(game, "webglcontextlost");
      loseContextOf(game).loseContext();
      await heard;
    },
    async restoreContext() {
      const heard = canvasEvent(game, "webglcontextrestored");
      loseContextOf(game).restoreContext();
      await heard;
    },
    destroy() {
      stopGame(game);
      stopServing();
    },
  };
}

/**
 * Runs a scene that does nothing of its own, for a spec to make game objects
 * in, as {@link runScene} runs any other.
 */
export async function runBareScene(
  options: SceneRunOptions = {},
): Promise<SceneRun<HostedScene>> {
  const { Scene } = await import("phaser");
  /** A scene with a key of its own, and nothing else. */
  class BareScene extends Scene implements HostedScene {
    readonly key = "bare";

    constructor() {
      super("bare");
    }
  }
  return runScene(() => new BareScene(), options);
}

/**
 * Starts a game serving the files the options give, and the scene `make`
 * builds in it, running, with what stops serving them; or, if any of it
 * throws, lets go of the game and the files, so a spec that fails here
 * leaves nothing to the next.
 */
async function setUp<S extends HostedScene>(
  make: (surroundings: SceneSurroundings) => S,
  surroundings: SceneSurroundings,
  options: SceneRunOptions,
): Promise<{
  readonly game: Game;
  readonly scene: S;
  readonly stopServing: () => void;
}> {
  const { Scenes } = await import("phaser");
  const { width = 400, height = 400 } = options;
  const stopServing = serveFrom(options.serve);
  let game: Game | undefined;
  try {
    game = await startGame({ ...options.config, width, height });
    await options.prepare?.(game);
    const scene = make(surroundings);
    game.scene.add(scene.key, scene, true);
    await started(scene, Scenes.RUNNING);
    return { game, scene, stopServing };
  } catch (error) {
    // A setup that fails after its test has timed out stops only its own
    // serving, not that of the run a later test has started.
    stopServing();
    try {
      if (game) stopGame(game);
    } catch {
      // What the setup threw says more than what tearing down after it did.
    }
    throw error;
  }
}

/** The `keyCode` a browser gives each key the specs send, but a letter or a digit. */
const KEY_CODES: Readonly<Record<string, number>> = {
  Backspace: 8,
  Tab: 9,
  Enter: 13,
  NumpadEnter: 13,
  ShiftLeft: 16,
  ShiftRight: 16,
  ControlLeft: 17,
  ControlRight: 17,
  AltLeft: 18,
  AltRight: 18,
  Escape: 27,
  Space: 32,
  PageUp: 33,
  PageDown: 34,
  End: 35,
  Home: 36,
  ArrowLeft: 37,
  ArrowUp: 38,
  ArrowRight: 39,
  ArrowDown: 40,
  Delete: 46,
};

/**
 * Returns a key as a browser sends it, by its `code`, with the `keyCode` a
 * browser gives it, which Phaser's keyboard and its captures read.
 *
 * Its `key` is the code unless given, so Space, for a spec to hand Testing
 * Library's `fireEvent`, is `browserKey("Space", " ")`. A letter's or a
 * digit's `keyCode` (`KeyA` to `KeyZ`, `Digit0` to `Digit9`) comes from its
 * code, and any other's from its table. It throws for any other code its
 * table lacks, rather than guess one; a key a spec needs that isn't a letter
 * or a digit is added to its table.
 */
export function browserKey(
  code: string,
  key = code,
): { readonly code: string; readonly key: string; readonly keyCode: number } {
  return { code, key, keyCode: keyCodeOf(code) };
}

/** Returns the `keyCode` a browser gives a key, by its `code`, throwing for a code that is neither a letter's, a digit's nor in its table. */
function keyCodeOf(code: string): number {
  if (/^(Key[A-Z]|Digit\d)$/.test(code))
    return code.charCodeAt(code.length - 1);
  const keyCode = KEY_CODES[code];
  if (keyCode === undefined) throw new Error(`No keyCode for ${code}`);
  return keyCode;
}

/** Returns the WebGL context's own means of losing and restoring itself. */
function loseContextOf(game: Game): WEBGL_lose_context {
  const context = game.canvas.getContext("webgl");
  const extension = context?.getExtension("WEBGL_lose_context");
  if (!extension) throw new Error("The game's canvas has no WebGL context");
  return extension;
}

/** Resolves on a later task, once the tasks queued before it have run. */
async function nextTask(): Promise<void> {
  await new Promise((resolve) => realSetTimeout(resolve));
}

/** Resolves once the game's canvas has raised an event. */
async function canvasEvent(game: Game, type: string): Promise<void> {
  await new Promise<void>((resolve) => {
    game.canvas.addEventListener(
      type,
      () => {
        resolve();
      },
      { once: true },
    );
  });
}

/** Waits for a scene to start running, which a scene that loads files takes a while to. */
async function started(scene: HostedScene, running: number): Promise<void> {
  let late = false;
  const deadline = realSetTimeout(() => {
    late = true;
  }, START_TIMEOUT_MS);
  try {
    while (scene.sys.settings.status < running) {
      if (late) throw new Error(`Scene "${scene.key}" didn't start`);
      await nextTask();
    }
  } finally {
    realClearTimeout(deadline);
  }
}
