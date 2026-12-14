import { cellAt } from "../rules/tray/tray";
import { pictureOf, trayFrom } from "./board_picture";

describe("trayFrom()", () => {
  it("lays the rows down on the floor, each digit a kind in the kinds' order, ids counting in reading order", () => {
    const tray = trayFrom(["1.......", "......26"]);

    expect({
      over: cellAt(tray, { x: 0, y: 14 }),
      floorLeft: cellAt(tray, { x: 6, y: 15 }),
      floorRight: cellAt(tray, { x: 7, y: 15 }),
      fuzzballs: tray.filter((cell) => cell !== null).length,
    }).toEqual({
      over: { kind: "blue", id: 1 },
      floorLeft: { kind: "red", id: 2 },
      floorRight: { kind: "pink", id: 3 },
      fuzzballs: 3,
    });
  });

  it("counts the ids up from the first it is given", () => {
    const tray = trayFrom(["3......4"], 10);

    expect(tray.flatMap((cell) => (cell === null ? [] : [cell.id]))).toEqual([
      10, 11,
    ]);
  });

  it.each([
    [
      "more rows than the tray has",
      Array.from({ length: 17 }, () => "........"),
    ],
    ["a row narrower than the tray", ["......."]],
    ["a square no kind's digit draws", ["7......."]],
    ["a square of no digit", ["x......."]],
    ["a square drawn as 0", ["0......."]],
  ])("refuses %s", (_, rows) => {
    expect(() => trayFrom(rows)).toThrow(RangeError);
  });
});

describe("pictureOf()", () => {
  const ROWS_DRAWN = ["..5.....", "1.2.3.4.", "66666666"];

  it("draws a tray's lowest rows back as the digits that laid it out", () => {
    expect(pictureOf(trayFrom(ROWS_DRAWN), 3)).toEqual(ROWS_DRAWN);
  });

  it("draws every row of the tray unless told how many", () => {
    const picture = pictureOf(trayFrom(ROWS_DRAWN));

    expect({
      rows: picture.length,
      top: picture[0],
      floor: picture[15],
    }).toEqual({ rows: 16, top: "........", floor: "66666666" });
  });

  it("refuses to leave out a fuzzball above the rows it draws", () => {
    expect(() => pictureOf(trayFrom(ROWS_DRAWN), 2)).toThrow(RangeError);
  });

  it.each([
    ["more rows than the tray has", 17],
    ["fewer than none", -1],
    ["part of a row", 2.5],
  ])("refuses to draw %s", (_, rows) => {
    expect(() => pictureOf(trayFrom([]), rows)).toThrow(RangeError);
  });
});
