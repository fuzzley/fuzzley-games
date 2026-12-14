// What falls once rows clear: every group of fuzzballs cut loose falls as one
// as far as it can, nearest the floor first, and full rows go on clearing
// until none is left; or, after a shake, the rows above move down whole. As a
// shake begins, every fuzzball tumbles straight down its column.
// Each fuzzball keeps its cell, and so its id (C18), as it falls.

import { indexOf, neighborsOf, rowsOf, squareOf } from "@fz/core/grid";
import { itemAt } from "@fz/core/records";
import { fullRows } from "./pile";
import {
  COLUMNS,
  type Cell,
  type Fall,
  type Placed,
  ROWS,
  TRAY_GRID,
  type Tray,
  cellAt,
  cellOn,
  placeAt,
} from "./tray";

/** The places that touch each place of the tray, as `neighborsOf()` lists them, found once for every search. */
const NEIGHBORS: readonly (readonly number[])[] = Array.from(
  { length: COLUMNS * ROWS },
  (_, place) => neighborsOf(place, TRAY_GRID),
);

/** Describes one round of rows clearing at once, and what fell after. */
export interface Round {
  /** The rows that cleared, top first. */
  readonly rows: readonly number[];
  /** Each fuzzball of those rows, as it stood. */
  readonly cleared: readonly Placed[];
  /** What fell once the rows had cleared, each group that fell together, in the order they fell. */
  readonly falls: readonly Fall[];
}

/**
 * Returns the groups of fuzzballs that touch side to side or top to bottom:
 * from the floor up and from the left wall, by where each group's first
 * fuzzball lies, and each group's fuzzballs in the order a search from its
 * first finds them, as the sketch's does.
 */
export function groups(tray: Tray): readonly (readonly Placed[])[] {
  const seen = new Set<number>();
  const found: Placed[][] = [];
  for (let y = ROWS - 1; y >= 0; y--) {
    for (let x = 0; x < COLUMNS; x++) {
      const place = indexOf({ x, y }, COLUMNS);
      const cell = itemAt(tray, place);
      if (cell !== null && !seen.has(place)) {
        seen.add(place);
        found.push(groupFrom(tray, { at: { x, y }, cell }, seen));
      }
    }
  }
  return found;
}

/**
 * Lets every group that nothing holds up fall as one, until all are at
 * rest, and returns what fell, in the order it fell.
 *
 * Fuzzballs cling to the ones they touch, so a group keeps its shape as it
 * falls. The groups nearest the floor go first, and once one has fallen
 * the groups are found again, since it may now hold another up.
 */
export function looseFall(tray: (Cell | null)[]): readonly Fall[] {
  const falls: Fall[] = [];
  for (;;) {
    const lowestFirst = groups(tray)
      .map((group) => ({ group, lowest: lowestOf(group) }))
      .sort((a, b) => b.lowest - a.lowest)
      .map(({ group }) => group);
    const fall = firstFall(tray, lowestFirst);
    if (fall === null) {
      return falls;
    }
    falls.push(fall);
  }
}

/**
 * Moves every row above cleared rows down by how many cleared rows lie
 * under it, as a shake's rows clear, and returns what fell, a group to a
 * row, from the floor up.
 *
 * @param rows The cleared rows, already empty.
 * @throws {RangeError} for a row off the tray, which no play reaches.
 */
export function rowFall(
  tray: (Cell | null)[],
  rows: readonly number[],
): readonly Fall[] {
  const offTray = rows.find(
    (row) => !Number.isInteger(row) || row < 0 || row >= ROWS,
  );
  if (offTray !== undefined) {
    throw new RangeError(`Row ${String(offTray)} is off the tray.`);
  }
  const lines = rowsOf(TRAY_GRID);
  const falls: Fall[] = [];
  for (let y = ROWS - 1; y >= 0; y--) {
    const by = rows.filter((row) => row > y).length;
    const cells = fuzzballsIn(tray, itemAt(lines, y));
    if (by > 0 && !rows.includes(y) && cells.length > 0) {
      falls.push({ cells, by });
    }
  }
  const kept = lines
    .filter((_, y) => !rows.includes(y))
    .map((line) => line.map((place) => itemAt(tray, place)));
  lines.forEach((line, y) => {
    const from = kept.length - (ROWS - y);
    line.forEach((place, x) => {
      tray[place] = from >= 0 ? itemAt(itemAt(kept, from), x) : null;
    });
  });
  return falls;
}

