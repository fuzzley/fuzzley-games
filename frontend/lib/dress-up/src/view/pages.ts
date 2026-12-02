// A shelf's things laid out a page at a time, in the room a page has: so
// many columns of tiles and so many rows, which the shell hands in as its
// layout allows, such as 4 by 2 on a phone and 3 by 4 at desk size.

/** Describes the room a page of a shelf has: so many columns of tiles, and so many rows. */
export interface PageRoom {
  readonly columns: number;
  readonly rows: number;
}

/** Describes one page of a shelf: its things, row by row, and the place of its first among the shelf's. */
export interface ShelfPage<T> {
  readonly rows: readonly (readonly T[])[];
  readonly first: number;
}

/** A shelf's pages, in order: one at least, though it holds nothing. */
export type ShelfPages<T> = readonly [ShelfPage<T>, ...ShelfPage<T>[]];

/** Returns how many things a page holds: as many as its columns and rows have room for. */
export function thingsPerPage({ columns, rows }: PageRoom): number {
  if (
    !Number.isInteger(columns) ||
    !Number.isInteger(rows) ||
    columns < 1 ||
    rows < 1
  ) {
    throw new RangeError(
      `A page holds whole rows and columns, at least 1 of each, not ${String(columns)} by ${String(rows)}.`,
    );
  }
  return columns * rows;
}

/**
 * Returns a shelf's things laid out a page at a time, in their order, each
 * page's rows filled in turn and the last page's left short: one page,
 * though it holds nothing, for a shelf with nothing on it.
 */
export function pagesOf<T>(
  things: readonly T[],
  room: PageRoom,
): ShelfPages<T> {
  const each = thingsPerPage(room);
  const pageAt = (page: number): ShelfPage<T> => {
    const first = page * each;
    const onPage = things.slice(first, first + each);
    const rows = Array.from(
      { length: Math.ceil(onPage.length / room.columns) },
      (_, row) => onPage.slice(row * room.columns, (row + 1) * room.columns),
    );
    return { rows, first };
  };
  const after = Math.ceil(things.length / each) - 1;
  return [
    pageAt(0),
    ...Array.from({ length: Math.max(0, after) }, (_, page) =>
      pageAt(page + 1),
    ),
  ];
}

/**
 * Returns the page that shows the thing at a place on the shelf: the last
 * page where the shelf ends before it, and the first for a place before
 * the shelf's start.
 */
export function pageShowing<T>(
  pages: ShelfPages<T>,
  place: number,
): ShelfPage<T> {
  return pages.filter((page) => page.first <= place).at(-1) ?? pages[0];
}
