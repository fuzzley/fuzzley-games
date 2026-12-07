import { mixColors } from "../color";
import { type Area, circle, stroke, within } from "../shapes";
import { commandInBillionths } from "../testing/pure";
import { rivets, sheen } from "./steel";

const SQUARE: Area = { x: 0, y: 0, width: 62, height: 62 };
const WIDE: Area = { x: 0, y: 0, width: 124, height: 62 };
const RATIO = 2;
const STEEL = 0x336699;
const SHINE = mixColors(0xffffff, STEEL, 0.5);

describe("sheen", () => {
  it("draws two strokes rising to the right across its square, half white over the steel, round at their ends", () => {
    expect(sheen(SQUARE, STEEL, RATIO)).toEqual([
      ...stroke(
        within(SQUARE, [
          [0.38, 0.57],
          [0.56, 0.39],
        ]),
        { color: SHINE, width: 3 },
      ),
      ...stroke(
        within(SQUARE, [
          [0.5, 0.61],
          [0.63, 0.48],
        ]),
        { color: SHINE, width: 3 },
      ),
    ]);
  });
});

describe("rivets", () => {
  it.each([
    ["a square tile's cell", SQUARE, [16.12, 45.88], [15.5, 42.16]],
    ["a wide brick's cell", WIDE, [32.24, 91.76], [15.5, 42.16]],
  ])(
    "rivets %s at each share across on each share down, row by row from the top",
    (_, area, across, down) => {
      const drawn = rivets(area, [0.26, 0.74], [0.25, 0.68], 3, {
        color: 7,
      }).map(commandInBillionths);

      expect(drawn).toEqual(
        down.flatMap((y) =>
          across.map((x) => circle({ x, y }, 3, { color: 7 })),
        ),
      );
    },
  );

  it("rivets a plate in a row, on one share down", () => {
    expect(rivets(WIDE, [0.25, 0.75], [0.5], 2, { color: 7 })).toEqual([
      circle({ x: 31, y: 31 }, 2, { color: 7 }),
      circle({ x: 93, y: 31 }, 2, { color: 7 }),
    ]);
  });
});
