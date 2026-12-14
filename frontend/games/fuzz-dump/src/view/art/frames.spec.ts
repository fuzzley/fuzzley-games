import {
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  atlasSize,
  extentOf,
} from "@fz/phaser/shapes";
import { viewport } from "@fz/phaser/testing/pure";
import { layoutOf } from "../board/layout";
import { FRAME_NAMES } from "./frame_names";
import { artFrames } from "./frames";
import { SMALLEST_SCALE, SPEC_PALETTE, SPEC_SCALE } from "./testing/art_frames";

/** The widest or tallest the atlas may be, in device pixels. */
const MOST_ATLAS_SIDE = 2048;

/**
 * The windows the layout check lays the board out in, in CSS pixels, at
 * the pixel ratio it lays them out at: `@fz/dev/layout`'s `SHAPES` and
 * `SMALLEST` at 2, copied until this game's specs' types rewrite the full
 * file names that entry imports its modules by, as Rickashay's do, when
 * `shapesAt(2, [...SHAPES, SMALLEST])` takes their place.
 */
const CHECKED_WINDOWS: readonly (readonly [number, number])[] = [
  [1280, 800],
  [390, 844],
  [844, 390],
  [375, 553],
  [568, 320],
  [320, 480],
];

/**
 * The largest scale a layout asks the atlas for: the largest square the
 * board is laid out at in the layout check's windows, with no chrome over
 * it, and their pixel ratio.
 */
const LARGEST_SCALE: ArtScale = {
  unit: Math.max(
    ...CHECKED_WINDOWS.map(
      ([width, height]) => layoutOf(viewport(width, height, 2)).square,
    ),
  ),
  pixelRatio: 2,
};

/** How far a drawing may stray past its frame and still pass, for a rounding. */
const SLACK = 1e-9;

/** Returns whether a shape lies within its frame, give or take a rounding. */
function drawsWithin(command: DrawCommand, frame: ArtFrame): boolean {
  const { x, y, width, height } = extentOf(command);
  return (
    x >= -SLACK &&
    y >= -SLACK &&
    x + width <= frame.width + SLACK &&
    y + height <= frame.height + SLACK
  );
}

/** Returns the names of the frames that break a rule. */
function breaking(
  frames: readonly ArtFrame[],
  keeps: (frame: ArtFrame) => boolean,
): readonly string[] {
  return frames.filter((frame) => !keeps(frame)).map(({ name }) => name);
}

describe("artFrames", () => {
  it("draws every frame FRAME_NAMES lists, each once, and no other", () => {
    const names = artFrames(SPEC_PALETTE, SPEC_SCALE).map(({ name }) => name);

    expect({
      once: new Set(names).size === names.length,
      names: new Set(names),
    }).toEqual({ once: true, names: new Set(FRAME_NAMES) });
  });

  it("draws something in every frame", () => {
    expect(
      breaking(
        artFrames(SPEC_PALETTE, SMALLEST_SCALE),
        ({ commands }) => commands.length > 0,
      ),
    ).toEqual([]);
  });

  it(`fits the atlas at the largest square a layout asks for in ${String(MOST_ATLAS_SIDE)} device pixels each way`, () => {
    const { width, height } = atlasSize(artFrames(SPEC_PALETTE, LARGEST_SCALE));

    expect(Math.max(width, height)).toBeLessThanOrEqual(MOST_ATLAS_SIDE);
  });

  // A frame drawn by centered() is whole and holds its drawing by its
  // making. These two hold the frames drawn any other way.
  it.each([SMALLEST_SCALE, SPEC_SCALE, LARGEST_SCALE])(
    "draws every frame a whole number of device pixels wide and high, at a square of $unit device pixels",
    (scale) => {
      expect(
        breaking(
          artFrames(SPEC_PALETTE, scale),
          ({ width, height }) =>
            Number.isInteger(width) && Number.isInteger(height),
        ),
      ).toEqual([]);
    },
  );

  it.each([SMALLEST_SCALE, SPEC_SCALE, LARGEST_SCALE])(
    "draws each frame within itself, at a square of $unit device pixels",
    (scale) => {
      expect(
        breaking(artFrames(SPEC_PALETTE, scale), (frame) =>
          frame.commands.every((command) => drawsWithin(command, frame)),
        ),
      ).toEqual([]);
    },
  );
});
