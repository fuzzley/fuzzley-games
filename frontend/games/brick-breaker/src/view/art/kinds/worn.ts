import {
  BRICK_SLAB,
  plateTeeth,
  rivets,
  showsDetail,
  slabBody,
  slabRadius,
} from "@fz/phaser/bricks";
import {
  type Area,
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  pipRow,
  polygon,
  rect,
  roundRect,
} from "@fz/phaser/shapes";
import { BRICK_KINDS, type BrickKindId } from "../../../rules/catalog/bricks";
import { BRICK_WIDTH } from "../../../rules/tuning";
import type { BricksPalette } from "../../colors/palette";
import {
  type BrickArt,
  type BrickLook,
  KIT,
  type KitPoint,
  crackOf,
  dotRadius,
  drawBrick,
  kitLength,
  kitPoint,
  kitWidth,
  nameAt,
  slab,
  tinted,
} from "./kit";

/** A tough brick's row of pips: the middle of the row, how far apart, and each pip's radius. */
const PIPS = { middle: [100, 48.5], step: 30, radius: 9 } as const;

/** Each crack a tough brick shows for a hit it took, a zigzag in from an edge, clear of its pips. */
const CRACKS: readonly (readonly KitPoint[])[] = [
  [
    [30, 3],
    [37, 17],
    [27, 27],
    [36, 41],
  ],
  [
    [172, 88],
    [164, 73],
    [175, 62],
    [166, 50],
  ],
  [
    [150, 3],
    [144, 15],
    [153, 24],
  ],
];

/** A plated brick's row of pips: the middle of the row, and each pip's radius, as far apart as a tough brick's. */
const PLATED_PIPS = { middle: [100, 38], radius: 8.5 } as const;

/**
 * A plated brick's plate along its foot: its edge, a little wider than the
 * slab, how round its corners are, and how tall the shine along its top is.
 */
const PLATE = {
  x: 2,
  y: 66,
  width: 196,
  height: 22,
  radius: 6,
  shine: 7,
} as const;

/**
 * How far above a plate the brick is cut away in the marks' color, down to
 * its foot, so the steel, which keeps no contrast with a brick's tint,
 * stands apart from every tint; the kit draws the plate on the brick.
 */
const PLATE_SEAM = 3;

/** A plate's rivets, near each end: across the brick and down it, and their radius. */
const PLATE_RIVETS = { across: [22, 178], down: 79, radius: 4.4 } as const;

/** The teeth a plate points down, which turn a ball from below: from where across, over how wide, how many, and where their feet, under the plate, and their tips lie. */
const PLATE_TEETH = {
  from: 12,
  span: 176,
  count: 9,
  foot: 86,
  tip: 97,
} as const;

/** The kinds drawn in a tint that wear as they take hits, a pip for each left and a crack for each taken. */
type WornKind = Extract<BrickKindId, "tough" | "plated">;

/** Describes how a brick that wears stands: the hits it takes whole, and those it has left. */
interface WornLook {
  readonly whole: number;
  readonly hits: number;
}

/** Says how a kind that wears is drawn: every way a level lays one can stand, and its frames for each, in each tint. */
interface WornArt {
  readonly kind: WornKind;
  readonly looks: readonly WornLook[];
  readonly frames: ReadonlyMap<number, readonly string[]>;
}

/** Returns the number a brick that wears keeps its frames under, for how it stands. */
function wornKey(kind: WornKind, whole: number, hits: number): number {
  return whole * (BRICK_KINDS[kind].mostHits + 1) + hits;
}

/** Returns every way a brick of a kind that wears can stand, with a hit or more left, and its frames, in each tint, for each and for no other. */
function wornArt(kind: WornKind): WornArt {
  const { hits, mostHits } = BRICK_KINDS[kind];
  const looks = Array.from(
    { length: mostHits - hits + 1 },
    (_, i) => hits + i,
  ).flatMap((whole) =>
    Array.from({ length: whole }, (_, i) => ({ whole, hits: i + 1 })),
  );
  return {
    kind,
    looks,
    frames: new Map(
      looks.map(({ whole, hits: left }) => [
        wornKey(kind, whole, left),
        tinted(`${kind}-${String(whole)}-${String(left)}`),
      ]),
    ),
  };
}

const TOUGH = wornArt("tough");
const PLATED = wornArt("plated");

/** Returns the name of the frame a brick that wears shows, as it stands; it throws for one no level can lay. */
function wornFrame(art: WornArt, brick: BrickLook): string {
  return nameAt(
    art.frames.get(wornKey(art.kind, brick.whole, brick.hits)),
    brick.tint,
  );
}

/** Returns every frame a kind that wears shows, its slab in each of a tough brick's tints, under its marks for how it stands. */
function wornFrames(
  art: WornArt,
  palette: BricksPalette,
  scale: ArtScale,
  marks: (
    cell: Area,
    look: WornLook,
    palette: BricksPalette,
    scale: ArtScale,
  ) => readonly DrawCommand[],
): readonly ArtFrame[] {
  return art.looks.flatMap((look) => {
    const names = art.frames.get(wornKey(art.kind, look.whole, look.hits));
    return palette.toughTints.map((tint, i) =>
      drawBrick(nameAt(names, i), scale, (cell) => [
        ...slab(cell, tint),
        ...marks(cell, look, palette, scale),
      ]),
    );
  });
}

