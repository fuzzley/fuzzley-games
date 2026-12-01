// Dust on a square, one layer or two: a well of its own, paler than the
// square's, which it covers, and specks over it, more and larger on thick
// dust, which tell it from a clean square where its shade alone would not.
// Some lie over its middle, as the design draws them, and the rest round
// its edge, past what the fuzzball on the square covers, so they show
// round it.

import { createRandom } from "@fz/core/random";
import {
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  type Point,
  centered,
  circle,
} from "@fz/phaser/shapes";
import type { BoardPalette } from "../../colors/palette";
import { SQUARE, inPixels } from "../design_square";
import { DUSTY, type Dusty, FRAMES } from "../frame_names";
import { wellOf, withinWell } from "../well";

/** Says how a part of a layer of dust is specked: how many specks, how much larger than the least a speck may be, in the design's units, and the seed they are scattered from, so they fall the same every time. */
export interface Specks {
  readonly count: number;
  readonly larger: number;
  readonly seed: number;
}

/** Says how a layer of dust is specked: over its middle, and round its edge. */
interface Specked {
  readonly middle: Specks;
  readonly edge: Specks;
}

/** How each count of layers of dust is specked. */
const SPECKS = {
  1: {
    middle: { count: 7, larger: 2, seed: 78 },
    edge: { count: 6, larger: 2, seed: 80 },
  },
  2: {
    middle: { count: 13, larger: 3.2, seed: 79 },
    edge: { count: 10, larger: 3.2, seed: 81 },
  },
} as const satisfies Readonly<Record<Dusty, Specked>>;

/** How far across the middle of a well its middle's specks are scattered, in the design's units. */
const SCATTER = 74;

/**
 * How far from a square's middle a plain fuzzball's coat reaches, in the
 * design's units, past which every speck round the edge lies whole, though
 * a long strand, as pink's ears and amber's knot have, may cross one.
 */
const COVERED = 42;

/** How many draws a speck round the edge may take, at most, to land where it lies whole. */
const MOST_DRAWS_A_SPECK = 1000;

/** How far in from the well's edge every speck round it lies whole, in the design's units. */
const EDGE_MARGIN = 1;

/** The radius of the least speck, in the design's units. */
const LEAST_SPECK = 2.2;

/** Returns the specks over a well's middle in a color, on the design's square about its middle. */
function middleSpecksOf(
  { count, larger, seed }: Specks,
  color: number,
): readonly DrawCommand[] {
  const random = createRandom(seed);
  return Array.from({ length: count }, () => {
    const x = (random() - 0.5) * SCATTER;
    const y = (random() - 0.5) * SCATTER;
    return circle({ x, y }, LEAST_SPECK + random() * larger, { color });
  });
}

/**
 * Returns specks round a well's edge in a color, on the design's square
 * about its middle: each drawn where it lies whole past a distance from the
 * middle, in the design's units, and inside the well, throwing away the
 * draws that would not.
 *
 * @throws {RangeError} where a speck finds no room in its draws, as it
 *   would with none left past the distance.
 */
export function edgeSpecksOf(
  { count, larger, seed }: Specks,
  covered: number,
  color: number,
): readonly DrawCommand[] {
  const random = createRandom(seed);
  const specks: DrawCommand[] = [];
  let draws = 0;
  while (specks.length < count) {
    draws += 1;
    if (draws > MOST_DRAWS_A_SPECK) {
      throw new RangeError(
        `A speck round dust's edge found no room in ${String(MOST_DRAWS_A_SPECK)} draws.`,
      );
    }
    const at: Point = {
      x: (random() - 0.5) * SQUARE,
      y: (random() - 0.5) * SQUARE,
    };
    const radius = LEAST_SPECK + random() * larger;
    if (
      Math.hypot(at.x, at.y) - radius >= covered &&
      withinWell(at, radius + EDGE_MARGIN)
    ) {
      specks.push(circle(at, radius, { color }));
      draws = 0;
    }
  }
  return specks;
}

/** Returns a square's dust at each count of layers, in a palette at a scale, each drawn about its square's middle over its well. */
export function dustFrames(
  palette: BoardPalette,
  scale: ArtScale,
): readonly ArtFrame[] {
  return DUSTY.map((layers) => {
    const { middle, edge } = SPECKS[layers];
    return centered(
      FRAMES.dust(layers),
      inPixels(
        [
          wellOf(palette.dust[layers]),
          ...middleSpecksOf(middle, palette.specks),
          ...edgeSpecksOf(edge, COVERED, palette.specks),
        ],
        scale,
      ),
    );
  });
}
