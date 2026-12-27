// The square the six kinds of fuzzball are drawn on, 100 units across, a
// fuzzball's body a disc 58 of them across about its middle; where a point
// lies on it by its angle and distance from a middle, as a kind's fur is
// laid out; and the coat of short fur most kinds wear, each strand a curve
// from inside the body out to its tip, drawn round at its ends. A game sets
// a drawing on the square in its own square, in device pixels, by
// `onSquare()`.

import {
  type ArtScale,
  type DrawCommand,
  ORIGIN,
  type Point,
  circle,
  quadraticPoints,
  scaledBy,
  stroke,
} from "../shapes";

/** How many units across the square the kinds are drawn on is. */
export const KIND_SQUARE = 100;

/** A kind's body's radius, in its square's units: a disc 58% of the square across. */
export const KIND_BODY = 29;

/**
 * Returns a drawing on the kinds' square in a frame's device pixels, at a
 * scale whose unit is a game's own square, of which the kinds' square fills
 * `fill`, 1 for the whole of it.
 */
export function onSquare(
  commands: readonly DrawCommand[],
  scale: ArtScale,
  fill: number,
): readonly DrawCommand[] {
  const by = (scale.unit * fill) / KIND_SQUARE;
  return commands.map((command) => scaledBy(command, by));
}

/** Returns the point at an angle, in radians clockwise from the right, and a distance from the middle. */
export function polar(angle: number, radius: number): Point {
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
}

/** Says how a kind of fuzzball is drawn, on its square, about its body's middle. */
export interface KindArt {
  /** Where its body's middle sits from its square's middle, so the whole of it, fur and all, looks centered there. */
  readonly seat: Point;
  /**
   * Returns its fur in an ink, which lies behind its body, standing `lift`
   * of the way from at rest, 0, to on end, 1.
   *
   * A lift past 1 stands it past on end, spread wider still the higher it is.
   */
  readonly fur: (ink: number, lift: number) => readonly DrawCommand[];
}

/**
 * Returns a kind's body in an ink, its fur at a lift, about its body's
 * middle: its fur, then its body over it.
 *
 * It isn't seated in its square: a game shifts it by the art's `seat`, or,
 * where it scales it or lays a rim about it first, by a seat of its own.
 */
export function kindBody(
  { fur }: KindArt,
  ink: number,
  lift: number,
): readonly DrawCommand[] {
  return [...fur(ink, lift), circle(ORIGIN, KIND_BODY, { color: ink })];
}

/** How wide a strand of a coat is, in the square's units. */
export const STRAND_WIDTH = KIND_BODY * 0.27;

/** How far out a coat's strands grow from, in the square's units: a little inside the body's edge, so no gap shows at their roots. */
const ROOT = KIND_BODY * 0.78;

/** How much further a coat's tips reach with its fur on end, as a share of their reach at rest. */
const RISE = 0.22;

/**
 * Returns the points of a strand of fur, a curve from inside the body out
 * to its tip, from a radius at an angle, in radians clockwise from the
 * right, to a radius, its tip carried round by `bend` radians.
 */
export function strand(
  angle: number,
  from: number,
  to: number,
  bend: number,
): readonly Point[] {
  const root = polar(angle, from);
  return [
    root,
    ...quadraticPoints(
      root,
      polar(angle + bend * 0.35, (from + to) / 2),
      polar(angle + bend, to),
    ),
  ];
}

/** Returns strands of fur in an ink, each a width wide and round at its ends. */
export function strokes(
  strands: readonly (readonly Point[])[],
  ink: number,
  width: number,
): readonly DrawCommand[] {
  return strands.flatMap((points) => stroke(points, { color: ink, width }));
}

/**
 * Starts a sequence of numbers from 0 up to 1 at a seed, the same sequence
 * for the same seed, as `@fz/core/random`'s `createRandom()` does, which a
 * game hands in.
 */
export type SeededRandom = (seed: number) => () => number;

/** Says how a coat of short fur grows: its strands, their reach and bend, and where round the body it grows. */
export interface Coat {
  readonly count: number;
  /** How far its tips reach, in the body's radii. */
  readonly reach: number;
  /** How much its tips' reach varies, in the body's radii. */
  readonly vary: number;
  /** How far round each tip is carried, in radians, at rest; on end, none. */
  readonly bend: number;
  /** The seed its strands' angles and reach are drawn from, so it is drawn the same every time. */
  readonly seed: number;
  /** Where round the body it grows, in radians clockwise from the right, its first strand at `from` and its last at `to`; all the way round without. */
  readonly arc?: { readonly from: number; readonly to: number };
}

/**
 * Returns a coat's strands, standing `lift` of the way from at rest, 0, to
 * on end, 1: each strand's angle a little off even, its reach a little off
 * the coat's, longer and straighter the further it stands, each drawn from
 * a seeded random started at the coat's seed.
 *
 * Past 1 a strand is longer still, its tip carried round the other way.
 */
export function coat(
  { count, reach, vary, bend, seed, arc }: Coat,
  lift: number,
  seeded: SeededRandom,
): readonly (readonly Point[])[] {
  const random = seeded(seed);
  const from = arc?.from ?? 0;
  const span = arc ? arc.to - arc.from : 2 * Math.PI;
  return Array.from({ length: count }, (_, i) => {
    const step = arc ? i / (count - 1) : i / count;
    const angle = from + span * step + (random() - 0.5) * (span / count) * 0.5;
    const tip =
      KIND_BODY * (reach + (random() - 0.5) * vary) * (1 + lift * RISE);
    return strand(angle, ROOT, tip, bend * (1 - lift));
  });
}
