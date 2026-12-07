import { mixColors } from "../color";
import {
  type Area,
  type DrawCommand,
  type Point,
  circle,
  placed,
  pointAt,
  ring,
  stroke,
} from "../shapes";
import { BLACK, EIGHTH, WHITE, requireSquare, widthIn } from "./square_mark";

/** Says what a bumper is drawn in: the ticks kicking out of it, its disc, and the ring cut out of the disc. */
export interface BumperInks {
  readonly ticks: number;
  readonly disc: number;
  readonly ring: number;
}

/** The way a bumper's tick toward its square's bottom right kicks out from its middle unless a game gives another: toward the corner. */
const CORNER_WAY: Point = { x: EIGHTH, y: EIGHTH };

/** How far from its square's middle each tick runs, from and to, and how wide it is, as shares of the square. */
const TICK = { from: 0.435, to: 0.495, width: 0.05 } as const;

/** A bumper's disc: where its middle lies, a little above its square's, and its radius, as shares of its square. */
const DISC = { across: 0.5, down: 0.485, radius: 0.37 } as const;

/** How far below its disc its shadow lies, as a share of its square. */
const DISC_DROP = 0.035;

/** How much black a bumper's shadow takes over its disc's color. */
const DISC_SHADE = 0.28;

/** The ring cut out of a bumper's disc: its radius, the middle of its band, and how wide it is, as shares of its square. */
const DISC_RING = { radius: 0.24, width: 0.075 } as const;

/** The cap in a bumper's middle: its radius, as a share of its square, and how much white it takes over its disc's color. */
const DISC_CAP = { radius: 0.105, light: 0.52 } as const;

/**
 * Returns a bumper drawn about the middle of a square: four ticks kicking
 * out, round at their ends, from the bottom right clockwise, then its disc
 * on a shadow darker, a ring cut out of it, and a cap lighter in its middle.
 *
 * @param tickWay The way the tick toward the bottom right kicks out from
 *   the middle, a point a unit from the origin, which the other three
 *   mirror: toward the corner unless given.
 * @throws {RangeError} for an area that isn't square.
 */
export function bumperMark(
  square: Area,
  inks: BumperInks,
  pixelRatio: number,
  tickWay: Point = CORNER_WAY,
): readonly DrawCommand[] {
  requireSquare(square);
  const tick = {
    color: inks.ticks,
    width: widthIn(square, TICK.width, pixelRatio),
  };
  const ways = [
    tickWay,
    { x: -tickWay.x, y: tickWay.y },
    { x: -tickWay.x, y: -tickWay.y },
    { x: tickWay.x, y: -tickWay.y },
  ];
  const middle = pointAt(square, 0.5, 0.5);
  const disc = pointAt(square, DISC.across, DISC.down);
  const radius = DISC.radius * square.width;
  return [
    ...ways.flatMap((way) =>
      stroke(
        [TICK.from, TICK.to].flatMap((reach) =>
          placed([way], reach * square.width, middle),
        ),
        tick,
      ),
    ),
    circle({ x: disc.x, y: disc.y + DISC_DROP * square.height }, radius, {
      color: mixColors(BLACK, inks.disc, DISC_SHADE),
    }),
    circle(disc, radius, { color: inks.disc }),
    ring(disc, DISC_RING.radius * square.width, {
      color: inks.ring,
      width: widthIn(square, DISC_RING.width, pixelRatio),
    }),
    circle(disc, DISC_CAP.radius * square.width, {
      color: mixColors(WHITE, inks.disc, DISC_CAP.light),
    }),
  ];
}
