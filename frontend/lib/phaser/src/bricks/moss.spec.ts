import { mixColors } from "../color";
import {
  type Area,
  ORIGIN,
  circle,
  ellipsePoints,
  placed,
  polygon,
  stroke,
  turned,
} from "../shapes";
import { commandInBillionths } from "../testing/pure";
import { mossCap, scallopedCap, sproutMark } from "./moss";
import {
  BRICK_SLAB,
  type SlabShares,
  TILE_SLAB,
  slabBody,
  topCap,
} from "./slab";

const SQUARE: Area = { x: 0, y: 0, width: 62, height: 62 };
const WIDE: Area = { x: 0, y: 0, width: 124, height: 62 };
const CUT_SLAB: SlabShares = { ...TILE_SLAB, corner: 0, cut: 0.11 };
const RATIO = 2;

describe("sproutMark", () => {
  const sprout = sproutMark(SQUARE, 7, RATIO);

  it("stands its stem at 0.3 of its square down its middle, up to 0.179, round at its ends", () => {
    expect(sprout.slice(0, 3)).toEqual(
      stroke(
        [
          { x: 31, y: 0.3 * 62 },
          { x: 31, y: 0.179 * 62 },
        ],
        { color: 7, width: 2 },
      ),
    );
  });

  it("raises a leaf in its ink either side of its stem's top, each 0.082 of its square long either side of its middle and 0.044 across, turned 32° up away from the stem", () => {
    const leaf = (across: number, degrees: number) =>
      polygon(
        placed(
          ellipsePoints(ORIGIN, 0.082 * 62, 0.044 * 62).map((point) =>
            turned(point, degrees),
          ),
          1,
          { x: across * 62, y: 0.141 * 62 },
        ),
        { color: 7 },
      );

    expect(sprout.slice(3).map(commandInBillionths)).toEqual(
      [leaf(0.405, 32), leaf(0.595, -32)].map(commandInBillionths),
    );
  });
});

describe("scallopedCap", () => {
  const inks = { cap: 0x110000, shadow: 0x220000 };

  it.each([
    ["a square tile's", SQUARE, TILE_SLAB, 0.27 * 62],
    ["a wide brick's", WIDE, BRICK_SLAB, 0.3 * 62],
    ["a cut tile's", SQUARE, CUT_SLAB, 0.27 * 62],
  ])(
    "covers %s body down to its foot, round or cut across its corners as the slab is, scalloped, the first and last scallop flush with its sides, each over a shadow dropped under it",
    (_, cell, shares, foot) => {
      const body = slabBody(cell, shares);
      const scallops = { count: 4, radius: 5, drop: 2 };
      const step = (body.width - 10) / 3;
      const middles = [0, 1, 2, 3].map((at) => ({
        x: body.x + 5 + at * step,
        y: foot,
      }));

      expect(
        scallopedCap(cell, shares, foot, scallops, inks).map(
          commandInBillionths,
        ),
      ).toEqual(
        [
          ...middles.map(({ x, y }) =>
            circle({ x, y: y + 2 }, 5, { color: inks.shadow }),
          ),
          polygon(topCap(cell, shares, foot), { color: inks.cap }),
          ...middles.map((middle) => circle(middle, 5, { color: inks.cap })),
        ].map(commandInBillionths),
      );
    },
  );

  it.each([1, 2.5])(
    "refuses %s scallops, short of two or not a whole number",
    (count) => {
      expect(() =>
        scallopedCap(
          SQUARE,
          TILE_SLAB,
          20,
          { count, radius: 5, drop: 2 },
          inks,
        ),
      ).toThrow(RangeError);
    },
  );
});

describe("mossCap", () => {
  const inks = { cap: 0xf0fff0, green: 0x2f7d4f, sprout: 0x1b1f24 };

  it.each<[string, Area, SlabShares, number]>([
    ["a rounded square tile at 2x", SQUARE, TILE_SLAB, RATIO],
    [
      "an offset cut-corner tile at 3x (clamping sprout stem width to 1 CSS px)",
      { x: 10, y: 20, width: 62, height: 62 },
      CUT_SLAB,
      3,
    ],
  ])(
    "composes the six-scallop cap with darkened-green shadows and sprout for %s",
    (_label, cell, shares, pixelRatio) => {
      const shadow = mixColors(0x000000, inks.green, 0.38);

      expect(
        mossCap(cell, shares, inks, pixelRatio).map(commandInBillionths),
      ).toEqual(
        [
          ...scallopedCap(
            cell,
            shares,
            cell.y + 0.27 * cell.height,
            {
              count: 6,
              radius: 0.092 * cell.width,
              drop: 0.034 * cell.height,
            },
            { cap: inks.cap, shadow },
          ),
          ...sproutMark(cell, inks.sprout, pixelRatio),
        ].map(commandInBillionths),
      );
    },
  );

  it("refuses a non-square cell", () => {
    expect(() => mossCap(WIDE, TILE_SLAB, inks, RATIO)).toThrow(RangeError);
  });
});
