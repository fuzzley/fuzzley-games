import { NO_INSETS } from "@fz/phaser/insets";
import { Core } from "phaser";
import type { Steer } from "../rules/you/steer";
import { type Sky, startSky } from "../testing/fake_shell";
import { acrossOf, layoutOf } from "../view/board/layout";
import { PINNED_FEEL } from "../view/feel";
import { MOST_FINGERS } from "../view/input/fingers";
import { makeFuzzSnoozeScene } from "./fuzz_snooze_scene";

/** Draws a frame and returns the steering it moved the game on by, or undefined for one that didn't. */
function steerNext({ shell, run }: Sky): Steer | undefined {
  shell.steers.length = 0;
  run.advance(16);
  return shell.steers.at(-1);
}

/** Returns whether the browser was kept from each key pressed from now on, in order. */
function watchKeptKeys({ run }: Sky): readonly boolean[] {
  const kept: boolean[] = [];
  const target = run.game.input.keyboard?.target as EventTarget;
  const watch = (event: Event): void => {
    kept.push(event.defaultPrevented);
  };
  target.addEventListener("keydown", watch);
  onTestFinished(() => {
    target.removeEventListener("keydown", watch);
  });
  return kept;
}

/** Returns where across a canvas a place on the sky lies, on one so wide and 400 pixels tall with no chrome. */
function acrossCanvas(width: number, x: number): number {
  const canvas = { width, height: 400, pixelRatio: 1, insets: NO_INSETS };
  return acrossOf(layoutOf(canvas), x);
}

describe("the keys", () => {
  it("slide you while one is held, until it is let go", async () => {
    const sky = await startSky();

    sky.run.key("keydown", "ArrowLeft");
    const held = steerNext(sky)?.way;
    sky.run.key("keyup", "ArrowLeft");

    expect([held, steerNext(sky)?.way]).toEqual([-1, 0]);
  });

  it("send a jolt once for each press", async () => {
    const sky = await startSky();

    sky.run.key("keydown", "KeyX", "x");
    const pressed = steerNext(sky)?.jolt;

    expect([pressed, steerNext(sky)?.jolt]).toEqual([true, false]);
  });

  it("tell the shell what one asks of the run, once a press", async () => {
    const { shell, run } = await startSky();

    run.key("keydown", "KeyP", "p");
    run.key("keydown", "KeyP", "p", { repeat: true });

    expect(shell.commands).toEqual(["toggle"]);
  });

  it.each([
    ["take one that steers you from the browser", "Space", " ", true],
    ["take one that asks something of the run from it", "KeyP", "p", true],
    ["leave it one the game doesn't use", "KeyQ", "q", false],
  ])("%s", async (_, code, key, kept) => {
    const sky = await startSky();
    const keptKeys = watchKeptKeys(sky);

    sky.run.key("keydown", code, key);

    expect(keptKeys).toEqual([kept]);
  });

  it("leave the browser its own shortcuts", async () => {
    const sky = await startSky();
    const keptKeys = watchKeptKeys(sky);

    sky.run.key("keydown", "KeyP", "p", { ctrlKey: true });

    expect({ kept: keptKeys, commands: sky.shell.commands }).toEqual({
      kept: [false],
      commands: [],
    });
  });
});

describe("the fingers", () => {
  it("send up sparks while one is held on the canvas", async () => {
    const sky = await startSky();

    sky.run.touch("start", 200, 200);
    const held = steerNext(sky)?.sparks;
    sky.run.touch("end", 200, 200);

    expect([held, steerNext(sky)?.sparks]).toEqual([true, false]);
  });

  it("slide you as far as one drags", async () => {
    const sky = await startSky();
    const from = sky.shell.field.you.x;
    const travel = acrossCanvas(400, 1.5) - acrossCanvas(400, 0);

    sky.run.touch("start", 200, 200);
    sky.run.touch("move", 200 + travel, 200);

    expect(steerNext(sky)?.to).toBeCloseTo(from + 1.5, 9);
  });

  it("slide you to where the mouse presses, where a tap says where to go", async () => {
    const sky = await startSky();
    sky.shell.touches = { ...sky.shell.touches, way: "tap" };

    sky.run.pointer("down", acrossCanvas(400, 3), 200);

    expect(steerNext(sky)?.to).toBeCloseTo(3, 9);
  });

  it("are read by where the sky lies now as one comes down, on a canvas changed since the last frame", async () => {
    const sky = await startSky();
    sky.shell.touches = { ...sky.shell.touches, way: "tap" };

    sky.run.game.scale.resize(1200, 400);
    sky.run.touch("start", acrossCanvas(1200, 3), 200);

    expect(steerNext(sky)?.to).toBeCloseTo(3, 9);
  });

  it("are read by where the sky lies now as one moves, on a canvas changed since the last frame", async () => {
    const sky = await startSky();
    sky.shell.touches = { ...sky.shell.touches, way: "tap" };
    sky.run.touch("start", acrossCanvas(400, 6), 200);

    sky.run.game.scale.resize(1200, 400);
    sky.run.touch("move", acrossCanvas(1200, 3), 200);

    expect(steerNext(sky)?.to).toBeCloseTo(3, 9);
  });

  it("are let go of off the canvas too, as the mouse is", async () => {
    const sky = await startSky();
    sky.run.pointer("down", 200, 200);
    const held = steerNext(sky)?.sparks;

    sky.run.pointer("up", 200, 200, { on: document.body });

    expect([held, steerNext(sky)?.sparks]).toEqual([true, false]);
  });

  it("are followed as many at once as are read, in a scene shown after another too", async () => {
    const { shell, run } = await startSky();
    const first = run.game.input.pointersTotal;
    const next = makeFuzzSnoozeScene(shell)({
      insets: () => NO_INSETS,
      ready: () => undefined,
    });

    run.game.scene.add(next.key, next, true);
    run.advance(16);

    expect([first, run.game.input.pointersTotal]).toEqual([
      MOST_FINGERS,
      MOST_FINGERS,
    ]);
  });
});

describe("the shell's part in the steering", () => {
  it("has sparks fly by themselves where the settings do", async () => {
    const sky = await startSky();

    sky.shell.touches = { ...sky.shell.touches, alwaysSpark: true };

    expect(steerNext(sky)?.alwaysSpark).toBe(true);
  });

  it("slides you as far as the shell's feel has it at a click of a slide button", async () => {
    const sky = await startSky();
    const from = sky.shell.field.you.x;
    sky.shell.tunedFeel = { ...PINNED_FEEL, nudge: 2 };

    sky.shell.held.tap(["right"]);

    expect(steerNext(sky)?.to).toBeCloseTo(from + 2, 9);
  });
});

describe("what is held", () => {
  it.each([
    ["the player looks away", Core.Events.BLUR],
    ["the page hides", Core.Events.HIDDEN],
  ])("is let go of as %s", async (_, away) => {
    const sky = await startSky();
    sky.run.key("keydown", "ArrowLeft");
    sky.run.touch("start", 200, 200);

    sky.run.game.events.emit(away);

    expect(steerNext(sky)).toMatchObject({ way: 0, sparks: false });
  });

  it("is let go of as the scene ends, since the shell's buttons outlive it", async () => {
    const { shell, run, scene } = await startSky();
    run.key("keydown", "ArrowLeft");

    run.game.scene.stop(scene.key);

    expect(shell.held.side).toBe(0);
  });
});
