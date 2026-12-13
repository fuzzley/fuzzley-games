// The squares of a grid, as a game's board lays them out. A square is known
// by its column, x, from the left, and its row, y, from the top, or by its
// index, y * width + x, in one flat list of the grid's squares.

/** Describes a square by its column, x, from the left, and its row, y, from the top. */
export interface Square {
  readonly x: number;
  readonly y: number;
}

/** Describes a grid's size: how many squares it is across and down. */
export interface GridSize {
  readonly width: number;
  readonly height: number;
}

/**
 * The steps to a square's neighbors, in the order {@link neighborsOf} gives
 * them: right, left, down and up. A game's rules may take what lies beside a
 * square in this order, so it never changes.
 */
const STEPS: readonly Square[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
];

/** Describes a grid size's lines: its rows, from the top, and its columns, from the left. */
interface Lines {
  readonly rows: readonly (readonly number[])[];
  readonly columns: readonly (readonly number[])[];
}

/**
 * Each grid size's lines, by its width and height, worked out the first
 * time a grid of that size asks: a game may ask for them at every step of a
 * move.
 */
const LINES = new Map<string, Lines>();

/** Returns a square's index on a grid so many squares wide. */
export function indexOf({ x, y }: Square, width: number): number {
  return y * width + x;
}

/** Returns the square at an index of a grid so many squares wide. */
export function squareOf(index: number, width: number): Square {
  const x = index % width;
  return { x, y: (index - x) / width };
}

/** Returns the squares that touch a square and are on its grid, right, left, down and up. */
export function neighborsOf(square: number, grid: GridSize): readonly number[] {
  const { x, y } = squareOf(square, grid.width);
  return STEPS.flatMap((step) => {
    const beside = { x: x + step.x, y: y + step.y };
    return isOnGrid(beside, grid) ? [indexOf(beside, grid.width)] : [];
  });
}

/** Returns the squares of each row of a grid, from the top, each row's from the left. */
export function rowsOf(size: GridSize): readonly (readonly number[])[] {
  return linesOf(size).rows;
}

/** Returns the squares of each column of a grid, from the left, each column's from the top. */
export function columnsOf(size: GridSize): readonly (readonly number[])[] {
  return linesOf(size).columns;
}

/** Returns a grid size's lines, kept from the first time a grid of that size asked. */
function linesOf({ width, height }: GridSize): Lines {
  const key = `${String(width)} ${String(height)}`;
  const kept = LINES.get(key);
  if (kept !== undefined) {
    return kept;
  }
  const lines = {
    rows: Array.from({ length: height }, (_, y) =>
      Array.from({ length: width }, (_, x) => indexOf({ x, y }, width)),
    ),
    columns: Array.from({ length: width }, (_, x) =>
      Array.from({ length: height }, (_, y) => indexOf({ x, y }, width)),
    ),
  };
  LINES.set(key, lines);
  return lines;
}

/** Returns whether a square, by its column and row, is on a grid. */
export function isOnGrid(
  { x, y }: Square,
  { width, height }: GridSize,
): boolean {
  return x >= 0 && x < width && y >= 0 && y < height;
}
