import {
  type Area,
  type DrawCommand,
  type FillStyle,
  type Point,
  circle,
  diamond,
  pointAt,
  polygon,
  ring,
  stroke,
  turned,
} from "../shapes";
import { EIGHTH, requireSquare, widthIn } from "./square_mark";

/** A badge that tells one pair of portals from the other, in shape and not in color alone. */
export type PortalBadge = "dot" | "diamond";

/** Says what a portal is drawn in: its dark middle, its ring, its arms and its badge's mark, and the disc its badge sits on. */
export interface PortalInks {
  readonly middle: number;
  readonly ring: number;
  readonly glyph: number;
  readonly disc: number;
}

/** A portal's dark middle's radius, as a share of its square. */
const PORTAL_MIDDLE = 0.33;

/** A portal's ring: its radius, the middle of its band, and how wide its band is, as shares of its square. */
const PORTAL_RING = { radius: 0.36, width: 0.1 } as const;

/**
 * A portal's arms, each spiralling out from where it starts, in degrees
 * clockwise from the right: how far from the middle each runs, from and to,
 * as shares of its square; how far round it turns as it does, in degrees;
 * how many points it is drawn through; and how wide it is, as a share of its
 * square.
 */
const PORTAL_ARMS = {
  starts: [0, 120, 240],
  from: 0.075,
  to: 0.27,
  turn: 215,
  points: 15,
  width: 0.044,
} as const;

/**
 * A portal's badge, on its ring up and to the right of its middle: its
 * disc's radius; a dot's radius; how far a diamond's points reach from its
 * middle; and how wide its band is round the hole cut in it, as shares of
 * its square.
 */
const PORTAL_BADGE = {
  disc: 0.145,
  dot: 0.084,
  diamond: 0.13,
  band: 0.035,
} as const;

/** Says where a badge's mark is drawn and in what: about its middle in a square at a pixel ratio, in a glyph's color, on its disc's. */
interface BadgeDrawing {
  readonly middle: Point;
  readonly square: Area;
  readonly pixelRatio: number;
  readonly glyph: FillStyle;
  readonly disc: FillStyle;
}

/**
 * Each badge's mark: a solid dot; or a hollow diamond, a band a CSS pixel
 * wide at least round a hole of the disc's color, its points reaching past
 * the dot's edge, so at the least units the two differ in shape, and
 * within the disc.
 */
const BADGE_MARKS: Readonly<
  Record<PortalBadge, (drawing: BadgeDrawing) => readonly DrawCommand[]>
> = {
  dot: ({ middle, square, glyph }) => [
    circle(middle, PORTAL_BADGE.dot * square.width, glyph),
  ],
  diamond: ({ middle, square, pixelRatio, glyph, disc }) => {
    const reach = PORTAL_BADGE.diamond * square.width;
    const band = widthIn(square, PORTAL_BADGE.band, pixelRatio);
    // A diamond's sides lie its reach over √2 from its middle, so a band
    // as wide takes √2 times as much off its reach.
    return [
      polygon(diamond(middle, reach), glyph),
      polygon(diamond(middle, Math.max(0, reach - Math.SQRT2 * band)), disc),
    ];
  },
};

/** Returns a portal's arm about its middle in a square, from where it starts, as points out along it. */
function armOf(middle: Point, start: number, side: number): readonly Point[] {
  return Array.from({ length: PORTAL_ARMS.points }, (_, i) => {
    const along = i / (PORTAL_ARMS.points - 1);
    const reach =
      (PORTAL_ARMS.from + (PORTAL_ARMS.to - PORTAL_ARMS.from) * along) * side;
    const way = turned({ x: reach, y: 0 }, start + PORTAL_ARMS.turn * along);
    return { x: middle.x + way.x, y: middle.y + way.y };
  });
}

/**
 * Returns a portal drawn about the middle of a square: its dark middle,
 * three arms spiralling out of it, round at their ends and bends, a thick
 * ring round it, and on the ring, up and to the right, a disc with its
 * pair's badge on it.
 *
 * @throws {RangeError} for an area that isn't square.
 */
export function portalMark(
  square: Area,
  badge: PortalBadge,
  inks: PortalInks,
  pixelRatio: number,
): readonly DrawCommand[] {
  requireSquare(square);
  const middle = pointAt(square, 0.5, 0.5);
  const arm = {
    color: inks.glyph,
    width: widthIn(square, PORTAL_ARMS.width, pixelRatio),
  };
  const onRing = {
    x: middle.x + EIGHTH * PORTAL_RING.radius * square.width,
    y: middle.y - EIGHTH * PORTAL_RING.radius * square.height,
  };
  const disc = { color: inks.disc };
  return [
    circle(middle, PORTAL_MIDDLE * square.width, { color: inks.middle }),
    ...PORTAL_ARMS.starts.flatMap((start) =>
      stroke(armOf(middle, start, square.width), arm),
    ),
    ring(middle, PORTAL_RING.radius * square.width, {
      color: inks.ring,
      width: widthIn(square, PORTAL_RING.width, pixelRatio),
    }),
    circle(onRing, PORTAL_BADGE.disc * square.width, disc),
    ...BADGE_MARKS[badge]({
      middle: onRing,
      square,
      pixelRatio,
      glyph: { color: inks.glyph },
      disc,
    }),
  ];
}