/** Returns a crack for each hit a brick that wears has taken, where it is drawn large enough. */
function cracksOf(
  cell: Area,
  look: WornLook,
  palette: BricksPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  return showsDetail(scale, BRICK_WIDTH)
    ? CRACKS.slice(0, look.whole - look.hits).map((crack) =>
        crackOf(cell, crack, palette, scale),
      )
    : [];
}

/** Returns a tough brick's pips, one for each hit it has left, and a crack for each it took, where it is drawn large enough. */
function toughMarks(
  cell: Area,
  look: WornLook,
  palette: BricksPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  return [
    ...pipRow(
      look.hits,
      kitPoint(cell, PIPS.middle),
      kitLength(cell, PIPS.step),
      dotRadius(cell, scale, PIPS.radius),
      { color: palette.mark },
    ),
    ...cracksOf(cell, look, palette, scale),
  ];
}

/** Returns a plated brick's plate in its cell, its top and its foot on whole pixels. */
function plateArea(cell: Area): Area {
  const top = Math.round(kitLength(cell, PLATE.y));
  return {
    x: cell.x + kitLength(cell, PLATE.x),
    y: cell.y + top,
    width: kitLength(cell, PLATE.width),
    height: Math.round(kitLength(cell, PLATE.y + PLATE.height)) - top,
  };
}

/**
 * Returns what a plated brick cuts away for its plate, in the marks' color:
 * its body from a line across it down to its foot, square at the top and
 * round at the foot's corners, as the slab is.
 */
function plateCut(
  cell: Area,
  top: number,
  palette: BricksPalette,
): readonly DrawCommand[] {
  const body = slabBody(cell, BRICK_SLAB);
  const radius = slabRadius(cell, BRICK_SLAB);
  const foot = body.y + body.height;
  const style = { color: palette.mark };
  return [
    rect({ ...body, y: top, height: foot - radius - top }, style),
    roundRect(
      { ...body, y: foot - 2 * radius, height: 2 * radius },
      radius,
      style,
    ),
  ];
}

/**
 * Returns a plated brick's marks: a pip for each hit it has left, higher
 * and smaller than a tough brick's, and a crack for each it took, where it
 * is drawn large enough; and its plate along its foot, cut out of the brick
 * in the marks' color from a seam above it down to the brick's foot, with
 * its teeth pointing down into that cut, its shine and its two rivets.
 */
function platedMarks(
  cell: Area,
  look: WornLook,
  palette: BricksPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  const detail = showsDetail(scale, BRICK_WIDTH);
  const plate = plateArea(cell);
  const { plate: steel, plateShine, steelLine } = palette.kindInks;
  return [
    ...pipRow(
      look.hits,
      kitPoint(cell, PLATED_PIPS.middle),
      kitLength(cell, PIPS.step),
      dotRadius(cell, scale, PLATED_PIPS.radius),
      { color: palette.mark },
    ),
    ...cracksOf(cell, look, palette, scale),
    ...plateCut(cell, plate.y - kitWidth(scale, PLATE_SEAM), palette),
    ...plateTeeth({
      from: cell.x + kitLength(cell, PLATE_TEETH.from),
      span: kitLength(cell, PLATE_TEETH.span),
      count: PLATE_TEETH.count,
      gap: 0,
      foot: cell.y + kitLength(cell, PLATE_TEETH.foot),
      tip: cell.y + kitLength(cell, PLATE_TEETH.tip),
    }).map((tooth) => polygon(tooth, { color: steel })),
    roundRect(plate, kitLength(cell, PLATE.radius), { color: steel }),
    ...(detail
      ? [
          roundRect(
            { ...plate, height: Math.round(kitLength(cell, PLATE.shine)) },
            kitLength(cell, PLATE.shine) / 2,
            { color: plateShine },
          ),
          ...rivets(
            cell,
            PLATE_RIVETS.across.map((x) => x / KIT.width),
            [PLATE_RIVETS.down / KIT.height],
            kitLength(cell, PLATE_RIVETS.radius),
            { color: steelLine },
          ),
        ]
      : []),
  ];
}

/** How a tough brick is drawn: its slab with pips for hits left and cracks for hits taken. */
export const TOUGH_ART: BrickArt = {
  frameOf: (brick) => wornFrame(TOUGH, brick),
  frames: (palette, scale) => wornFrames(TOUGH, palette, scale, toughMarks),
};

/** How a plated brick is drawn: its slab with pips, cracks, and a toothed steel plate along its foot. */
export const PLATED_ART: BrickArt = {
  frameOf: (brick) => wornFrame(PLATED, brick),
  frames: (palette, scale) => wornFrames(PLATED, palette, scale, platedMarks),
};
