// The six kinds of fuzzball, each told from the other five by its fur's
// outline alone: blue, round; red, spiky; amber, a plume; green, curly;
// violet, a jellyfish's fringe; and pink, ears. Each is drawn on the kinds'
// square about its body's middle, its fur behind the disc of its body, and
// seated in its square so the whole of it, fur and all, looks centered.

import {
  type DrawCommand,
  ORIGIN,
  type Point,
  circle,
  polygon,
  quadraticPoints,
  stroke,
} from "../shapes";
import {
  type Coat,
  KIND_BODY,
  type KindArt,
  STRAND_WIDTH,
  type SeededRandom,
  coat,
  polar,
  strand,
  strokes,
} from "./kind_art";

/** Every kind of fuzzball. */
export const FUZZBALL_KINDS = [
  "blue",
  "red",
  "amber",
  "green",
  "violet",
  "pink",
] as const satisfies readonly string[];

/** A kind of fuzzball, such as "amber". */
export type FuzzballKind = (typeof FUZZBALL_KINDS)[number];

/** The blue kind's coat, longer than the other kinds' and evenly ringed. */
const BLUE_COAT: Coat = {
  count: 27,
  reach: 1.2,
  vary: 0.14,
  bend: 0.2,
  seed: 11,
};

/** Returns the blue kind's art, a whole coat of nearly even tips, so its outline is a fuzzy disc, seated in the middle of its square. */
function blueArt(seeded: SeededRandom): KindArt {
  return {
    seat: ORIGIN,
    fur: (ink, lift) =>
      strokes(coat(BLUE_COAT, lift, seeded), ink, STRAND_WIDTH),
  };
}

/** How many spikes the red kind has. */
const SPIKES = 12;

/**
 * Says how the red kind's spike is drawn: how far out its root's corners
 * lie, in the body's radii; how far its long tips and its short ones
 * reach, in the body's radii; how much further they reach on end, as a
 * share; how wide its root is, as a share of its room round the body; and
 * the line round it, in the body's radii, that rounds its corners.
 */
const SPIKE = {
  root: 0.9,
  long: 1.5,
  short: 1.26,
  rise: 0.14,
  spread: 0.86,
  rounding: 0.08,
} as const;

/** The red kind's art, straight spikes, long and short in turn and rounded a little at their corners, so its outline is a star, seated in the middle of its square. */
const RED: KindArt = {
  seat: ORIGIN,
  fur: (ink, lift) =>
    Array.from({ length: SPIKES }, (_, i): readonly DrawCommand[] => {
      const angle = (i / SPIKES) * 2 * Math.PI - Math.PI / 2;
      const reach = (i % 2 === 0 ? SPIKE.long : SPIKE.short) * KIND_BODY;
      const half = (Math.PI / SPIKES) * SPIKE.spread;
      const left = polar(angle - half, KIND_BODY * SPIKE.root);
      const corners = [
        left,
        polar(angle, reach * (1 + lift * SPIKE.rise)),
        polar(angle + half, KIND_BODY * SPIKE.root),
      ];
      return [
        polygon(corners, { color: ink }),
        ...stroke([...corners, left], {
          color: ink,
          width: KIND_BODY * SPIKE.rounding,
        }),
      ];
    }).flat(),
};

/** The amber kind's coat, short and nearly even, under its top-knot. */
const AMBER_COAT: Coat = {
  count: 24,
  reach: 1.13,
  vary: 0.08,
  bend: 0.16,
  seed: 23,
};

/** How far out the amber kind's knot's strands grow from, in the body's radii. */
const KNOT_ROOT = 0.7;

/** The amber kind's knot's three strands from its left: how far each is turned from straight up, in radians; how far it reaches, in the body's radii; and how far round its tip curls, in radians. */
const KNOT = [
  { turn: -0.13, reach: 1.5, bend: 0.42 },
  { turn: 0, reach: 1.86, bend: 0.4 },
  { turn: 0.13, reach: 1.62, bend: 0.5 },
] as const;

/** How much wider the amber kind's knot's strands grow on end, as a share. */
const KNOT_THICKENS = 0.1;

/** How wide a strand of the amber kind's knot is at rest, in the square's units. */
const KNOT_WIDTH = KIND_BODY * 0.26;

/** Returns the amber kind's art, a short coat under a top-knot that curls over to its right, so its outline has a plume, seated low in its square to make room for the knot. */
function amberArt(seeded: SeededRandom): KindArt {
  return {
    seat: { x: 0, y: KIND_BODY * 0.24 },
    fur: (ink, lift) => [
      ...strokes(coat(AMBER_COAT, lift, seeded), ink, STRAND_WIDTH),
      ...strokes(
        KNOT.map(({ turn, reach, bend }) =>
          strand(
            -Math.PI / 2 + turn,
            KIND_BODY * KNOT_ROOT,
            KIND_BODY * reach,
            bend,
          ),
        ),
        ink,
        KNOT_WIDTH * (1 + lift * KNOT_THICKENS),
      ),
    ],
  };
}

/** How many curls the green kind has, the first at its top. */
const CURLS = 9;

/**
 * Says how the green kind's curls are drawn, in the body's radii: how far
 * out their middles lie at rest and how much further on end, and their
 * radius at rest and how much it grows on end.
 */
const CURL = { out: 0.88, rise: 0.1, radius: 0.36, swell: 0.03 } as const;

/** The green kind's art, round curls about its body like a sheep's, so its outline is a flower with no strand at all, seated in the middle of its square. */
const GREEN: KindArt = {
  seat: ORIGIN,
  fur: (ink, lift) =>
    Array.from({ length: CURLS }, (_, i) =>
      circle(
        polar(
          (i / CURLS) * 2 * Math.PI - Math.PI / 2,
          KIND_BODY * (CURL.out + lift * CURL.rise),
        ),
        KIND_BODY * (CURL.radius + lift * CURL.swell),
        { color: ink },
      ),
    ),
};

