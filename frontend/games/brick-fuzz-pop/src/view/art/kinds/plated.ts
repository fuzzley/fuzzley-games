// A plated brick: a tough brick in orange with a steel plate over each face it
// armors, a bar standing on a gap of the field, with two rivets and a row of
// teeth pointing out, and its pips moved to the middle of what the plates leave
// showing. A brick stacks one frame of its plates and pips, for its plating
// and its hits left, over the orange tile. A plate's gap stays on the tile,
// round its corners, so the grid's dots and the flourishes under the wall show
// past it while its steel stands out of the tile.

import { CEILINGWARD, FLOORWARD, LEFT, RIGHT } from "@fz/brick-wall/rules/grid";
import { cellFrame, detailed } from "@fz/brick-wall/view/art";
import { TINT } from "@fz/brick-wall/view/inks";
import { itemAt } from "@fz/core/records";
import {
  type PlateGeometry,
  TILE_SLAB,
  plateCommands,
} from "@fz/phaser/bricks";
import {
  type Area,
  type ArtScale,
  type DrawCommand,
  diePips,
  gapEdge,
  pointAt,
} from "@fz/phaser/shapes";
import type { WallPalette } from "../../colors/palette";
import type { KindArt } from "../art";
import {
  FRAMES,
  type FrameName,
  PLATED_HITS,
  PLATINGS,
  type Plating,
} from "../frames";
import { tileFrame } from "./brick";

/** The tint of the tile under a plated brick's plates, which is its body in every palette. */
export const PLATED_TINT = TINT.orange;

/** Names a face a plate covers, by the quarter turns its plate is drawn turned from the one toward the floor, clockwise. */
type Face = "floorward" | "left" | "ceilingward" | "right";

/** How many quarter turns clockwise each face's plate is drawn from the floorward one's, at the cell's bottom. */
const TURNS: Readonly<Record<Face, number>> = {
  floorward: 0,
  left: 1,
  ceilingward: 2,
  right: 3,
};

/**
 * Describes how a plating is drawn: the faces it plates, as a brick's
 * `plates` holds them; its plates, in the order drawn; and its pips,
 * where the plates leave them room, their middle, how far apart they are
 * and how large each is, as shares of the cell.
 */
interface PlatingArt {
  readonly faces: number;
  readonly plates: readonly Face[];
  readonly pips: {
    readonly across: number;
    readonly down: number;
    readonly step: number;
    readonly radius: number;
  };
}

/** How each plating is drawn: the sides' plates before the floorward one, which lies over their ends. */
const PLATING_ART: Readonly<Record<Plating, PlatingArt>> = {
  floorward: {
    faces: FLOORWARD,
    plates: ["floorward"],
    pips: { across: 0.5, down: 0.415, step: 0.19, radius: 0.066 },
  },
  "floorward-sides": {
    faces: FLOORWARD | LEFT | RIGHT,
    plates: ["left", "right", "floorward"],
    pips: { across: 0.5, down: 0.415, step: 0.145, radius: 0.06 },
  },
  ceilingward: {
    faces: CEILINGWARD,
    plates: ["ceilingward"],
    pips: { across: 0.5, down: 0.57, step: 0.19, radius: 0.066 },
  },
};

/**
 * A plate toward the floor, as shares of its cell up from its bottom edge:
 * how deep its gap reaches into the tile; how far in from the cell's sides
 * its bar's ends lie, and where its edges lie, from and to; and how round
 * its corners are.
 */
const BAR = {
  gap: 0.265,
  inset: 0.02,
  from: 0.09,
  to: 0.23,
  corner: 0.04,
} as const;

/**
 * Its teeth, pointing out of its bar: how many, and how many under 30 CSS
 * pixels a unit, where half as many show; across what of the cell, from and
 * to; how far apart each is from the next; and where each stands in its bar
 * and where it points to, up from the cell's bottom, as shares of the cell.
 */
const TEETH = {
  count: 6,
  fewer: 3,
  from: 0.09,
  to: 0.91,
  gap: 0.012,
  base: 0.1,
  tip: 0.006,
} as const;

