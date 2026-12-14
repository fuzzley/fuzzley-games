import { trayFrom } from "../board_picture";
import { costOf } from "./cost";

/** Returns what a tray drawn as rows of digits costs, with no row cleared. */
function costOn(rows: readonly string[]): number {
  return costOf(trayFrom(rows), 0);
}

/** Returns so many rows of a picture alike. */
function alike(row: string, count: number): readonly string[] {
  return Array.from({ length: count }, () => row);
}

describe("costOf()", () => {
  it("costs nothing for an empty tray", () => {
    expect(costOn([])).toBe(0);
  });

  it("costs 0.45 for each row of each column's height", () => {
    expect(costOn(["11111111", "22222222"])).toBe(0.45 * 16);
  });

  it("costs 7.5 for each hole", () => {
    expect(costOn(["11111111", "22.22222"])).toBe(0.45 * 16 + 7.5);
  });

  it("counts a column's height from its highest fuzzball, holes and all", () => {
    expect(costOn(["1.......", "........", "2......."])).toBe(
      0.45 * 3 + 7.5 + 1.1 * 3,
    );
  });

  it("costs 1.1 for each row of difference between neighboring columns", () => {
    expect(costOn(["1.......", "11......"])).toBe(0.45 * 3 + 1.1 * 2);
  });

  it("costs 1.6 for each row of a well deeper than 2", () => {
    expect(costOn(alike("1.111111", 4))).toBe(0.45 * 28 + 1.1 * 8 + 1.6 * 2);
  });

  it("costs nothing for a well 2 deep but its bumps", () => {
    expect(costOn(alike("1.111111", 2))).toBe(0.45 * 14 + 1.1 * 4);
  });

  it("takes a wall for a side of a well, higher than any column", () => {
    expect(costOn(alike("1111111.", 4))).toBe(0.45 * 28 + 1.1 * 4 + 1.6 * 2);
  });

  it("costs nothing for a pile reaching no higher than the top 6 rows", () => {
    expect(costOn(alike("1.......", 10))).toBe(0.45 * 10 + 1.1 * 10);
  });

  it("costs 4 for the square of the rows the pile reaches into the top 6", () => {
    expect(costOn(alike("1.......", 12))).toBe(
      0.45 * 12 + 1.1 * 12 + 4 * 2 * 2,
    );
  });

  it.each([
    [1, 1],
    [2, 4],
    [3, 8],
    [4, 14],
    [5, 14],
  ])("takes off, for %i rows cleared, %i", (rows, off) => {
    expect(costOf(trayFrom([]), rows)).toBe(-off);
  });

  it("adds its terms one at a time, in the sketch's order", () => {
    // Added one at a time, a fuzzball alone after a row cleared makes
    // 0.45 + 2.2, 2.6500000000000004, less 1; added as 0.45 + (2.2 - 1),
    // it would make 1.65.
    expect(costOf(trayFrom([".1......"]), 1)).toBe(1.6500000000000004);
  });
});
