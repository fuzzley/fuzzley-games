import { billionths, distanceToSegment, pointInBillionths } from "./geometry";

describe("billionths", () => {
  it("rounds past the ninth decimal place so floating-point noise matches", () => {
    expect(billionths(0.1 + 0.2)).toBe(0.3);
  });

  it.each([
    [1.9999999999999991, 2],
    [-1.1234567894, -1.123456789],
    [-1.1234567896, -1.12345679],
  ])("rounds %f to nine decimal places as %f", (value, expected) => {
    expect(billionths(value)).toBe(expected);
  });

  it.each([-0, -1e-12])("normalizes %f to positive zero", (value) => {
    expect(Object.is(billionths(value), 0)).toBe(true);
  });
});

describe("pointInBillionths", () => {
  it("rounds both coordinates to a billionth and normalizes negative zero", () => {
    const rounded = pointInBillionths({ x: 1.1234567896, y: -1e-12 });

    expect({ rounded, positiveZero: Object.is(rounded.y, 0) }).toEqual({
      rounded: { x: 1.12345679, y: 0 },
      positiveZero: true,
    });
  });
});

describe("distanceToSegment", () => {
  it("returns zero for a point lying on an off-origin segment", () => {
    expect(
      distanceToSegment({ x: 3, y: 2.5 }, { x: 1, y: 4 }, { x: 5, y: 1 }),
    ).toBe(0);
  });

  it("returns perpendicular distance when the projection falls inside an off-origin segment", () => {
    expect(
      distanceToSegment({ x: 7, y: 6 }, { x: 2, y: 3 }, { x: 12, y: 3 }),
    ).toBe(3);
  });

  it("computes perpendicular distance to an off-origin diagonal segment", () => {
    expect(
      distanceToSegment({ x: 1, y: 4 }, { x: 1, y: 2 }, { x: 3, y: 4 }),
    ).toBeCloseTo(Math.SQRT2, 12);
  });

  it("clamps to the start endpoint when the projection falls before it", () => {
    expect(
      distanceToSegment({ x: -1, y: 7 }, { x: 2, y: 3 }, { x: 12, y: 3 }),
    ).toBe(5);
  });

  it("clamps to the end endpoint when the projection falls past it", () => {
    expect(
      distanceToSegment({ x: 15, y: 7 }, { x: 2, y: 3 }, { x: 12, y: 3 }),
    ).toBe(5);
  });

  it("returns Euclidean distance when the segment is degenerate (zero length)", () => {
    expect(
      distanceToSegment({ x: 5, y: 9 }, { x: 2, y: 5 }, { x: 2, y: 5 }),
    ).toBe(5);
  });

  it("returns zero when the point coincides with a degenerate segment", () => {
    expect(
      distanceToSegment({ x: 2, y: 5 }, { x: 2, y: 5 }, { x: 2, y: 5 }),
    ).toBe(0);
  });
});