/** The violet kind's coat, over its top half alone, from its left round to its right. */
const VIOLET_COAT: Coat = {
  count: 15,
  reach: 1.13,
  vary: 0.08,
  bend: 0.14,
  seed: 37,
  arc: { from: Math.PI * 0.98, to: Math.PI * 2.02 },
};

/** How many strands the violet kind's fringe has, from its left. */
const FRINGE = 7;

/**
 * Says how the violet kind's fringe hangs, in the body's radii: where its
 * strands' roots lie across, from the left one, and how far apart the
 * outer ones are; how far down the outer roots lie and how much lower the
 * middle ones; how long the outer strands are, how much longer the middle
 * ones, and how much longer each may be by chance; how far they splay
 * apart at rest and how much further on end; and how much they shorten on
 * end, as a share.
 */
const FRINGE_LOOK = {
  left: -0.78,
  across: 1.56,
  down: 0.18,
  sag: 0.42,
  length: 0.74,
  middle: 0.36,
  vary: 0.1,
  splay: 0.34,
  spread: 0.5,
  shrink: 0.12,
} as const;

/** The seed by which each strand of the violet kind's fringe is a little longer or shorter, so it is drawn the same every time. */
const FRINGE_SEED = 41;

/** How wide a strand of the violet kind's fringe is, in the square's units. */
const FRINGE_WIDTH = KIND_BODY * 0.3;

/** Returns the violet kind's fringe's strands, splayed further and a little shorter `lift` of the way to on end, each strand's length drawn from a seeded random. */
function fringe(
  lift: number,
  seeded: SeededRandom,
): readonly (readonly Point[])[] {
  const random = seeded(FRINGE_SEED);
  const look = FRINGE_LOOK;
  return Array.from({ length: FRINGE }, (_, i) => {
    const t = i / (FRINGE - 1);
    const arch = Math.sin(t * Math.PI);
    const root = {
      x: KIND_BODY * (look.left + look.across * t),
      y: KIND_BODY * (look.down + look.sag * arch),
    };
    const length =
      KIND_BODY * (look.length + look.middle * arch + random() * look.vary);
    const splay = (t - 0.5) * KIND_BODY * (look.splay + lift * look.spread);
    return [
      root,
      ...quadraticPoints(
        root,
        { x: root.x + splay * 0.3, y: root.y + length * 0.6 },
        { x: root.x + splay, y: root.y + length * (1 - lift * look.shrink) },
      ),
    ];
  });
}

/** Returns the violet kind's art, a short coat over its top half and a fringe hanging under it, which splays as its fur stands on end, so its outline is a jellyfish's, seated high in its square to make room for the fringe. */
function violetArt(seeded: SeededRandom): KindArt {
  return {
    seat: { x: 0, y: -KIND_BODY * 0.22 },
    fur: (ink, lift) => [
      ...strokes(coat(VIOLET_COAT, lift, seeded), ink, STRAND_WIDTH),
      ...strokes(fringe(lift, seeded), ink, FRINGE_WIDTH),
    ],
  };
}

/** The pink kind's coat, short and nearly even, under its ears. */
const PINK_COAT: Coat = {
  count: 24,
  reach: 1.13,
  vary: 0.08,
  bend: 0.16,
  seed: 53,
};

/** How far either side of straight up each of the pink kind's ears grows, in radians. */
const EAR_SIDE = 0.56;

/** How far out the strands of the pink kind's ears grow from, in the body's radii. */
const EAR_ROOT = 0.7;

/**
 * Each of the pink kind's ears' three strands, a tuft either side of its
 * crown, from the one nearest the crown: how far each is turned out from
 * the ear's middle, in radians; how far it reaches, in the body's radii;
 * and how far round its tip is carried, outward, in radians.
 */
const EAR = [
  { turn: -0.15, reach: 1.46, bend: -0.04 },
  { turn: 0, reach: 1.8, bend: 0.05 },
  { turn: 0.15, reach: 1.52, bend: 0.12 },
] as const;

/** How much wider the strands of the pink kind's ears grow on end, as a share. */
const EAR_THICKENS = 0.1;

/** Returns the pink kind's art, a short coat and a tuft of long strands either side of its crown, so its outline has ears, seated low in its square to make room for them. */
function pinkArt(seeded: SeededRandom): KindArt {
  return {
    seat: { x: 0, y: KIND_BODY * 0.22 },
    fur: (ink, lift) => [
      ...strokes(coat(PINK_COAT, lift, seeded), ink, STRAND_WIDTH),
      ...strokes(
        [-1, 1].flatMap((side) =>
          EAR.map(({ turn, reach, bend }) =>
            strand(
              -Math.PI / 2 + side * (EAR_SIDE + turn),
              KIND_BODY * EAR_ROOT,
              KIND_BODY * reach,
              side * bend,
            ),
          ),
        ),
        ink,
        STRAND_WIDTH * (1 + lift * EAR_THICKENS),
      ),
    ],
  };
}

/**
 * Returns each kind's art, by its id, its coats and fringe drawn from a
 * seeded random a game hands in, such as `@fz/core/random`'s
 * `createRandom()`, so each kind is drawn the same every time.
 */
export function kindArts(
  seeded: SeededRandom,
): Readonly<Record<FuzzballKind, KindArt>> {
  return {
    blue: blueArt(seeded),
    red: RED,
    amber: amberArt(seeded),
    green: GREEN,
    violet: violetArt(seeded),
    pink: pinkArt(seeded),
  };
}
