import { type Area, circle, polygon, rect } from "@fz/phaser/shapes";
import {
  brickPictureFrames,
  cellArea,
  cellFrame,
  detailed,
  dotFrame,
  fieldDotFrames,
  shardFrame,
} from "./art";

describe("cellArea", () => {
  it.each([
    [62, 62],
    [62.4, 62],
    [45.5, 46],
  ])(
    "makes a cell a unit square at %f device pixels a unit, in whole pixels: %i",
    (unit, side) => {
      expect(cellArea({ unit, pixelRatio: 2 })).toEqual({
        x: 0,
        y: 0,
        width: side,
        height: side,
      });
    },
  );

  it("keeps a cell a pixel square at a scale under a pixel a unit", () => {
    expect(cellArea({ unit: 0.3, pixelRatio: 1 })).toEqual({
      x: 0,
      y: 0,
      width: 1,
      height: 1,
    });
  });
});

describe("cellFrame", () => {
  it("names a frame the size of a cell, drawn in that cell", () => {
    const fill = (cell: Area) => [rect(cell, { color: 0x123456 })];

    expect(cellFrame("slab", { unit: 31.6, pixelRatio: 1 }, fill)).toEqual({
      name: "slab",
      width: 32,
      height: 32,
      commands: [
        rect({ x: 0, y: 0, width: 32, height: 32 }, { color: 0x123456 }),
      ],
    });
  });
});

describe("detailed", () => {
  it.each([
    [60, 2, true],
    [58, 2, false],
    [30, 1, true],
    [29, 1, false],
    [90, 3, true],
    [87, 3, false],
  ])(
    "draws the finest detail at %i device pixels a unit, %i to a CSS pixel, from 30 CSS pixels a unit: %s",
    (unit, pixelRatio, shown) => {
      expect(detailed({ unit, pixelRatio })).toBe(shown);
    },
  );
});

describe("dotFrame", () => {
  it("names a frame as wide as its dot, which fills it", () => {
    expect(dotFrame("dot", 6, 0x123456)).toEqual({
      name: "dot",
      width: 6,
      height: 6,
      commands: [circle({ x: 3, y: 3 }, 3, { color: 0x123456 })],
    });
  });
});

describe("shardFrame", () => {
  it("names a frame a shard wide, a sliver of a triangle in white across it", () => {
    const scale = { unit: 40, pixelRatio: 2 };
    // SHARD, 0.3 of a unit 40 device pixels wide.
    const side = 12;

    expect(shardFrame("bit", scale)).toEqual({
      name: "bit",
      width: side,
      height: side,
      commands: [
        polygon(
          [
            { x: 0, y: side },
            { x: side, y: 0.6 * side },
            { x: 0.35 * side, y: 0 },
          ],
          { color: 0xffffff },
        ),
      ],
    });
  });
});

describe("fieldDotFrames", () => {
  it("draws the grid dot in line color and count dot in jumpLine color at scale", () => {
    const scale = { unit: 62, pixelRatio: 2 };
    const palette = { line: 0x112233, jumpLine: 0x445566 };

    // GRID_DOT (0.055 * 62 ≈ 3) and COUNT_DOT (0.14 * 62 ≈ 9).
    expect(
      fieldDotFrames(palette, scale, {
        gridDot: "grid-dot",
        countDot: "count-dot",
      }),
    ).toEqual([
      dotFrame("grid-dot", 3, palette.line),
      dotFrame("count-dot", 9, palette.jumpLine),
    ]);
  });

  it("keeps both dots at least one CSS pixel wide on small units", () => {
    // Both 0.055 * 10 = 0.55 and 0.14 * 10 = 1.4 fall below 1 CSS px (2 device px).
    const frames = fieldDotFrames(
      { line: 0x112233, jumpLine: 0x445566 },
      { unit: 10, pixelRatio: 2 },
      { gridDot: "g", countDot: "c" },
    );

    expect(frames.map((frame) => frame.width)).toEqual([2, 2]);
  });
});

describe("brickPictureFrames", () => {
  const tile = rect({ x: 2, y: 2, width: 28, height: 28 }, { color: 0xaa0000 });
  const mark = circle({ x: 16, y: 16 }, 4, { color: 0xffffff });
  const baseFrames = [
    { name: "tile-0", width: 32, height: 32, commands: [tile] },
    { name: "pips-2", width: 32, height: 32, commands: [mark] },
  ];

  it("stacks each entry's named layers in order into a cell-sized frame", () => {
    const pictures = brickPictureFrames(
      [
        { name: "picture-plain", layers: ["tile-0"] },
        { name: "picture-heavy", layers: ["tile-0", "pips-2"] },
      ],
      baseFrames,
      { unit: 32, pixelRatio: 1 },
    );

    expect(pictures).toEqual([
      { name: "picture-plain", width: 32, height: 32, commands: [tile] },
      { name: "picture-heavy", width: 32, height: 32, commands: [tile, mark] },
    ]);
  });

  it("throws a RangeError when an entry names a layer missing from frames", () => {
    expect(() =>
      brickPictureFrames(
        [{ name: "picture-missing", layers: ["tile-0", "nope"] }],
        baseFrames,
        { unit: 32, pixelRatio: 1 },
      ),
    ).toThrow(RangeError);
  });
});
