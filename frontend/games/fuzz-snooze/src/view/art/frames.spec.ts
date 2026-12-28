import {
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  atlasSize,
  extentOf,
} from "@fz/phaser/shapes";
import { atlasFrames, bakedScale } from "./frames";
import { PICTURE_FRAMES } from "./pictures";
import {
  FRAMES,
  SMALLEST_SCALE,
  SPEC_PALETTE,
  SPEC_SCALE,
} from "./testing/art_frames";

/** The widest and the tallest the atlas may be, in device pixels. */
const MOST_ATLAS_SIDE = 2048;

/** The largest scale the atlas is ever baked at. */
const LARGEST_SCALE = bakedScale({ unit: 10_000, pixelRatio: 3 });

/** A small scale at a pixel ratio that isn't whole, whose thinnest line is rounded up to 2 device pixels. */
const FRACTIONAL_SCALE: ArtScale = { unit: 22, pixelRatio: 1.25 };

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

/** Returns the names of the frames of the atlas at a scale that break a rule. */
function breaking(
  scale: ArtScale,
  keeps: (frame: ArtFrame) => boolean,
): readonly string[] {
  return atlasFrames(SPEC_PALETTE, scale)
    .filter((frame) => !keeps(frame))
    .map(({ name }) => name);
}

describe("atlasFrames", () => {
  it("draws every frame the scene and the shell name, each once, and no other", () => {
    const names = atlasFrames(SPEC_PALETTE, SPEC_SCALE).map(({ name }) => name);

    expect([...names].sort()).toEqual(
      [
        ...FRAMES,
        ...Object.values(PICTURE_FRAMES.sleepers),
        PICTURE_FRAMES.you,
      ].sort(),
    );
  });

  it("draws no two frames under one name", () => {
    const names = atlasFrames(SPEC_PALETTE, SPEC_SCALE).map(({ name }) => name);

    expect(new Set(names).size).toBe(names.length);
  });

  it("draws something in every frame", () => {
    expect(
      breaking(SMALLEST_SCALE, ({ commands }) => commands.length > 0),
    ).toEqual([]);
  });

  it.each([SMALLEST_SCALE, FRACTIONAL_SCALE, SPEC_SCALE, LARGEST_SCALE])(
    "draws each frame within itself, at a width of $unit device pixels",
    (scale) => {
      expect(
        breaking(scale, (frame) =>
          frame.commands.every((command) => drawsWithin(command, frame)),
        ),
      ).toEqual([]);
    },
  );

  it(`fits the atlas at its largest in ${String(MOST_ATLAS_SIDE)} device pixels each way`, () => {
    const { width, height } = atlasSize(
      atlasFrames(SPEC_PALETTE, LARGEST_SCALE),
    );

    expect(Math.max(width, height)).toBeLessThanOrEqual(MOST_ATLAS_SIDE);
  });
});

describe("bakedScale", () => {
  it.each([
    [
      { unit: 80, pixelRatio: 2 },
      { unit: 80, pixelRatio: 2 },
    ],
    [
      { unit: 224, pixelRatio: 3 },
      { unit: 224, pixelRatio: 3 },
    ],
    [
      { unit: 300, pixelRatio: 2 },
      { unit: 224, pixelRatio: 2 },
    ],
  ])(
    "bakes the atlas for a layout at %o at %o, 224 device pixels a width at the most",
    (scale, baked) => {
      expect(bakedScale(scale)).toEqual(baked);
    },
  );
});
