import { eased } from "./easing";
import { PINNED_FEEL } from "./feel";
import type { Easing } from "./timeline";

/** Returns how far an easing has moved a number at each share through its time, in the design's feel. */
function easedAt(easing: Easing, shares: readonly number[]): readonly number[] {
  return shares.map((done) => eased(easing, done, PINNED_FEEL));
}

describe("eased()", () => {
  it("moves a straight line as far as its time", () => {
    expect(easedAt("linear", [0, 0.25, 1])).toEqual([0, 0.25, 1]);
  });

  it("moves out fast, then slowing, on a cubic curve", () => {
    expect(easedAt("out", [0, 0.5, 1])).toEqual([0, 0.875, 1]);
  });

  it("moves in slow, then faster, as a fall does", () => {
    expect(easedAt("in", [0, 0.5, 1])).toEqual([0, 0.25, 1]);
  });

  it("moves an arch out to its number at its middle and back where it started", () => {
    expect(easedAt("arch", [0, 0.5, 1])).toEqual([0, 1, expect.closeTo(0, 9)]);
  });

  it("springs to its number a third of the way through, a third past it two thirds through, and settles on it", () => {
    expect(easedAt("spring", [0, 1 / 3, 2 / 3, 1])).toEqual([
      expect.closeTo(0, 9),
      expect.closeTo(1, 9),
      expect.closeTo(4 / 3, 9),
      expect.closeTo(1, 9),
    ]);
  });

  it("swings a spring through as many half turns as the feel has it", () => {
    const fivePlaces = { ...PINNED_FEEL, squashSpringHalfTurns: 2.5 };

    expect(eased("spring", 1 / 5, fivePlaces)).toBeCloseTo(1, 9);
  });
});
