// A tray drawn as text, for a spec to set a game up on and to read back: a
// row a string, top first, a square a digit for a fuzzball's kind, from 1 in
// `KIND_IDS`' order, or `.` for none, as the design's mocks write boards.

import { itemAt } from "@fz/core/records";
import { KIND_IDS, type KindId } from "../rules/clumps/shapes";
import {
  COLUMNS,
  ROWS,
  type Cell,
  type Tray,
  cellAt,
  emptyTray,
  placeAt,
} from "../rules/tray/tray";

/** What draws an empty square. */
const EMPTY = ".";

/**
 * Returns a tray from rows of digits, top first, the last row the floor's,
 * each fuzzball's id counting up from `firstId` in reading order.
 *
 * @throws {RangeError} for more rows than the tray has, a row not as wide
 *   as the tray, or a square neither a kind's digit nor `.`.
 */
export function trayFrom(
  rows: readonly string[],
  firstId = 1,
): (Cell | null)[] {
  if (rows.length > ROWS) {
    throw new RangeError(
      `A picture of ${String(rows.length)} rows is taller than the tray's ${String(ROWS)}.`,
    );
  }
  const tray = emptyTray();
  let id = firstId;
  rows.forEach((row, place) => {
    if (row.length !== COLUMNS) {
      throw new RangeError(
        `The row "${row}" is not ${String(COLUMNS)} squares across.`,
      );
    }
    const y = ROWS - rows.length + place;
    for (let x = 0; x < COLUMNS; x++) {
      const square = row.charAt(x);
      if (square !== EMPTY) {
        placeAt(tray, { x, y }, { kind: kindOf(square), id });
        id += 1;
      }
    }
  });
  return tray;
}

/**
 * Returns a tray's lowest rows as digits, top first: so many of them, or
 * every row the tray has.
 *
 * @throws {RangeError} for a count of rows that isn't a whole number from 0
 *   to the tray's, or where a fuzzball lies above the rows drawn, so a
 *   picture never leaves one out.
 */
export function pictureOf(tray: Tray, rows = ROWS): readonly string[] {
  if (!Number.isInteger(rows) || rows < 0 || rows > ROWS) {
    throw new RangeError(
      `The tray has no lowest ${String(rows)} rows to draw: it has ${String(ROWS)}.`,
    );
  }
  const picture = Array.from({ length: ROWS }, (_, y) =>
    Array.from({ length: COLUMNS }, (_, x) => {
      const cell = cellAt(tray, { x, y });
      return cell === null ? EMPTY : digitOf(cell.kind);
    }).join(""),
  );
  const left = picture.slice(0, ROWS - rows);
  if (left.some((row) => row !== EMPTY.repeat(COLUMNS))) {
    throw new RangeError(
      `A fuzzball lies above the lowest ${String(rows)} rows: ${left.join(" ")}`,
    );
  }
  return picture.slice(ROWS - rows);
}

/** Returns the digit that draws a kind, from 1 in `KIND_IDS`' order. */
export function digitOf(kind: KindId): string {
  return String(KIND_IDS.indexOf(kind) + 1);
}

/** Returns the kind a digit draws. */
function kindOf(digit: string): KindId {
  const place = Number(digit) - 1;
  if (!/^[1-9]$/.test(digit) || place >= KIND_IDS.length) {
    throw new RangeError(`"${digit}" draws no kind of fuzzball.`);
  }
  return itemAt(KIND_IDS, place);
}
