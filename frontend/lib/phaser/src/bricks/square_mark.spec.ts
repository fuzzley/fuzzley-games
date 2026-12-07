import { mixColors } from "../color";
import {
  type Area,
  type DrawCommand,
  type Point,
  middleSquare,
  scaledBy,
  shifted,
  turned,
} from "../shapes";
import { commandInBillionths } from "../testing/pure";
import { bombMark } from "./bomb";
import { bumperMark } from "./bumper";
import { sproutMark } from "./moss";
import { portalMark } from "./portal";
import { sheen } from "./steel";

/** A square tile's cell, 62 device pixels a side, a unit of 31 CSS pixels at 2 to one. */
const SQUARE: Area = { x: 0, y: 0, width: 62, height: 62 };

/** A brick's cell twice as wide as tall at the same scale, 124 device pixels by 62. */
const WIDE: Area = { x: 0, y: 0, width: 124, height: 62 };

/** The square in the middle of the wide brick's cell, as tall as it, which a mark that stands in a square takes there. */
const WIDE_SQUARE = middleSquare(WIDE, WIDE.height);

/** A square 1000 device pixels a side, in which every line's share of it is a whole number of pixels. */
const THOUSAND: Area = { x: 0, y: 0, width: 1000, height: 1000 };

/** A square twice as large, in the middle of a brick 4000 device pixels by 1800, past whose top and foot it reaches, as a mark larger than a brick's height does. */
const GROWN = middleSquare({ x: 0, y: 0, width: 4000, height: 1800 }, 2000);

/** A square 20 device pixels a side, too small for any line's share of it to reach a CSS pixel at 3 to one. */
const TINY: Area = { x: 0, y: 0, width: 20, height: 20 };

/** The pixel ratio the specs draw at, 2 device pixels to a CSS pixel. */
const RATIO = 2;

const BOMB_INKS = { cut: 0x110000, shine: 0x220000, spark: 0x330000 };
const STEEL = 0x336699;
const SHINE = mixColors(0xffffff, STEEL, 0.5);
const PORTAL_INKS = {
  middle: 0x110000,
  ring: 0x220000,
  glyph: 0x330000,
  disc: 0x440000,
};
const BUMPER_INKS = { ticks: 0x110000, disc: 0x220000, ring: 0x330000 };

/** Each mark that stands in a square, drawn in one at a pixel ratio. */
const SQUARE_MARKS: readonly (readonly [
  string,
  (square: Area, pixelRatio: number) => readonly DrawCommand[],
])[] = [
  ["a bomb", (square, pixelRatio) => bombMark(square, BOMB_INKS, pixelRatio)],
  ["a sprout", (square, pixelRatio) => sproutMark(square, 7, pixelRatio)],
  ["a sheen", (square, pixelRatio) => sheen(square, STEEL, pixelRatio)],
  [
    "a portal with a dot",
    (square, pixelRatio) => portalMark(square, "dot", PORTAL_INKS, pixelRatio),
  ],
  [
    "a portal with a diamond",
    (square, pixelRatio) =>
      portalMark(square, "diamond", PORTAL_INKS, pixelRatio),
  ],
  [
    "a bumper",
    (square, pixelRatio) => bumperMark(square, BUMPER_INKS, pixelRatio),
  ],
  [
    "a bumper whose ticks kick out 35° below across",
    (square, pixelRatio) =>
      bumperMark(square, BUMPER_INKS, pixelRatio, turned({ x: 1, y: 0 }, 35)),
  ],
];

/** Returns commands moved across and down by an offset. */
function moved(
  commands: readonly DrawCommand[],
  offset: Point,
): readonly DrawCommand[] {
  return commands.map((command) => shifted(command, offset));
}

/** Returns commands scaled about the origin, their lines' widths too. */
function grown(
  commands: readonly DrawCommand[],
  by: number,
): readonly DrawCommand[] {
  return commands.map((command) => scaledBy(command, by));
}

/** Returns the widths of the lines commands draw in a color, each once. */
function widthsIn(
  commands: readonly DrawCommand[],
  color: number,
): ReadonlySet<number> {
  return new Set(
    commands.flatMap((command) =>
      (command.kind === "line" || command.kind === "ring") &&
      command.color === color
        ? [command.width]
        : [],
    ),
  );
}

/** Returns the widths of every line commands draw, each once. */
function lineWidthsOf(commands: readonly DrawCommand[]): ReadonlySet<number> {
  return new Set(
    commands.flatMap((command) =>
      command.kind === "line" || command.kind === "ring" ? [command.width] : [],
    ),
  );
}

describe.each(SQUARE_MARKS)("%s", (_, draw) => {
  it("draws in a square of a wide brick as in a square tile, moved to that square", () => {
    expect(draw(WIDE_SQUARE, RATIO).map(commandInBillionths)).toEqual(
      moved(draw(SQUARE, RATIO), WIDE_SQUARE).map(commandInBillionths),
    );
  });

  it("draws in a square twice as large, past a brick's top and foot, as in one half as large scaled, its lines twice as wide", () => {
    expect(draw(GROWN, RATIO).map(commandInBillionths)).toEqual(
      moved(grown(draw(THOUSAND, RATIO), 2), GROWN).map(commandInBillionths),
    );
  });

  it("draws each line a CSS pixel wide at the least, in a square too small for its share", () => {
    expect(lineWidthsOf(draw(TINY, 3))).toEqual(new Set([3]));
  });

  it("refuses an area that isn't square, which it would draw stretched", () => {
    expect(() => draw(WIDE, RATIO)).toThrow(RangeError);
  });
});

describe("the lines of the marks that stand in a square", () => {
  const portal = portalMark(THOUSAND, "dot", PORTAL_INKS, RATIO);
  const bumper = bumperMark(THOUSAND, BUMPER_INKS, RATIO);

  it.each([
    ["a bomb's fuse", bombMark(THOUSAND, BOMB_INKS, RATIO), BOMB_INKS.cut, 36],
    [
      "a bomb's shine",
      bombMark(THOUSAND, BOMB_INKS, RATIO),
      BOMB_INKS.shine,
      34,
    ],
    ["a sprout's stem", sproutMark(THOUSAND, 7, RATIO), 7, 34],
    ["a sheen's strokes", sheen(THOUSAND, STEEL, RATIO), SHINE, 46],
    ["a portal's arms", portal, PORTAL_INKS.glyph, 44],
    ["a portal's ring", portal, PORTAL_INKS.ring, 100],
    ["a bumper's ticks", bumper, BUMPER_INKS.ticks, 50],
    ["a bumper's ring", bumper, BUMPER_INKS.ring, 75],
  ])(
    "draws %s a share of its square wide, in a square of 1000 pixels",
    (__, commands, color, width) => {
      expect(widthsIn(commands, color)).toEqual(new Set([width]));
    },
  );
});
