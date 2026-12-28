import { type DrawCommand, type Point, shifted } from "@fz/phaser/shapes";
import { frameNamed } from "@fz/phaser/testing/pure";
import { SLEEPER_KINDS } from "../../rules/flocks/kinds";
import { bodyDrawing } from "./bodies";
import { eyesDrawing } from "./eyes";
import { type Eyes, FACES } from "./frame_names";
import type { Fuzzball } from "./fuzzballs";
import { PICTURE_FRAMES, pictureFrames } from "./pictures";
import {
  FRAMES,
  SPEC_PALETTE,
  SPEC_SCALE,
  reachOf,
} from "./testing/art_frames";

/** The pictures as the specs draw them. */
const PICTURES = pictureFrames(SPEC_PALETTE, SPEC_SCALE);

/** Each picture's frame, whom it shows, and the eyes they wear. */
const SHOWN: readonly (readonly [
  frame: string,
  fuzzball: Fuzzball,
  eyes: Eyes,
])[] = [
  ...SLEEPER_KINDS.map(
    (kind) => [PICTURE_FRAMES.sleepers[kind], kind, "blink"] as const,
  ),
  [PICTURE_FRAMES.you, "you", "rest"],
];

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
  it("names a frame of its own for each kind of sleeper and for you, none of them the scene's", () => {
    const pictures = [
      ...Object.values(PICTURE_FRAMES.sleepers),
      PICTURE_FRAMES.you,
    ];

    expect(new Set([...FRAMES, ...pictures]).size).toBe(FRAMES.length + 6);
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
    "draws %s whole: %s at rest, wearing the %s eyes on its body",
    (frame, fuzzball, eyes) => {
      const { commands } = frameNamed(PICTURES, frame);
      const body = bodyDrawing(fuzzball, 0, SPEC_PALETTE, SPEC_SCALE);
      const middle = bodyMiddle(commands, body.length);

      expect(commands).toEqual(
        [...body, ...eyesDrawing(eyes, SPEC_SCALE)].map((command) =>
          shifted(command, middle),
        ),
      );
    },
  );

  it("shows each sleeper in the eyes the scene gives one asleep, and you in those it gives you awake", () => {
    expect(SHOWN.map(([, , eyes]) => `eyes-${eyes}`)).toEqual([
      ...SLEEPER_KINDS.map(() => FACES.asleep),
      FACES.open,
    ]);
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
