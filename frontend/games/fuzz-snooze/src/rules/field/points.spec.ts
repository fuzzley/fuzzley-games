import { PINNED_TUNING } from "../tuning";
import { pointsAt } from "./points";

describe("pointsAt", () => {
  it.each([
    ["the lowest band, down to where a flock lands", [1.45, 3.14], 10],
    ["the second", [3.16, 4.84], 20],
    ["the third", [4.86, 6.54], 30],
    ["the fourth", [6.56, 8.24], 40],
    ["the top band, and over it", [8.26, 9.94, 14], 50],
    ["under where a flock lands", [1.4], 10],
  ])("is what waking a sleeper in %s is worth", (_, heights, points) => {
    expect(heights.map((y) => pointsAt(y, PINNED_TUNING))).toEqual(
      heights.map(() => points),
    );
  });
});
