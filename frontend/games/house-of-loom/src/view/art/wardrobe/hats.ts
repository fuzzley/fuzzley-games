// The 16 hats, docs/archive/fuzz-dress-up/art/wardrobe.mjs's `HATS` ported line
// for line on the kit, with the helpers they are drawn with: a rim lower at the
// front than at the sides, and a band that follows it. Each is drawn in its dye
// in the fuzzball's units, sitting on the top of its head, with the span of the
// fur's edge it presses flat where it presses any, and every hat but those the
// catalog fits to the head grown as the design grows them to read on the
// fuzzball.

import { keysOf, recordOf } from "@fz/core/records";
import { type ThingId, WARDROBE } from "../../../rules/catalog/wardrobe";
import type { Press } from "../doll";
import { type ThingDrawing, grown } from "../drawing";
import {
  bow,
  box,
  disc,
  flower,
  mix,
  oval,
  pom,
  pts,
  shape,
  star,
  stitch,
  stroke,
} from "../kit";

/** Describes a hat's drawing and, where it presses any, the span of the fur's edge it presses flat. */
export interface HatDrawing extends ThingDrawing {
  /** The span of the fur's edge it presses flat, and the share of the fur's length it leaves there. */
  readonly press?: Press;
}

/** Returns how low a hat's rim hangs at a place across the head, the rim lower at the front than at the sides, its sides at a height and its middle a dip below them. */
function rim(x: number, half: number, side = -76, dip = 11): number {
  const t = (x + half) / (2 * half);
  return side + 4 * dip * t * (1 - t);
}

/** Returns the curve of a hat's rim on to its side `half` across from the middle, the left where it is less than 0, from a path that ends at its other side. */
function rimTo(half: number, side = -76, dip = 11): string {
  return `Q${pts(0, side + 2 * dip, half, side)}`;
}

/** Returns the path of a band that follows a hat's rim, its two edges a height apart. */
function band(half: number, height: number, side = -76, dip = 11): string {
  return `M${pts(-half, side)} ${rimTo(half, side, dip)} L${pts(half - 1, side - height)} Q${pts(0, side - height + 2 * dip, -half + 1, side - height)} Z`;
}

