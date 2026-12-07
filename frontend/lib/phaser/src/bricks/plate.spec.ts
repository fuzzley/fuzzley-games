import { pointInBillionths } from "../testing/pure";
import { plateTeeth } from "./plate";

describe("plateTeeth", () => {
  it.each([
    ["a square tile's", 6, 50, 6],
    ["a wide brick's", 10, 100, 9],
  ])(
    "points %s plate's teeth out of its edge, each a like share of the span, cut back from it either side, from its left foot by its tip to its right foot",
    (_, from, span, count) => {
      const pitch = span / count;

      expect(
        plateTeeth({ from, span, count, gap: 1, foot: 40, tip: 48 }).map(
          (tooth) => tooth.map(pointInBillionths),
        ),
      ).toEqual(
        Array.from({ length: count }, (__, i) =>
          [
            { x: from + pitch * i + 1, y: 40 },
            { x: from + pitch * (i + 0.5), y: 48 },
            { x: from + pitch * (i + 1) - 1, y: 40 },
          ].map(pointInBillionths),
        ),
      );
    },
  );

  it.each([0, 4.5])(
    "refuses %s teeth, short of one or not a whole number",
    (count) => {
      expect(() =>
        plateTeeth({ from: 0, span: 90, count, gap: 0, foot: 40, tip: 48 }),
      ).toThrow(RangeError);
    },
  );
});
