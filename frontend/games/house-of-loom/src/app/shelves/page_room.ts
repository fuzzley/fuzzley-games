// The room a page of the shelf has, worked out from the room the page gives
// its tiles: as many columns as keep each tile at most 100 CSS px across,
// and no taller than the room, and at least as many as the page lays out,
// and as many rows of those tiles as fit, up to 4: 4 by 1 on the design's
// phone, 3 by 4 at its desk.

import type { PageRoom } from "../../view/tiles/pages";

/** The gap between 2 tiles, in CSS px, as `<app-shelves>` lays them out (`--fz-space-2`). */
export const TILE_GAP = 8;

/** The most a tile is across, in CSS px, as the design's desk has them. */
export const MOST_TILE = 100;

/** The least a tile is across, in CSS px, where a short room asks it smaller and the page asks no more: a finger's tap. */
export const LEAST_TILE = 44;

/** The most rows of tiles a page has, as the design's desk has. */
export const MOST_ROWS = 4;

/**
 * Returns the room a page has for tiles laid in an area so many CSS px
 * wide and tall: the fewest columns that keep each tile at most
 * {@link MOST_TILE} across and no taller than the area, though never under
 * `leastTile`, and `least` at the fewest, as a page under the stage sizes
 * its rows for 4; and the rows of those square tiles that fit, 1 at least
 * and {@link MOST_ROWS} at most.
 */
export function pageRoomOf(
  width: number,
  height: number,
  least = 1,
  leastTile = LEAST_TILE,
): PageRoom {
  // A pixel to spare, for a layout's rounding.
  const tallest = Math.max(leastTile, Math.min(MOST_TILE, height + 1));
  const columnsFor = (tile: number): number =>
    (width + TILE_GAP) / (tile + TILE_GAP);
  const columns = Math.max(
    least,
    Math.min(
      Math.ceil(columnsFor(tallest)),
      Math.max(1, Math.floor(columnsFor(leastTile))),
    ),
  );
  const tile = (width - (columns - 1) * TILE_GAP) / columns;
  const fit = Math.floor((height + TILE_GAP + 1) / (tile + TILE_GAP));
  return { columns, rows: Math.min(MOST_ROWS, Math.max(1, fit)) };
}
