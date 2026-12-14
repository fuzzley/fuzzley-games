import { trayFrom } from "../../testing/board_picture";
import { fullRows, heights, holes, isNearRim } from "./pile";
import { emptyTray } from "./tray";

describe("fullRows()", () => {
  it("lists the rows with a fuzzball in every square, top first", () => {
    const tray = trayFrom(["........", "11111111", "1.111111", "22222222"]);

    expect(fullRows(tray)).toEqual([13, 15]);
  });

  it("lists none for an empty tray", () => {
    expect(fullRows(emptyTray())).toEqual([]);
  });
});

describe("holes() and heights()", () => {
  // Column 0 has 2 holes under its top, column 3 one, and 5 none.
  const TRAY = trayFrom(["1.......", "...1....", "1..1.1..", ".1...1.."]);

  it("count the empty squares with a fuzzball somewhere above them", () => {
    expect(holes(TRAY)).toBe(3);
  });

  it("measure each column from its highest fuzzball down to the floor, holes and all", () => {
    expect(heights(TRAY)).toEqual([4, 1, 0, 3, 0, 2, 0, 0]);
  });
});

describe("isNearRim()", () => {
  /** Returns a tray whose pile stands so many rows tall in its first column. */
  function pileOf(rows: number) {
    return trayFrom(Array.from({ length: rows }, () => "1......."));
  }

  it.each([
    ["reaches the third row under the rim", 12, true],
    ["reaches into the sky", 15, true],
    ["stands 4 rows under the rim", 11, false],
    ["is not there", 0, false],
  ])("says whether a pile that %s is near it", (_, rows, near) => {
    expect(isNearRim(pileOf(rows))).toBe(near);
  });
});
