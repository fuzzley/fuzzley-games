import { chainWords, pointsWords } from "./score_lines";

describe("pointsWords", () => {
  it.each([
    [100, "+100"],
    [1200, "+1,200"],
    [12000, "+12,000"],
  ])("writes %i points with a plus, grouped by commas: %s", (points, words) => {
    expect(pointsWords(points)).toBe(words);
  });
});

describe("chainWords", () => {
  it.each([
    [2, "×2"],
    [3, "×3"],
  ])(
    "writes the wave %i of a chain as a times sign and its place: %s",
    (times, words) => {
      expect(chainWords(times)).toBe(words);
    },
  );
});
