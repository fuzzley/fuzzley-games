import type { Square } from "@fz/core/grid";

/** Returns fuzzballs' squares in a box so many squares across as rows from the top, `#` for a fuzzball and `.` for none. */
export function boxPictureOf(
  cells: readonly Square[],
  box: number,
): readonly string[] {
  return Array.from({ length: box }, (_, y) =>
    Array.from({ length: box }, (_, x) =>
      cells.some((cell) => cell.x === x && cell.y === y) ? "#" : ".",
    ).join(""),
  );
}
