import { eyesCommands, fuzzballCommands } from "../fuzzball";
import { type Area, bandAlong, polygon, rect, shifted } from "../shapes";
import { type CageBars, cageBars, cagedFriend } from "./cage";

const SQUARE: Area = { x: 0, y: 0, width: 62, height: 62 };
const WIDE: Area = { x: 0, y: 0, width: 124, height: 62 };

describe("cagedFriend", () => {
  it("draws the fuzzball about its body's middle, its body and fur in its ink, then its eyes", () => {
    const middle = { x: 40, y: 30 };
    const inks = { body: 0x110000, eyes: 0x220000 };

    expect(cagedFriend(middle, 1.5, inks)).toEqual(
      [
        ...fuzzballCommands(1.5, { color: inks.body }),
        ...eyesCommands(1.5, { color: inks.eyes }),
      ].map((command) => shifted(command, middle)),
    );
  });

  it("draws the friend in the fur it is handed, such as none", () => {
    const middle = { x: 40, y: 30 };
    const inks = { body: 0x110000, eyes: 0x220000 };

    expect(cagedFriend(middle, 1.5, inks, [])).toEqual(
      [
        ...fuzzballCommands(1.5, { color: inks.body, fur: [] }),
        ...eyesCommands(1.5, { color: inks.eyes }),
      ].map((command) => shifted(command, middle)),
    );
  });
});

describe("cageBars", () => {
  /** Two bars left of the middle, and two right, the first right of the middle broken. */
  const BARS: CageBars = {
    lefts: [0.2, 0.4],
    top: 0.2,
    broken: [
      { from: "top", bend: 0.3, aside: 0.1, down: 0.4 },
      { from: "foot", bend: 0.7, aside: -0.1, down: 0.6 },
    ],
  };
  const bar = { color: 7, width: 3 };

  it.each([
    ["a square tile's cell", SQUARE, [11, 23, 36, 48]],
    ["a wide brick's cell", WIDE, [23, 48, 73, 98]],
  ])(
    "stands its bars whole across %s on whole pixels, those right of its middle as far from its right as those left from its left",
    (_, area, lefts) => {
      expect(cageBars(area, BARS, "whole", bar)).toEqual(
        lefts.map((x) => rect({ x, y: 12, width: 3, height: 38 }, bar)),
      );
    },
  );

  it.each([
    ["a square tile's cell", SQUARE, 36, [11, 23, 48]],
    ["a wide brick's cell", WIDE, 73, [23, 48, 98]],
  ])(
    "breaks the first bar right of its middle across %s once hit, each end bent aside as a band as wide as a bar",
    (_, area, broken, whole) => {
      const middle = broken + 1.5;
      const [left = 0, inner = 0, outer = 0] = whole;

      expect(cageBars(area, BARS, "hit", bar)).toEqual([
        rect({ x: left, y: 12, width: 3, height: 38 }, bar),
        rect({ x: inner, y: 12, width: 3, height: 38 }, bar),
        polygon(
          bandAlong(
            [
              { x: middle, y: 12 },
              { x: middle, y: 0.3 * 62 },
              { x: middle + 0.1 * area.width, y: 0.4 * 62 },
            ],
            3,
          ),
          bar,
        ),
        polygon(
          bandAlong(
            [
              { x: middle, y: 50 },
              { x: middle, y: 0.7 * 62 },
              { x: middle - 0.1 * area.width, y: 0.6 * 62 },
            ],
            3,
          ),
          bar,
        ),
        rect({ x: outer, y: 12, width: 3, height: 38 }, bar),
      ]);
    },
  );
});
