// A plated brick: a tough brick on the orange tile with a steel plate over
// each face it is plated on, a bar standing on a gap of the field, with two
// rivets and a row of teeth pointing out, and its pips moved to the middle
// of what the plates leave showing. A brick stacks one frame of its plates
// and pips, for its plating and its hits left, over the orange tile.
//
// Every plate keeps inside the tile's body, as every brick's marks do here:
// its gap is the body past the plate's inner edge, cut across the body's
// corners, and its teeth point out of the flat of its face between those
// cuts, which are bare unless the face beside is plated too.

import { FLOORWARD, LEFT, RIGHT } from "@fz/brick-wall/rules/grid";
import { cellFrame, detailed } from "@fz/brick-wall/view/art";
import { TINT } from "@fz/brick-wall/view/inks";
import { itemAt } from "@fz/core/records";
import { type PlateGeometry, plateCommands } from "@fz/phaser/bricks";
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
import { CUT_TILE, tileBody } from "./brick";

/** Names a face a plate covers, by the quarter turns its plate is drawn turned from the one toward the floor, clockwise. */
type Face = "floorward" | "left" | "right";

/** How many quarter turns clockwise each face's plate is drawn from the floorward one's, at the cell's bottom. */
const TURNS: Readonly<Record<Face, number>> = {
  floorward: 0,
  left: 1,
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
const PLATING_ART = {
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
} as const satisfies Readonly<Record<Plating, PlatingArt>>;

/**
 * A plate toward the floor, as shares of its cell: how deep its gap reaches
 * into the tile, up from the cell's bottom; where its bar's edges lie, to
 * and from, up from the foot of the tile's body, its ends as near the
 * body's sides as the cuts across its corners let them; and how round its
 * corners are.
 */
const BAR = {
  gap: 0.265,
  to: 0.195,
  from: 0.095,
  corner: 0.03,
} as const;

/**
 * Its teeth, pointing out of its bar across the flat of its face between
 * the body's cut corners: how many, and how many under 30 CSS pixels a
 * unit, where half as many show; how far each is cut back from its share of
 * the span on each side; and how far up their feet stand from the bar's
 * foot, in the bar, and their tips from the body's foot, inside it, as
 * shares of the cell.
 */
const TEETH = {
  count: 6,
  fewer: 3,
  gap: 0.012,
  foot: 0.01,
  tip: 0.01,
} as const;

/** Its two rivets, across its cell, in the middle of its bar, and their radius, as shares of the cell. */
const RIVETS = { across: [0.16, 0.84], radius: 0.03 } as const;

/**
 * Returns the bottom-face plate geometry in a cell at a scale: its gap's
 * inner edge, its bar on whole pixels, its teeth (half as many where a scale
 * isn't detailed), and its rivets where it is.
 */
function plateGeometry(cell: Area, scale: ArtScale): PlateGeometry {
  const side = cell.width;
  const body = tileBody(cell);
  const cut = CUT_TILE.cut * side;
  const foot = body.y + body.height;
  const inner = gapEdge(cell, BAR.gap);
  const barFoot = foot - Math.round(BAR.from * side);
  const barTop = Math.min(
    barFoot,
    Math.max(inner + 1, foot - Math.round(BAR.to * side)),
  );
  // Its bar's bottom corners keep on the body's side of the cuts across its
  // corners, which reach as far in from its sides as they rise past its
  // foot.
  const inset = Math.max(0, Math.ceil(cut - (foot - barFoot)));
  const showDetail = detailed(scale);
  return {
    slab: CUT_TILE,
    inner,
    bar: {
      x: body.x + inset,
      y: barTop,
      width: body.width - 2 * inset,
      height: barFoot - barTop,
    },
    corner: BAR.corner * side,
    teeth: {
      from: body.x + cut,
      span: body.width - 2 * cut,
      count: showDetail ? TEETH.count : TEETH.fewer,
      gap: TEETH.gap * side,
      foot: barFoot - TEETH.foot * side,
      tip: foot - TEETH.tip * side,
    },
    ...(showDetail
      ? {
          rivets: {
            centers: RIVETS.across.map((across) => ({
              x: cell.x + across * side,
              y: (barTop + barFoot) / 2,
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
  const bottom = cell.y + cell.width;
  const reach = gapEdge(cell, BAR.gap);
  const geometry = plateGeometry(cell, scale);
  const inks = {
    gap: palette.field,
    bar: palette.steel,
    rivet: palette.mark,
  };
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
      FRAMES.tile(TINT.orange),
      FRAMES.plated(plating, hits),
    ]),
  );

/**
 * How a plated brick is drawn: the orange tile, under a frame of its plates
 * and its pips for its plating and its hits left. It shows no cracks.
 *
 * It finds no layers for faces no level plates, or for more hits left than
 * 3, throwing a `RangeError`.
 */
export const PLATED_ART = {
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
} as const satisfies KindArt;
