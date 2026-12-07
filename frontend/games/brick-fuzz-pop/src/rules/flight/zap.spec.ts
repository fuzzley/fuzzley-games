import { cellAt } from "@fz/brick-wall/rules/grid";
import { wallFrom } from "@fz/brick-wall/rules/level_picture";
import { WALL_LEGEND } from "../levels/legend";
import type { ZapPattern } from "./events";
import { type Zap, queueZap, zapCause, zapReaches } from "./zap";

describe("zapCause", () => {
  it("reports blast for a blast pattern", () => {
    expect(zapCause("blast")).toBe("blast");
  });

  it.each<ZapPattern>(["row", "column", "cross", "x"])(
    "reports zap for %s",
    (pattern) => {
      expect(zapCause(pattern)).toBe("zap");
    },
  );
});

describe("queueZap", () => {
  it("keeps queued zaps ordered by moment, breaking same-moment ties by wall cell", () => {
    const zaps: Zap[] = [];
    const entry = (at: number, cell: number): Zap => ({
      at,
      cell,
      pattern: "row",
      hits: 2,
      reach: 8,
    });

    queueZap(zaps, entry(5, 12));
    queueZap(zaps, entry(3, 20));
    queueZap(zaps, entry(5, 4));
    queueZap(zaps, entry(3, 9));

    expect(zaps.map(({ at, cell }) => [at, cell])).toEqual([
      [3, 9],
      [3, 20],
      [5, 4],
      [5, 12],
    ]);
  });
});

describe("zapReaches", () => {
  it("reaches bricks along a row within reach, excluding the origin and cells beyond reach", () => {
    const wall = wallFrom(["oo.o-o.oo"], WALL_LEGEND, { lowestRow: 3 });

    expect(zapReaches(wall, 11, cellAt(wall, 4, 3), "row", 3)).toEqual([
      cellAt(wall, 1, 3),
      cellAt(wall, 3, 3),
      cellAt(wall, 5, 3),
      cellAt(wall, 7, 3),
    ]);
  });

  it("reaches bricks along a column within reach and excludes bricks waiting over the ceiling", () => {
    const wall = wallFrom(
      [
        "....o....",
        "....o....",
        "....o....",
        "....|....",
        "....o....",
        "....o....",
      ],
      WALL_LEGEND,
      { lowestRow: 6 },
    );
    // Rows 6..11 in wall, ceiling at depth 11 excludes field row 11.
    expect(zapReaches(wall, 11, cellAt(wall, 4, 8), "column", 3)).toEqual([
      cellAt(wall, 4, 6),
      cellAt(wall, 4, 7),
      cellAt(wall, 4, 9),
      cellAt(wall, 4, 10),
    ]);
  });

  it("reaches bricks along all four cardinal rays for a cross pattern, sorted by wall cell", () => {
    const wall = wallFrom(
      ["....o....", "....o....", "..oo+oo..", "....o....", "....o...."],
      WALL_LEGEND,
      { lowestRow: 2 },
    );

    expect(zapReaches(wall, 11, cellAt(wall, 4, 4), "cross", 2)).toEqual([
      cellAt(wall, 4, 2),
      cellAt(wall, 4, 3),
      cellAt(wall, 2, 4),
      cellAt(wall, 3, 4),
      cellAt(wall, 5, 4),
      cellAt(wall, 6, 4),
      cellAt(wall, 4, 5),
      cellAt(wall, 4, 6),
    ]);
  });

  it("reaches bricks along all four diagonals for an x pattern within reach", () => {
    const wall = wallFrom(
      [
        "o.......o",
        ".o.....o.",
        "..o...o..",
        "...o.o...",
        "....x....",
        "...o.o...",
        "..o...o..",
      ],
      WALL_LEGEND,
      { lowestRow: 2 },
    );

    expect(zapReaches(wall, 11, cellAt(wall, 4, 4), "x", 2)).toEqual([
      cellAt(wall, 2, 2),
      cellAt(wall, 6, 2),
      cellAt(wall, 3, 3),
      cellAt(wall, 5, 3),
      cellAt(wall, 3, 5),
      cellAt(wall, 5, 5),
      cellAt(wall, 2, 6),
      cellAt(wall, 6, 6),
    ]);
  });

  it("reaches the square neighborhood around a blast, excluding the origin cell and cells outside reach", () => {
    const wall = wallFrom(
      ["..ooooo..", "..ooooo..", "..oo*oo..", "..ooooo..", "..ooooo.."],
      WALL_LEGEND,
      { lowestRow: 7 },
    );

    expect(zapReaches(wall, 11, cellAt(wall, 4, 9), "blast", 1)).toEqual([
      cellAt(wall, 3, 8),
      cellAt(wall, 4, 8),
      cellAt(wall, 5, 8),
      cellAt(wall, 3, 9),
      cellAt(wall, 5, 9),
      cellAt(wall, 3, 10),
      cellAt(wall, 4, 10),
      cellAt(wall, 5, 10),
    ]);
  });

  it("clips a blast against the ceiling so bricks waiting above depth are excluded", () => {
    const wall = wallFrom(
      ["..ooooo..", "..oo*oo..", "..ooooo.."],
      WALL_LEGEND,
      { lowestRow: 9 },
    );
    // Origin at (4, 10) with reach 1 probes field row 11, which depth 11 excludes.
    expect(zapReaches(wall, 11, cellAt(wall, 4, 10), "blast", 1)).toEqual([
      cellAt(wall, 3, 9),
      cellAt(wall, 4, 9),
      cellAt(wall, 5, 9),
      cellAt(wall, 3, 10),
      cellAt(wall, 5, 10),
    ]);
  });

  it("clips row zaps and blasts at the left and right walls without wrapping onto adjacent rows", () => {
    const wall = wallFrom(
      ["ooooooooo", "ooooooooo", "ooooooooo"],
      WALL_LEGEND,
      { lowestRow: 3 },
    );

    expect({
      leftRow: zapReaches(wall, 11, cellAt(wall, 0, 4), "row", 2),
      rightRow: zapReaches(wall, 11, cellAt(wall, 8, 4), "row", 2),
      leftBlast: zapReaches(wall, 11, cellAt(wall, 0, 4), "blast", 1),
      rightBlast: zapReaches(wall, 11, cellAt(wall, 8, 4), "blast", 1),
    }).toEqual({
      leftRow: [cellAt(wall, 1, 4), cellAt(wall, 2, 4)],
      rightRow: [cellAt(wall, 6, 4), cellAt(wall, 7, 4)],
      leftBlast: [
        cellAt(wall, 0, 3),
        cellAt(wall, 1, 3),
        cellAt(wall, 1, 4),
        cellAt(wall, 0, 5),
        cellAt(wall, 1, 5),
      ],
      rightBlast: [
        cellAt(wall, 7, 3),
        cellAt(wall, 8, 3),
        cellAt(wall, 7, 4),
        cellAt(wall, 7, 5),
        cellAt(wall, 8, 5),
      ],
    });
  });
});
