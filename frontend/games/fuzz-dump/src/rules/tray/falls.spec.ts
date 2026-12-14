import { pictureOf, trayFrom } from "../../testing/board_picture";
import {
  clearFull,
  clearRows,
  groups,
  looseFall,
  rowFall,
  tumble,
} from "./falls";
import { type Fall, type Placed, cellAt } from "./tray";

/** Returns fuzzballs by their squares, as `x,y`, in their order. */
function squaresOf(cells: readonly Placed[]): readonly string[] {
  return cells.map(({ at }) => `${String(at.x)},${String(at.y)}`);
}

/** Returns falls as each one's squares as it stood and how far it fell. */
function fallsOf(falls: readonly Fall[]) {
  return falls.map(({ cells, by }) => ({ from: squaresOf(cells), by }));
}

describe("groups()", () => {
  it("finds the fuzzballs that touch, from the floor up and from the left wall, each in the order a search finds them", () => {
    const tray = trayFrom(["1.......", "1..22...", "11...3.."]);

    const found = groups(tray).map(squaresOf);

    expect(found).toEqual([
      ["0,15", "0,14", "0,13", "1,15"],
      ["5,15"],
      ["3,14", "4,14"],
    ]);
  });

  it("keeps each fuzzball's cell, and so its id", () => {
    const tray = trayFrom(["22......"]);

    expect(groups(tray)).toEqual([
      [
        { at: { x: 0, y: 15 }, cell: { kind: "red", id: 1 } },
        { at: { x: 1, y: 15 }, cell: { kind: "red", id: 2 } },
      ],
    ]);
  });
});

describe("looseFall()", () => {
  it("lets a group with nothing under it fall as one as far as it can, into a gap 2 down", () => {
    const tray = trayFrom([
      "...66...",
      "...66...",
      "........",
      "44...333",
      "4222443.",
    ]);

    const falls = looseFall(tray);

    expect({ falls: fallsOf(falls), after: pictureOf(tray, 5) }).toEqual({
      falls: [{ from: ["3,12", "3,11", "4,11", "4,12"], by: 2 }],
      after: ["........", "........", "...66...", "44.66333", "4222443."],
    });
  });

  it("lets the group nearest the floor go first", () => {
    const tray = trayFrom(["1.......", "........", "....2...", "........"]);

    const falls = looseFall(tray);

    expect({ falls: fallsOf(falls), after: pictureOf(tray, 4) }).toEqual({
      falls: [
        { from: ["4,14"], by: 1 },
        { from: ["0,12"], by: 3 },
      ],
      after: ["........", "........", "........", "1...2..."],
    });
  });

  it("finds the groups again after each fall, so one that lands beside another holds it up", () => {
    // The column's arm lands beside the red fuzzball, which then clings on.
    const tray = trayFrom([
      ".11.....",
      ".1......",
      ".1......",
      ".1.2....",
      ".1......",
      "........",
      "........",
      "........",
    ]);

    const falls = looseFall(tray);

    expect({ falls: fallsOf(falls), after: pictureOf(tray, 8) }).toEqual({
      falls: [{ from: ["1,12", "1,11", "1,10", "1,9", "1,8", "2,8"], by: 3 }],
      after: [
        "........",
        "........",
        "........",
        ".112....",
        ".1......",
        ".1......",
        ".1......",
        ".1......",
      ],
    });
  });

  it("moves each fuzzball's cell, and so its id, with it", () => {
    const tray = trayFrom(["3.......", "........"]);

    looseFall(tray);

    expect(cellAt(tray, { x: 0, y: 15 })).toEqual({ kind: "amber", id: 1 });
  });

  it("lets nothing fall where every group is held up", () => {
    const tray = trayFrom(["1.......", "1......."]);

    expect(looseFall(tray)).toEqual([]);
  });
});

describe("rowFall()", () => {
  it("moves each row above a cleared row down whole, holes and all", () => {
    const tray = trayFrom(["1.......", ".2......", "........", "3......."]);

    const falls = rowFall(tray, [14]);

    expect({ falls: fallsOf(falls), after: pictureOf(tray, 4) }).toEqual({
      falls: [
        { from: ["1,13"], by: 1 },
        { from: ["0,12"], by: 1 },
      ],
      after: ["........", "1.......", ".2......", "3......."],
    });
  });

  it("moves each row down by the cleared rows under it", () => {
    const tray = trayFrom(["1.......", "........", ".2......", "........"]);

    const falls = rowFall(tray, [13, 15]);

    expect({ falls: fallsOf(falls), after: pictureOf(tray, 4) }).toEqual({
      falls: [
        { from: ["1,14"], by: 1 },
        { from: ["0,12"], by: 2 },
      ],
      after: ["........", "........", "1.......", ".2......"],
    });
  });
});

describe("rowFall() off the tray", () => {
  it.each([16, -1])("refuses row %i", (row) => {
    expect(() => rowFall(trayFrom([]), [row])).toThrow(RangeError);
  });
});

describe("clearRows()", () => {
  it("takes the rows' fuzzballs off, and hands each back as it stood", () => {
    const tray = trayFrom(["1.......", "22222222"]);

    const cleared = clearRows(tray, [15]);

    expect({ cleared: squaresOf(cleared), after: pictureOf(tray, 2) }).toEqual({
      cleared: ["0,15", "1,15", "2,15", "3,15", "4,15", "5,15", "6,15", "7,15"],
      after: ["1.......", "........"],
    });
  });
});

describe("clearFull()", () => {
  it("goes on clearing as long as a fall fills a row, a round each time", () => {
    const tray = trayFrom([
      "4..66...",
      "4..66...",
      "44444333",
      "444..333",
      "4222443.",
    ]);

    const rounds = clearFull(tray);

    expect({
      rounds: rounds.map(({ rows, cleared, falls }) => ({
        rows,
        cleared: cleared.length,
        falls: fallsOf(falls),
      })),
      after: pictureOf(tray, 5),
    }).toEqual({
      rounds: [
        {
          rows: [13],
          cleared: 8,
          falls: [
            { from: ["0,12", "0,11"], by: 1 },
            { from: ["3,12", "3,11", "4,11", "4,12"], by: 2 },
          ],
        },
        {
          rows: [14],
          cleared: 8,
          falls: [
            { from: ["0,13", "0,12"], by: 1 },
            { from: ["3,13", "4,13"], by: 1 },
          ],
        },
      ],
      after: ["........", "........", "4.......", "4..66...", "4222443."],
    });
  });

  it("clears nothing where no row is full", () => {
    const tray = trayFrom(["4444444."]);

    expect(clearFull(tray)).toEqual([]);
  });
});

describe("tumble()", () => {
  it("lets each fuzzball fall straight down its column, one to a fall, column by column and each from the floor up", () => {
    const tray = trayFrom(["1..4....", "........", "2..5....", ".2.5...."]);

    const falls = tumble(tray);

    expect({
      falls: falls.map(({ cells, by }) => ({
        from: squaresOf(cells),
        ids: cells.map(({ cell }) => cell.id),
        by,
      })),
      after: pictureOf(tray, 4),
    }).toEqual({
      falls: [
        { from: ["0,14"], ids: [3], by: 1 },
        { from: ["0,12"], ids: [1], by: 2 },
        { from: ["3,12"], ids: [2], by: 1 },
      ],
      after: ["........", "...4....", "1..5....", "22.5...."],
    });
  });

  it("lets nothing fall where every column is packed down", () => {
    const tray = trayFrom(["...4....", "1..5...."]);

    expect(tumble(tray)).toEqual([]);
  });
});
