import { type DrawCommand, type Point, shifted } from "@fz/phaser/shapes";
import { frameNamed } from "@fz/phaser/testing/pure";
import { SLEEPER_KINDS, type SleeperKind } from "../../rules/flocks/kinds";
import { bodyDrawing } from "./bodies";
import { eyesDrawing } from "./eyes";
import { type Eyes, FACES } from "./frame_names";
import { PICTURE_FRAMES, pictureFrames } from "./pictures";
import {
  FRAMES,
  SPEC_PALETTE,
  SPEC_SCALE,
  reachOf,
} from "./testing/art_frames";

/** The pictures as the specs draw them. */
const PICTURES = pictureFrames(SPEC_PALETTE, SPEC_SCALE);

/** Each picture's frame, and the kind of sleeper it shows. */
const SHOWN: readonly (readonly [frame: string, kind: SleeperKind])[] =
  SLEEPER_KINDS.map((kind) => [PICTURE_FRAMES[kind], kind]);

/** The eyes each of them wears. */
const SHUT: Eyes = "blink";

/** Returns where a body's middle is in a drawing that starts with its shapes: its disc's, the last of them. */
function bodyMiddle(
  commands: readonly DrawCommand[],
  bodyShapes: number,
): Point {
  const disc = commands[bodyShapes - 1];
  if (disc?.kind !== "circle") throw new Error("The body ends in no disc");
  return { x: disc.x, y: disc.y };
}

describe("PICTURE_FRAMES", () => {
  it("names a frame of its own for each kind of sleeper, none of them the scene's", () => {
    const pictures = Object.values(PICTURE_FRAMES);

    expect(new Set([...FRAMES, ...pictures]).size).toBe(FRAMES.length + 5);
  });
});

describe("pictureFrames", () => {
  it("draws each picture once, all of one size", () => {
    expect({
      names: PICTURES.map(({ name }) => name),
      sizes: new Set(
        PICTURES.map(({ width, height }) => `${width} by ${height}`),
      ),
    }).toEqual({
      names: SHOWN.map(([frame]) => frame),
      sizes: new Set(["104 by 104"]),
    });
  });

  it.each(SHOWN)(
    "draws %s whole: the %s at rest, its eyes shut on its body",
    (frame, kind) => {
      const { commands } = frameNamed(PICTURES, frame);
      const body = bodyDrawing(kind, 0, SPEC_PALETTE, SPEC_SCALE);
      const middle = bodyMiddle(commands, body.length);

      expect(commands).toEqual(
        [...body, ...eyesDrawing(SHUT, SPEC_SCALE)].map((command) =>
          shifted(command, middle),
        ),
      );
    },
  );

  it("shows each in the eyes the scene gives a sleeper asleep", () => {
    expect(`eyes-${SHUT}`).toBe(FACES.asleep);
  });

  it.each(SHOWN)("centers %s in its picture, to 3% of it", (frame) => {
    const { width, height, commands } = frameNamed(PICTURES, frame);
    const { left, right, up, down } = reachOf(commands);

    expect(
      Math.max(
        Math.abs((right - left) / 2 - width / 2),
        Math.abs((down - up) / 2 - height / 2),
      ),
    ).toBeLessThanOrEqual(0.03 * width);
  });
});
