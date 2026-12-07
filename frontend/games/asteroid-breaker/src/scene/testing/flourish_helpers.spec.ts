import { fieldFrom } from "../../testing/field_picture";
import { isAt, isDisc, keeperOf, rounded } from "./flourish_helpers";

describe("keeperOf()", () => {
  it("throws when the first rock slot holds no live rock", () => {
    const field = fieldFrom(["..."]);

    expect(() => keeperOf(field)).toThrow("No keeper on the field.");
  });
});

describe("isAt(), isDisc() and rounded()", () => {
  it("treats places within a millionth of a pixel as the same, and farther apart as distinct", () => {
    expect([
      isAt({ x: 10, y: 20 }, { x: 10 + 1e-7, y: 20 - 1e-7 }),
      isAt({ x: 10, y: 20 }, { x: 10.001, y: 20 }),
      isAt({ x: 10, y: 20 }, { x: 10, y: 20.001 }),
    ]).toEqual([true, false, false]);
  });

  it("distinguishes filled discs from annular bands", () => {
    expect([
      isDisc({ x: 0, y: 0, inner: 5, outer: 5, color: 0, alpha: 1 }),
      isDisc({ x: 0, y: 0, inner: 4, outer: 6, color: 0, alpha: 1 }),
    ]).toEqual([true, false]);
  });

  it("rounds canvas coordinates to a millionth of a pixel", () => {
    expect(rounded({ x: 1.1234567, y: 2.0000004 })).toEqual({
      x: 1.123457,
      y: 2,
    });
  });
});
