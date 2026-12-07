import {
  BRICK_SLAB,
  slabBody,
  slabFace,
  slabRadius,
  topCap,
} from "@fz/phaser/bricks";
import {
  type Area,
  type ArtScale,
  type DrawCommand,
  type Point,
  arcPoints,
  circle,
  dashes,
  ellipsePoints,
  polygon,
  stroke,
} from "@fz/phaser/shapes";
import type { BricksPalette } from "../../colors/palette";
import {
  type BrickArt,
  type KitPoint,
  drawBrick,
  kitLength,
  kitPoint,
  kitWidth,
  nameAt,
  tinted,
} from "./kit";

/** A hidden ghost's round dashes along its body's edge: each dash's length, the gap between and its width. */
const GHOST_DASH = { length: 16, gap: 12, width: 4 } as const;

/** Describes an eye, an ellipse about its middle, as far across and down as given. */
interface Eye {
  readonly middle: KitPoint;
  readonly across: number;
  readonly down: number;
}

/** A hidden ghost's faint eyes. */
const FAINT_EYES: readonly Eye[] = [
  { middle: [86, 44], across: 6, down: 9 },
  { middle: [114, 44], across: 6, down: 9 },
];

/** A shown ghost's eyes. */
const GHOST_EYES: readonly Eye[] = [
  { middle: [84, 42], across: 8, down: 12 },
  { middle: [116, 42], across: 8, down: 12 },
];

/** A shown ghost's hem: how far down its scallops' middles lie, and how many there are, side by side across its body. */
const GHOST_HEM = { foot: 72, scallops: 6 } as const;

/** How much narrower than its share of the body each scallop of a ghost's hem is, so they part a little. */
const SCALLOP_GAP = 1;

const GHOST_FRAMES = tinted("ghost");
const SHOWN_GHOST_FRAMES = tinted("ghost-shown");

/** Returns the eyes of a ghost, each an ellipse in a color. */
function eyes(
  cell: Area,
  each: readonly Eye[],
  color: number,
): readonly DrawCommand[] {
  return each.map(({ middle, across, down }) =>
    polygon(
      ellipsePoints(
        kitPoint(cell, middle),
        kitLength(cell, across),
        kitLength(cell, down),
      ),
      { color },
    ),
  );
}

/**
 * Returns a hidden ghost: round dashes along its body's edge above its lip,
 * their outer edge on it, a dash in each corner and the rest along each
 * side, and two faint eyes, all in its faded tint.
 */
function hiddenGhost(
  cell: Area,
  color: number,
  scale: ArtScale,
): readonly DrawCommand[] {
  const style = { color, width: kitWidth(scale, GHOST_DASH.width) };
  const half = style.width / 2;
  const face = slabFace(cell, BRICK_SLAB);
  const edge = {
    left: face.x + half,
    top: face.y + half,
    right: face.x + face.width - half,
    bottom: face.y + face.height - half,
  };
  const radius = Math.max(0, slabRadius(cell, BRICK_SLAB) - half);
  const dash = kitLength(cell, GHOST_DASH.length);
  const gap = kitLength(cell, GHOST_DASH.gap);
  // Each corner's middle, a radius in from its two sides, and the angle
  // halfway round its arc, clockwise from the right.
  const corners = [
    { x: edge.left + radius, y: edge.top + radius, angle: 1.25 * Math.PI },
    { x: edge.right - radius, y: edge.top + radius, angle: 1.75 * Math.PI },
    { x: edge.right - radius, y: edge.bottom - radius, angle: 0.25 * Math.PI },
    { x: edge.left + radius, y: edge.bottom - radius, angle: 0.75 * Math.PI },
  ];
  const turn = radius > 0 ? Math.min(Math.PI / 2, dash / radius) / 2 : 0;
  const sides: readonly (readonly [Point, Point])[] = [
    [
      { x: edge.left + radius, y: edge.top },
      { x: edge.right - radius, y: edge.top },
    ],
    [
      { x: edge.right, y: edge.top + radius },
      { x: edge.right, y: edge.bottom - radius },
    ],
    [
      { x: edge.right - radius, y: edge.bottom },
      { x: edge.left + radius, y: edge.bottom },
    ],
    [
      { x: edge.left, y: edge.bottom - radius },
      { x: edge.left, y: edge.top + radius },
    ],
  ];
  return [
    ...corners.flatMap(({ angle, ...middle }) =>
      stroke(arcPoints(middle, radius, angle - turn, angle + turn), style),
    ),
    ...sides.flatMap(([from, to]) =>
      dashes(from, to, dash, gap).flatMap((each) =>
        stroke([each.from, each.to], style),
      ),
    ),
    ...eyes(cell, FAINT_EYES, color),
  ];
}

/** Returns a shown ghost: its body over its top, round its corners, down to a hem of scallops side by side, and its eyes cut out of it. */
function shownGhost(
  cell: Area,
  color: number,
  palette: BricksPalette,
): readonly DrawCommand[] {
  const body = slabBody(cell, BRICK_SLAB);
  const foot = cell.y + kitLength(cell, GHOST_HEM.foot);
  const step = body.width / GHOST_HEM.scallops;
  const radius = Math.max(0, step / 2 - kitLength(cell, SCALLOP_GAP) / 2);
  return [
    polygon(topCap(cell, BRICK_SLAB, foot), { color }),
    ...Array.from({ length: GHOST_HEM.scallops }, (_, i) =>
      circle({ x: body.x + step * (i + 0.5), y: foot }, radius, { color }),
    ),
    ...eyes(cell, GHOST_EYES, palette.mark),
  ];
}

/** How a ghost brick is drawn: dashed outline and faint eyes while hidden, scalloped body once shown. */
export const GHOST_ART: BrickArt = {
  frameOf: (brick) =>
    nameAt(brick.shown ? SHOWN_GHOST_FRAMES : GHOST_FRAMES, brick.tint),
  frames: (palette, scale) => [
    ...palette.ghostTints.hidden.map((tint, i) =>
      drawBrick(nameAt(GHOST_FRAMES, i), scale, (cell) =>
        hiddenGhost(cell, tint, scale),
      ),
    ),
    ...palette.ghostTints.shown.map((tint, i) =>
      drawBrick(nameAt(SHOWN_GHOST_FRAMES, i), scale, (cell) =>
        shownGhost(cell, tint, palette),
      ),
    ),
  ],
};
