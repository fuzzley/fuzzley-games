// Shared pips and cracks for a wall game's multi-hit bricks: a die's pips for
// hits left (2 to 6) and a crack from an edge of the tile for each hit taken
// (1 to 5), each cut out in the palette's mark color.

import {
  type Area,
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  type LineStyle,
  type Point,
  bandAlong,
  diePips,
  polygon,
  widthOf,
  within,
} from "@fz/phaser/shapes";
import { cellFrame, detailed } from "./art";
import type { WallPalette } from "./palette";

/** The pip counts a die shows on a multi-hit brick (a brick with 1 hit left shows none). */
export const PIPS = [2, 3, 4, 5, 6] as const;

/** A count of pips shown on a multi-hit brick. */
export type Pips = (typeof PIPS)[number];

/** The crack counts a multi-hit brick gathers, one per hit taken. */
export const CRACKS = [1, 2, 3, 4, 5] as const;

/** A count of cracks gathered by a multi-hit brick. */
export type Cracks = (typeof CRACKS)[number];

/** Where a die's middle pip sits in its cell, how far apart its pips are, and each pip's radius, as shares of the cell. */
export const DIE = {
  across: 0.5,
  down: 0.48,
  step: 0.2,
  radius: 0.066,
} as const;

/** How wide a crack is, in field units. */
export const CRACK_WIDTH = 0.032;

/** The way along a tile's top or bottom edge, which a crack from it is cut along. */
const ACROSS: Point = { x: 1, y: 0 };

/** The way along a tile's left or right edge, which a crack from it is cut along. */
const DOWN: Point = { x: 0, y: 1 };

/** Says how a crack runs: in from a straight edge of its tile. */
export interface Crack {
  /** The way along the edge it starts on, which its first end is cut along. */
  readonly edge: Point;
  /** Its zigzag, as shares of its tile's body, from a point on that edge. */
  readonly path: readonly (readonly [number, number])[];
}

/**
 * Each crack a brick gathers, one per hit taken, in order: a zigzag in from a
 * straight edge of its tile, each clear of every pip a die shows and of corner
 * cuts. None starts on the bottom edge, so none crosses the tile's darker lip,
 * where marks lack contrast in dark blue palettes.
 */
export const CRACK_PATHS = [
  {
    edge: ACROSS,
    path: [
      [0.41, 0],
      [0.47, 0.09],
      [0.39, 0.16],
      [0.46, 0.28],
    ],
  },
  {
    edge: DOWN,
    path: [
      [1, 0.59],
      [0.9, 0.54],
      [0.86, 0.63],
      [0.81, 0.59],
    ],
  },
  {
    edge: DOWN,
    path: [
      [0, 0.39],
      [0.09, 0.43],
      [0.14, 0.35],
      [0.2, 0.37],
    ],
  },
  {
    edge: DOWN,
    path: [
      [0, 0.62],
      [0.08, 0.58],
      [0.12, 0.66],
      [0.16, 0.63],
    ],
  },
  {
    edge: ACROSS,
    path: [
      [0.8, 0],
      [0.75, 0.07],
      [0.84, 0.11],
      [0.83, 0.17],
    ],
  },
] as const satisfies readonly Crack[];

/** Names the pips and cracks frames a game puts into its atlas. */
export interface ToughFrameNames {
  readonly pips: (count: Pips) => string;
  readonly cracks: (count: Cracks) => string;
}

/** Returns a die's face of pips, cut out in `color`, a little above the middle of `cell`. */
export function pipsCommands(
  cell: Area,
  pips: number,
  color: number,
): readonly DrawCommand[] {
  return diePips(
    pips,
    {
      x: cell.x + DIE.across * cell.width,
      y: cell.y + DIE.down * cell.height,
    },
    DIE.step * cell.width,
    DIE.radius * cell.width,
    { color },
  );
}

/**
 * Returns the first `cracks` cracks of a tile's `body`, cut out in `style`:
 * each a band whose corners are mitred, inner end cut square, and outer end
 * cut along the tile's edge so nothing paints outside the tile.
 *
 * @throws {RangeError} for a crack count outside `0` to `CRACK_PATHS.length`.
 */
export function cracksCommands(
  body: Area,
  cracks: number,
  style: LineStyle,
): readonly DrawCommand[] {
  if (!Number.isInteger(cracks) || cracks < 0 || cracks > CRACK_PATHS.length) {
    throw new RangeError(
      `Expected 0 to ${String(CRACK_PATHS.length)} cracks, got ${String(cracks)}.`,
    );
  }
  return CRACK_PATHS.slice(0, cracks).map(({ edge, path }) =>
    polygon(bandAlong(within(body, path), style.width, edge), style),
  );
}

/**
 * Returns the pips (2 to 6) and cracks (1 to 5) frames for a wall game's
 * multi-hit bricks in `palette` at `scale`, placing cracks within `bodyOf(cell)`
 * and omitting cracks below the `detailed(scale)` threshold.
 */
export function toughFrames(
  palette: Pick<WallPalette, "mark">,
  scale: ArtScale,
  bodyOf: (cell: Area) => Area,
  names: ToughFrameNames,
): readonly ArtFrame[] {
  const crack: LineStyle = {
    color: palette.mark,
    width: widthOf(CRACK_WIDTH, scale),
  };
  return [
    ...PIPS.map((pips) =>
      cellFrame(names.pips(pips), scale, (cell) =>
        pipsCommands(cell, pips, palette.mark),
      ),
    ),
    ...CRACKS.map((cracks) =>
      cellFrame(names.cracks(cracks), scale, (cell) =>
        detailed(scale) ? cracksCommands(bodyOf(cell), cracks, crack) : [],
      ),
    ),
  ];
}
