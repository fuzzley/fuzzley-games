import {
  columnsOf,
  indexOf,
  isOnGrid,
  neighborsOf,
  rowsOf,
  squareOf,
} from "./grid";

/** A grid 3 squares wide and 2 high, its squares 0 to 5. */
const GRID = { width: 3, height: 2 };

describe("indexOf", () => {
  it("counts a square's index along each row in turn, from the top", () => {
    expect(indexOf({ x: 2, y: 1 }, GRID.width)).toBe(5);
  });
});

describe("squareOf", () => {
  it("finds the column and row of an index", () => {
    expect(squareOf(4, GRID.width)).toEqual({ x: 1, y: 1 });
  });

  it.each([0, 1, 2, 3, 4, 5])(
    "hands back the square indexOf() numbered %i",
    (index) => {
      expect(indexOf(squareOf(index, GRID.width), GRID.width)).toBe(index);
    },
  );
});

describe("neighborsOf", () => {
  it("visits a square's neighbors right, left, down and up", () => {
    expect(neighborsOf(4, { width: 3, height: 3 })).toEqual([5, 3, 7, 1]);
  });

  it("leaves out the sides a corner has no square on", () => {
    expect(neighborsOf(5, GRID)).toEqual([4, 2]);
  });
});

describe("rowsOf", () => {
  it("lists each row from the top, each from the left", () => {
    expect(rowsOf(GRID)).toEqual([
      [0, 1, 2],
      [3, 4, 5],
    ]);
  });

  it("hands every grid of a size the same rows", () => {
    expect(rowsOf({ width: 4, height: 2 })).toBe(
      rowsOf({ width: 4, height: 2 }),
    );
  });

  it("keeps apart sizes whose digits run alike", () => {
    rowsOf({ width: 1, height: 23 });

    expect(rowsOf({ width: 12, height: 3 })).toHaveLength(3);
  });
});

describe("columnsOf", () => {
  it("lists each column from the left, each from the top", () => {
    expect(columnsOf(GRID)).toEqual([
      [0, 3],
      [1, 4],
      [2, 5],
    ]);
  });
});

describe("isOnGrid", () => {
  it.each([
    { x: 0, y: 0 },
    { x: 2, y: 1 },
  ])("finds %j on the grid", (square) => {
    expect(isOnGrid(square, GRID)).toBe(true);
  });

  it.each([
    { x: -1, y: 0 },
    { x: 3, y: 0 },
    { x: 0, y: -1 },
    { x: 0, y: 2 },
  ])("finds %j off it", (square) => {
    expect(isOnGrid(square, GRID)).toBe(false);
  });
});
