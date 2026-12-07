import { BRICK_SLAB, slabFace } from "@fz/phaser/bricks";
import {
  type Area,
  type ArtScale,
  type DrawCommand,
  type Point,
  circle,
  polygon,
  rect,
} from "@fz/phaser/shapes";
import type { BricksPalette } from "../../colors/palette";
import {
  type BrickArt,
  type KitPoint,
  kitLength,
  kitPoint,
  kitWidth,
  untintedArt,
} from "./kit";

/** A triangle's three corners. */
type Triangle<T> = readonly [T, T, T];

/** A gift's ribbon down its middle, from the body's top to its lip: from where across and how wide. */
const RIBBON = { x: 89, width: 22 } as const;

/** A gift's bow: its knot's middle and radius, and how wide the line is that outlines it and its loops. */
const BOW = { knot: [100, 22], radius: 8, line: 3 } as const;

/** Each loop of a gift's bow, from its knot, to the right. */
const LOOP: Triangle<KitPoint> = [
  [100, 22],
  [134, 6],
  [140, 30],
];

/** Returns how far apart two points are. */
function distance(from: Point, to: Point): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}

/**
 * Returns a triangle with each side moved in by a distance, toward the
 * middle of the circle inside it, to that middle at the most.
 */
function shrunk([a, b, c]: Triangle<Point>, by: number): Triangle<Point> {
  // The circle inside a triangle has its middle at the corners, each
  // weighted by the side across from it, and its radius twice the
  // triangle's area over its sides.
  const across = { a: distance(b, c), b: distance(c, a), c: distance(a, b) };
  const around = across.a + across.b + across.c;
  const area =
    Math.abs((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) / 2;
  const middle = {
    x: (a.x * across.a + b.x * across.b + c.x * across.c) / around,
    y: (a.y * across.a + b.y * across.b + c.y * across.c) / around,
  };
  const kept = Math.max(0, 1 - (by * around) / (2 * area));
  const toward = ({ x, y }: Point): Point => ({
    x: middle.x + (x - middle.x) * kept,
    y: middle.y + (y - middle.y) * kept,
  });
  return [toward(a), toward(b), toward(c)];
}

/** Returns a gift brick's marks: a ribbon down its middle, and a bow of two loops and a knot, each outlined inside its edge in the marks' color. */
function giftMarks(
  cell: Area,
  palette: BricksPalette,
  scale: ArtScale,
): readonly DrawCommand[] {
  const ribbon = { color: palette.kindInks.ribbon };
  const mark = { color: palette.mark };
  const line = kitWidth(scale, BOW.line);
  const face = slabFace(cell, BRICK_SLAB);
  const left = Math.round(kitLength(cell, RIBBON.x));
  const right = Math.round(kitLength(cell, RIBBON.x + RIBBON.width));
  const knot = kitPoint(cell, BOW.knot);
  const radius = kitLength(cell, BOW.radius);
  const loops = [1, -1].map((side): Triangle<Point> => {
    const at = ([x, y]: KitPoint): Point =>
      kitPoint(cell, [BOW.knot[0] + side * (x - BOW.knot[0]), y]);
    return [at(LOOP[0]), at(LOOP[1]), at(LOOP[2])];
  });
  return [
    rect(
      { x: cell.x + left, y: face.y, width: right - left, height: face.height },
      ribbon,
    ),
    ...loops.flatMap((loop) => [
      polygon(loop, mark),
      polygon(shrunk(loop, line), ribbon),
    ]),
    circle(knot, radius, mark),
    circle(knot, radius - line, ribbon),
  ];
}

/** How a gift brick is drawn: its slab with a parcel ribbon and bow. */
export const GIFT_ART: BrickArt = untintedArt("gift", giftMarks);