/** The hats as the design draws them, before they are grown, by their ids, in the order the shelf shows them. */
const HATS = {
  beanie: {
    view: [0, -108, 78],
    press: [-42, 42, 0.3],
    draw: (c) => [
      ...shape(`M-58,-76 C-62,-152 62,-152 58,-76 ${rimTo(-58)} Z`, c.main),
      ...shape(band(61, 22), c.light),
      ...[-44, -22, 0, 22, 44].flatMap((x) =>
        stroke(`M${x},${rim(x, 61) - 5} L${x},${rim(x, 61) - 17}`, c.dark, 2.6),
      ),
      ...pom(0, -138, 18, c.light),
    ],
  },
  earmuffs: {
    view: [0, -50, 130],
    draw: (c) => [
      ...stroke("M-100,-12 C-108,-158 108,-158 100,-12", c.dark, 10),
      ...pom(-104, -6, 30, c.main),
      ...pom(104, -6, 30, c.main),
    ],
  },
  nightcap: {
    view: [22, -104, 100],
    press: [-42, 42, 0.3],
    draw: (c, p) => [
      ...shape(
        `M-58,-78 C-58,-134 -18,-166 34,-154 C76,-144 108,-112 116,-62 C98,-86 76,-98 58,-94 L58,-76 ${rimTo(-58)} Z`,
        c.main,
      ),
      ...star(-12, -112, 10, c.light, 10),
      ...star(42, -126, 7, c.light, -8),
      ...shape(band(61, 20), p.felt.cream),
      ...pom(118, -54, 16, p.felt.cream),
    ],
  },
  partyHat: {
    view: [0, -122, 84],
    press: [-34, 34, 0.3],
    draw: (c, p) => [
      ...shape(`M-46,-76 L0,-180 L46,-76 ${rimTo(-46)} Z`, c.main, {
        stroke: { color: c.main, width: 6 },
      }),
      ...disc(-12, -98, 8, c.light),
      ...disc(15, -116, 7, p.felt.gold),
      ...disc(-3, -140, 6, c.light),
      ...disc(22, -86, 5, p.felt.white),
      ...stroke(
        [-36, -18, 0, 18, 36]
          .map((x) => `M${x},${rim(x, 46) - 2} l0.01 0`)
          .join(" "),
        p.felt.white,
        15,
      ),
      ...pom(0, -183, 14, p.felt.gold),
    ],
  },
  propeller: {
    view: [0, -112, 74],
    press: [-40, 40, 0.3],
    draw: (c, p) => [
      ...shape(`M-56,-76 C-58,-134 58,-134 56,-76 ${rimTo(-56)} Z`, c.main),
      ...shape(
        `M-17,-68 C-17,-108 -8,-124 0,-126 C8,-124 17,-108 17,-68 Q0,-62 -17,-68 Z`,
        c.light,
      ),
      ...box(-3, -146, 6, 24, 2, p.felt.steel),
      ...oval(-21, -148, 21, 7.5, p.felt.gold, -10),
      ...oval(21, -148, 21, 7.5, p.felt.red, 10),
      ...disc(0, -148, 6.5, p.felt.steel),
    ],
  },
  crown: {
    view: [0, -108, 76],
    press: [-38, 38, 0.3],
    draw: (c, p) => [
      ...shape(
        `M-50,-76 L-60,-132 L-30,-106 L0,-148 L30,-106 L60,-132 L50,-76 ${rimTo(-50)} Z`,
        c.main,
        { stroke: { color: c.main, width: 7 } },
      ),
      ...shape(band(53, 15), c.dark),
      ...disc(-60, -135, 7.5, c.light),
      ...disc(0, -151, 8.5, c.light),
      ...disc(60, -135, 7.5, c.light),
      ...disc(0, -73, 6.5, p.felt.red),
      ...disc(-29, -78, 4.5, c.light),
      ...disc(29, -78, 4.5, c.light),
    ],
  },
  topHat: {
    view: [0, -116, 82],
    press: [-46, 46, 0.3],
    draw: (c, p) => [
      ...oval(0, -74, 74, 15, p.felt.night),
      ...shape(
        `M-44,-78 L-49,-154 Q0,-166 49,-154 L44,-78 Q0,-64 -44,-78 Z`,
        p.felt.night,
      ),
      ...shape(`M-45,-84 Q0,-70 45,-84 L46,-104 Q0,-90 -46,-104 Z`, c.main),
    ],
  },
  beret: {
    view: [4, -98, 78],
    press: [-40, 44, 0.3],
    draw: (c) => [
      ...oval(6, -98, 68, 29, c.main, -8),
      ...stroke("M-48,-80 Q2,-62 54,-86", c.dark, 8),
      ...stroke("M10,-126 L15,-139", c.dark, 5.5),
    ],
  },
  sunHat: {
    view: [0, -98, 120],
    press: [-48, 48, 0.3],
    draw: (c, p) => [
      ...oval(0, -76, 114, 23, p.felt.straw),
      ...stitch("M-98,-74 A98,16 0 0 0 98,-74", p.felt.taupe),
      ...shape(
        `M-48,-80 C-50,-138 50,-138 48,-80 Q0,-66 -48,-80 Z`,
        mix(p.felt.straw, p.felt.white, 0.25),
      ),
      ...shape(`M-48,-82 Q0,-68 48,-82 L48,-100 Q0,-86 -48,-100 Z`, c.main),
      ...bow(36, -90, 30, c.main, c.dark, true),
    ],
  },
  witchHat: {
    view: [0, -126, 96],
    press: [-46, 46, 0.3],
    draw: (c, p) => [
      ...oval(0, -74, 90, 18, c.dark),
      ...shape(
        `M-46,-80 C-34,-126 -14,-156 32,-190 C20,-152 40,-118 46,-80 Q0,-66 -46,-80 Z`,
        c.main,
        { stroke: { color: c.main, width: 5 } },
      ),
      ...shape(`M-46,-82 Q0,-68 46,-82 L42,-99 Q0,-85 -41,-99 Z`, p.felt.night),
      ...box(-10, -93, 20, 17, 3, p.felt.gold),
      ...box(-5, -88.5, 10, 8, 1.5, p.felt.night),
    ],
  },
  pumpkin: {
    view: [0, -106, 76],
    press: [-44, 44, 0.3],
    draw: (c, p) => [
      ...oval(-31, -98, 31, 31, c.main),
      ...oval(31, -98, 31, 31, c.main),
      ...oval(0, -100, 35, 34, c.main),
      ...stroke(
        "M-15,-130 C-24,-110 -24,-88 -15,-69 M15,-130 C24,-110 24,-88 15,-69",
        c.dark,
        3,
      ),
      ...stroke("M0,-131 C0,-144 6,-150 15,-152", p.felt.leaf, 9),
      ...stroke("M-3,-134 C-16,-144 -27,-138 -25,-129", p.felt.leaf, 4),
    ],
  },
  cap: {
    view: [22, -100, 98],
    press: [-42, 42, 0.3],
    draw: (c) => [
      ...shape(
        `M24,-82 C64,-92 108,-82 124,-60 C94,-66 58,-62 30,-58 Z`,
        c.dark,
      ),
      ...shape(`M-56,-76 C-60,-140 60,-140 56,-76 ${rimTo(-56)} Z`, c.main),
      ...stitch("M0,-122 L0,-66", c.light),
      ...star(-24, -94, 10, c.light, 0),
      ...disc(0, -125, 6.5, c.light),
    ],
  },
  sweatband: {
    view: [0, -54, 104],
    press: [-58, 58, 0.75],
    draw: (c) => [
      ...shape(`M-92,-70 Q0,-44 92,-70 L88,-50 Q0,-24 -88,-50 Z`, c.main),
      ...stroke("M-88,-60 Q0,-34 88,-60", c.light, 4.5),
    ],
  },
  flowerCrown: {
    view: [0, -76, 96],
    press: [-50, 50, 0.6],
    draw: (c, p) => [
      ...stroke("M-76,-80 Q0,-52 76,-80", p.felt.leaf, 7),
      ...[-45, -15, 15, 45].flatMap((x) =>
        oval(x, rim(x, 76, -80, 14) + 6, 10, 5.5, p.felt.leaf, x),
      ),
      ...[-62, -31, 0, 31, 62].flatMap((x, i) =>
        flower(
          x,
          rim(x, 76, -80, 14) - 3,
          i % 2 === 1 ? 14 : 17,
          i % 2 === 1 ? p.felt.white : c.main,
          p.felt.gold,
          6,
          i * 17,
        ),
      ),
    ],
  },
  sprout: {
    view: [0, -126, 60],
    draw: (c) => [
      ...stroke("M0,-94 C-3,-110 3,-122 0,-136", c.dark, 6.5),
      ...shape(
        `M0,-136 C-10,-158 -36,-160 -46,-144 C-32,-130 -12,-128 0,-136 Z`,
        c.main,
      ),
      ...shape(
        `M0,-136 C8,-156 30,-162 42,-150 C32,-134 12,-130 0,-136 Z`,
        c.light,
      ),
      ...stroke("M-4,-138 C-16,-146 -28,-148 -38,-144", c.dark, 2.4),
      ...stroke("M4,-139 C14,-148 24,-151 34,-149", c.main, 2.4),
    ],
  },
  antennae: {
    view: [0, -116, 76],
    draw: (c, p) => [
      ...stroke("M-72,-78 Q0,-54 72,-78", p.felt.steel, 7.5),
      ...stroke(
        "M-32,-70 L-45,-84 L-29,-96 L-46,-110 L-31,-122 L-42,-136 M32,-70 L45,-84 L29,-96 L46,-110 L31,-122 L42,-136",
        p.felt.steel,
        4.2,
      ),
      ...star(-43, -150, 17, c.main, -8),
      ...star(43, -150, 17, c.main, 8),
    ],
  },
} as const satisfies Readonly<Partial<Record<ThingId, HatDrawing>>>;

/** A hat, such as "beanie". */
export type HatId = keyof typeof HATS;

/**
 * The hats, by their ids, in the order the shelf shows them, as the design
 * draws them on the fuzzball: each but those the catalog fits to the head
 * grown 1.2 times its size about a point 70 units above the head's middle.
 */
export const HAT_ART: Readonly<Record<HatId, HatDrawing>> = recordOf(
  keysOf(HATS),
  (id): HatDrawing =>
    WARDROBE[id].fitted ? HATS[id] : grown(HATS[id], 1.2, 0, -70),
);
