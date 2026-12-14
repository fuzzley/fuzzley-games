import { type ArtFrame, type DrawCommand, extentOf } from "@fz/phaser/shapes";
import { FRAME_NAMES } from "./frame_names";
import { artFrames } from "./frames";
import { SMALLEST_SCALE, SPEC_PALETTE, SPEC_SCALE } from "./testing/art_frames";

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

  // A frame drawn by centered() is whole and holds its drawing by its
  // making. These two hold the frames drawn any other way.
  it.each([SMALLEST_SCALE, SPEC_SCALE])(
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

  it.each([SMALLEST_SCALE, SPEC_SCALE])(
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
