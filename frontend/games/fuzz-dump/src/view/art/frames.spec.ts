import { SHAPES, SMALLEST } from "@fz/dev/layout";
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

/** The device pixels to a CSS pixel the layout check opens its windows at. */
const CHECKED_RATIO = 2;

/**
 * The largest scale a layout asks the atlas for: the largest square the
 * board is laid out at in the windows the layout check opens, at the pixel
 * ratio it opens them at, with no chrome over it, and that ratio.
 */
const LARGEST_SCALE: ArtScale = {
  unit: Math.max(
    ...[...SHAPES, SMALLEST].map(
      ({ viewport: { width, height } }) =>
        layoutOf(viewport(width, height, CHECKED_RATIO)).square,
    ),
  ),
  pixelRatio: CHECKED_RATIO,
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
