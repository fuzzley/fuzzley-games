import { powerOf, sineOf, within } from "./exact";

/** Angles over three turns, a two hundredth of a turn apart, on both sides of 0. */
const ANGLES = Array.from({ length: 601 }, (_, step) => (step - 300) / 200);

describe("sineOf", () => {
  it("keeps within 5e-14 of the language's own sine, all the way round", () => {
    const farthest = Math.max(
      ...ANGLES.map((turns) =>
        Math.abs(sineOf(turns) - Math.sin(turns * 2 * Math.PI)),
      ),
    );

    expect(farthest).toBeLessThan(5e-14);
  });

  // Pinned, so an engine or an edit that rounds one bit elsewhere shows.
  it.each([
    [0.125, 0.7071067811865475],
    [0.3, 0.9510565162951542],
    [-0.4, -0.587785252292473],
    [7.7, -0.9510565162951545],
  ])("comes to the same last bit at %d of a turn", (turns, sine) => {
    expect(sineOf(turns)).toBe(sine);
  });
});

describe("powerOf", () => {
  // The last two are pinned: the language's own power, and squares multiplied,
  // each come to another last bit.
  it.each([
    [0.5, 3, 0.125],
    [0.94, 1, 0.94],
    [0.94, 0, 1],
    [0.94, 15, 0.39529179875968146],
    [0.96, 18, 0.47960333537262095],
  ])("raises %d to the power %d", (base, times, power) => {
    expect(powerOf(base, times)).toBe(power);
  });
});

describe("within", () => {
  it.each([
    ["at the reach", 5, true],
    ["short of it", 5.01, true],
    ["past it", 4.99, false],
  ])("says whether two places are near, %s", (_, reach, near) => {
    expect(within({ x: 1, y: 6 }, { x: 4, y: 2 }, reach)).toBe(near);
  });
});