/** Its two rivets, across its cell and up from its bottom, and their radius, as shares of the cell. */
const RIVETS = { across: [0.14, 0.86], up: 0.16, radius: 0.032 } as const;

/** Returns a floorward plate's geometry in `cell` at `scale`, before turning and clipping. */
function plateGeometry(cell: Area, scale: ArtScale): PlateGeometry {
  const side = cell.width;
  const bottom = cell.y + side;
  const inner = gapEdge(cell, BAR.gap);
  const inset = Math.round(BAR.inset * side);
  const barFoot = bottom - Math.round(BAR.from * side);
  const barTop = Math.min(
    barFoot,
    Math.max(inner + 1, bottom - Math.round(BAR.to * side)),
  );
  const toothFoot = barFoot - (TEETH.base - BAR.from) * side;
  const showDetail = detailed(scale);
  return {
    slab: TILE_SLAB,
    inner,
    bar: {
      x: cell.x + inset,
      y: barTop,
      width: side - 2 * inset,
      height: barFoot - barTop,
    },
    corner: BAR.corner * side,
    teeth: {
      from: cell.x + TEETH.from * side,
      span: (TEETH.to - TEETH.from) * side,
      count: showDetail ? TEETH.count : TEETH.fewer,
      gap: TEETH.gap * side,
      foot: toothFoot,
      tip: bottom - TEETH.tip * side,
    },
    ...(showDetail
      ? {
          rivets: {
            centers: RIVETS.across.map((across) => ({
              x: cell.x + across * side,
              y: bottom - RIVETS.up * side,
            })),
            radius: RIVETS.radius * side,
          },
        }
      : {}),
  };
}

/**
 * Returns a plated brick's plates and pips drawn in its cell for a plating
 * and its hits left: its pips cut out in the marks' color while it has two
 * hits left or more, then each plate, a side's reaching only to the
 * floorward plate's gap, which is drawn over its end.
 */
function platedCommands(
  cell: Area,
  plating: Plating,
  hits: number,
  palette: WallPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  const { plates, pips } = PLATING_ART[plating];
  const { face: gap, glyph: bar } = palette.kinds.plated;
  const bottom = cell.y + cell.width;
  const reach = plates.includes("floorward") ? gapEdge(cell, BAR.gap) : bottom;
  const geometry = plateGeometry(cell, scale);
  const inks = { gap, bar, rivet: gap };
  return [
    ...(hits > 1
      ? diePips(
          hits,
          pointAt(cell, pips.across, pips.down),
          pips.step * cell.width,
          pips.radius * cell.width,
          { color: palette.mark },
        )
      : []),
    ...plates.flatMap((face) =>
      plateCommands(
        cell,
        geometry,
        TURNS[face],
        face === "floorward" ? bottom : reach,
        inks,
      ),
    ),
  ];
}

/** Each plating's faces, in the order of {@link PLATINGS}. */
const FACES: readonly number[] = PLATINGS.map(
  (plating) => PLATING_ART[plating].faces,
);

/** A plated brick's layers, by its plating, then its hits left from 1: the orange tile, under its plates and pips. Made once, so finding a brick's makes nothing. */
const PLATED_LAYERS: readonly (readonly (readonly FrameName[])[])[] =
  PLATINGS.map((plating) =>
    PLATED_HITS.map((hits) => [
      tileFrame(PLATED_TINT),
      FRAMES.plated(plating, hits),
    ]),
  );

/**
 * How a plated brick is drawn: the orange tile, under a frame of its plates
 * and its pips for its plating and its hits left. It shows no cracks, as
 * the shell and moss show none.
 *
 * It finds no layers for faces no level plates, or for more hits left than
 * 3, throwing a `RangeError`.
 */
export const PLATED_ART: KindArt = {
  layersOf: ({ plates, hits }) =>
    itemAt(itemAt(PLATED_LAYERS, FACES.indexOf(plates)), hits - 1),
  frames: (palette, scale) =>
    PLATINGS.flatMap((plating) =>
      PLATED_HITS.map((hits) =>
        cellFrame(FRAMES.plated(plating, hits), scale, (cell) =>
          platedCommands(cell, plating, hits, palette, scale),
        ),
      ),
    ),
};