/**
 * Lets every fuzzball fall straight down its column as far as it can, as a
 * shake tumbles them, and returns each that fell, one to a fall, column by
 * column from the left wall and each from the floor up.
 */
export function tumble(tray: (Cell | null)[]): readonly Fall[] {
  const falls: Fall[] = [];
  for (let x = 0; x < COLUMNS; x++) {
    let floor = ROWS - 1;
    for (let y = ROWS - 1; y >= 0; y--) {
      const at = { x, y };
      const cell = cellAt(tray, at);
      if (cell !== null) {
        if (floor !== y) {
          falls.push({ cells: [{ at, cell }], by: floor - y });
          placeAt(tray, { x, y: floor }, cell);
          placeAt(tray, at, null);
        }
        floor -= 1;
      }
    }
  }
  return falls;
}

/**
 * Clears every full row, lets what is cut loose fall, and goes again until
 * no row is full, and returns each round.
 */
export function clearFull(tray: (Cell | null)[]): readonly Round[] {
  const rounds: Round[] = [];
  for (let rows = fullRows(tray); rows.length > 0; rows = fullRows(tray)) {
    const cleared = clearRows(tray, rows);
    rounds.push({ rows, cleared, falls: looseFall(tray) });
  }
  return rounds;
}

/** Takes the fuzzballs of some rows off the tray, and returns each as it stood, the rows in the order given. */
export function clearRows(
  tray: (Cell | null)[],
  rows: readonly number[],
): readonly Placed[] {
  const lines = rowsOf(TRAY_GRID);
  return rows.flatMap((y) => {
    const line = itemAt(lines, y);
    const cleared = fuzzballsIn(tray, line);
    for (const place of line) {
      tray[place] = null;
    }
    return cleared;
  });
}

/** Returns the fuzzballs on some of the tray's places, each with its square, in the places' order. */
function fuzzballsIn(tray: Tray, places: readonly number[]): Placed[] {
  return places.flatMap((place) => {
    const cell = itemAt(tray, place);
    return cell === null ? [] : [{ at: squareOf(place, COLUMNS), cell }];
  });
}

/** Returns the group a fuzzball belongs to, searching from it, marking each fuzzball it finds as seen. */
function groupFrom(tray: Tray, first: Placed, seen: Set<number>): Placed[] {
  const group: Placed[] = [];
  const stack = [first];
  for (let found = stack.pop(); found !== undefined; found = stack.pop()) {
    group.push(found);
    for (const place of itemAt(NEIGHBORS, indexOf(found.at, COLUMNS))) {
      const cell = itemAt(tray, place);
      if (cell !== null && !seen.has(place)) {
        seen.add(place);
        stack.push({ at: squareOf(place, COLUMNS), cell });
      }
    }
  }
  return group;
}

/** Returns the lowest row a group reaches. */
function lowestOf(group: readonly Placed[]): number {
  let lowest = Number.NEGATIVE_INFINITY;
  for (const { at } of group) {
    if (at.y > lowest) lowest = at.y;
  }
  return lowest;
}

/** Lets the first group that can fall fall as far as it can, and returns its fall, or null where none can. */
function firstFall(
  tray: (Cell | null)[],
  groupsInTurn: readonly (readonly Placed[])[],
): Fall | null {
  for (const group of groupsInTurn) {
    const by = dropGroup(tray, group);
    if (by > 0) {
      return { cells: group, by };
    }
  }
  return null;
}

/** Moves a group as far down as it can go, held by nothing but itself, and returns how many rows it fell. */
function dropGroup(tray: (Cell | null)[], group: readonly Placed[]): number {
  for (const { at } of group) {
    placeAt(tray, at, null);
  }
  let by = 0;
  while (hasRoomBelow(tray, group, by + 1)) by += 1;
  for (const { at, cell } of group) {
    placeAt(tray, { x: at.x, y: at.y + by }, cell);
  }
  return by;
}

/** Returns whether every fuzzball of a group has room so many rows below where it stands, on the tray and in an empty square. */
function hasRoomBelow(
  tray: Tray,
  group: readonly Placed[],
  down: number,
): boolean {
  for (const { at } of group) {
    const y = at.y + down;
    if (y >= ROWS || cellOn(tray, at.x, y) !== null) return false;
  }
  return true;
}
