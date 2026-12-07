import { coverOf, falling, outside, rising, stepsBetween } from "./numbers";

describe("stepsBetween", () => {
  it("gives how much each number differs from the one before", () => {
    expect(stepsBetween([3, 5, 4])).toEqual([2, -1]);
  });

  it("gives no step for a single number", () => {
    expect(stepsBetween([7])).toEqual([]);
  });

  it("gives no step for no numbers", () => {
    expect(stepsBetween([])).toEqual([]);
  });
});

describe("outside", () => {
  const span = { least: 2, most: 6 };

  it("returns values below least or above most, leaving inclusive bounds in", () => {
    expect(outside([1.5, 2, 4, 6, 6.5], span)).toEqual([1.5, 6.5]);
  });

  it("scales both bounds by the factor given", () => {
    expect(outside([3.9, 4, 8, 12, 12.1], span, 2)).toEqual([3.9, 12.1]);
  });

  it("treats NaN as outside the span", () => {
    expect(outside([Number.NaN, 4], span)).toEqual([Number.NaN]);
  });
});

describe("coverOf", () => {
  it("returns the share of a span covered from the least value to the most", () => {
    expect(coverOf([3, 5, 4], { least: 2, most: 6 })).toBe(0.5);
  });
});

describe("rising and falling", () => {
  it("accepts strictly increasing runs of two or more numbers and rejects short, flat, decreasing or NaN runs", () => {
    expect([
      rising([1, 2, 5]),
      rising([]),
      rising([1]),
      rising([1, 1, 2]),
      rising([3, 2, 1]),
      rising([Number.NaN, 1]),
      rising([1, Number.NaN]),
    ]).toEqual([true, false, false, false, false, false, false]);
  });

  it("accepts strictly decreasing runs of two or more numbers and rejects short, flat, increasing or NaN runs", () => {
    expect([
      falling([5, 2, 1]),
      falling([]),
      falling([1]),
      falling([2, 2, 1]),
      falling([1, 2]),
      falling([Number.NaN, 1]),
      falling([1, Number.NaN]),
    ]).toEqual([true, false, false, false, false, false, false]);
  });
});
