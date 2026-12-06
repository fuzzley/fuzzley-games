import { canvasTexture } from "@fz/phaser/testing";
import {
  type Stage,
  momentFrom,
  playTo,
  startStage,
} from "../testing/scene_shell";
import { eyes } from "../view/art/eyes";
import type { Moment } from "../view/moment/moment";
import { paintedArea } from "../view/painted_area";

/** The fuzzball hopping at a tap on it. */
const HOP = momentFrom({ kind: "hop" }, {}, {});

/** Returns a moment whose eyes make a face from its start. */
function facing(face: Moment["faces"][number]["face"]): Moment {
  return { ...HOP, faces: [{ atMs: 0, face }] };
}

/** The eyes at rest, looking 6 units right from the moment's start. */
const LOOKING: Moment = {
  ...HOP,
  faces: [],
  gaze: { x: [{ atMs: 0, ms: 0, to: 6, easing: "linear" }], y: [] },
};

/** Returns the canvas texture the eyes of a stage are painted into. */
function eyesCanvas(stage: Stage): ReturnType<typeof canvasTexture> {
  return canvasTexture(stage.run.scene, `${stage.scene.key}:eyes`);
}

/** Marks the eyes' canvas, so a spec sees whether they are painted again. */
function mark(stage: Stage): void {
  eyesCanvas(stage).getContext().fillStyle = "none";
}

/** Returns whether the eyes' canvas has been painted since it was marked. */
function paintedSinceMarked(stage: Stage): boolean {
  return eyesCanvas(stage).getContext().fillStyle !== "none";
}

describe("Eyes", () => {
  it("are shown where the design draws them about the fuzzball's middle, in the body, a texture's pixel to a device pixel at rest", async () => {
    const stage = await startStage(undefined, {
      width: 400,
      height: 400,
      pixelRatio: 2,
    });

    const { image } = stage.scene.eyes;
    const drawn = paintedArea(eyes("rest", stage.shell.colors));
    const middle = image.getCenter();
    expect([
      middle.x,
      middle.y,
      image.scaleX * stage.scene.layers.eyes.scaleX,
    ]).toEqual([
      expect.closeTo((drawn?.x ?? 0) + (drawn?.width ?? 0) / 2, 0),
      expect.closeTo((drawn?.y ?? 0) + (drawn?.height ?? 0) / 2, 0),
      expect.closeTo(1, 2),
    ]);
  });

  it("are held still while their face and their gaze stay", async () => {
    const stage = await startStage();
    mark(stage);

    stage.run.advance(48);

    expect(paintedSinceMarked(stage)).toBe(false);
  });

  it("make the face the frame gives them", async () => {
    const stage = await startStage();
    const open = eyesCanvas(stage).height;

    playTo(stage, facing("blink"), 16);

    expect(eyesCanvas(stage).height).toBeLessThan(open / 2);
  });

  it("look where the frame looks", async () => {
    const stage = await startStage();
    const ahead = stage.scene.eyes.image.getTopLeft().x;

    playTo(stage, LOOKING, 16);

    expect(stage.scene.eyes.image.getTopLeft().x - ahead).toBeCloseTo(6, 0);
  });

  it("are painted again in a new palette", async () => {
    const stage = await startStage();
    mark(stage);

    stage.shell.colors = { ...stage.shell.colors };
    stage.run.advance(16);

    expect(paintedSinceMarked(stage)).toBe(true);
  });

  it("are painted again at a new scale", async () => {
    const stage = await startStage();
    const small = eyesCanvas(stage).width;

    stage.shell.canvas = { width: 400, height: 400, pixelRatio: 2 };
    stage.run.advance(16);

    expect(eyesCanvas(stage).width).toBeGreaterThan(small * 1.8);
  });
});
