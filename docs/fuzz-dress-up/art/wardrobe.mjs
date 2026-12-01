/**
 * Everything a fuzzball can wear: 16 hats, 7 pairs of glasses, 9 things for
 * the neck, 7 for the face, 15 clingers and 8 seats, each cut from flat felt
 * and drawn to the fuzzball's own units, its disc 100 across the radius with
 * its middle at the origin.
 */

import {
  bow,
  box,
  button,
  disc,
  flower,
  group,
  mix,
  oval,
  pom,
  pts,
  shape,
  star,
  starPath,
  stitch,
  stroke,
} from "./kit.mjs";

/** @import { Dye, Palette } from "./palette.mjs" */

/**
 * @typedef {"sunny" | "cozy" | "fancy" | "spooky" | "sporty" | "silly" | "starry" | "garden"} Style
 */

/**
 * @typedef {"hat" | "glasses" | "neck" | "face" | "clinger" | "seat"} Slot
 */

/**
 * @typedef {object} Item One thing a fuzzball can wear.
 * @property {string} id
 * @property {string} name
 * @property {Slot} slot
 * @property {Style[]} styles
 * @property {string} dye The dye it comes in.
 * @property {[number, number, number]} view Its picture's middle and half-width.
 * @property {(c: Dye, p: Palette) => string} draw What shows over the fuzzball.
 * @property {(c: Dye, p: Palette) => string} [behind] What shows behind it.
 * @property {[number, number, number]} [press] The fur it presses flat.
 * @property {boolean} [fitted] Drawn to the head's own size, so never enlarged.
 */

/** The 8 styles a thing can have, each with the word a wish uses for it. */
export const STYLES = /** @type {const} */ ({
  sunny: { name: "Sunny", line: "For the beach and hot days." },
  cozy: { name: "Cozy", line: "For cold days and staying in." },
  fancy: { name: "Fancy", line: "For a night out." },
  spooky: { name: "Spooky", line: "For giving someone a fright." },
  sporty: { name: "Sporty", line: "For game day." },
  silly: { name: "Silly", line: "For a party." },
  starry: { name: "Starry", line: "For stargazing." },
  garden: { name: "Garden", line: "For a day among the flowers." },
});

/**
 * Returns how low a hat's rim hangs at a place across the head, the rim lower
 * at the front than at the sides.
 *
 * @param {number} x
 * @param {number} half The rim's half-width.
 * @param {number} [side] Its height at each side.
 * @param {number} [dip] How far its middle hangs below its sides.
 * @returns {number}
 */
function rim(x, half, side = -76, dip = 11) {
  const t = (x + half) / (2 * half);
  return side + 4 * dip * t * (1 - t);
}

/**
 * Returns the path of a hat's rim from its left side to its right.
 *
 * @param {number} half
 * @param {number} [side]
 * @param {number} [dip]
 * @returns {string}
 */
function rimTo(half, side = -76, dip = 11) {
  return `Q${pts(0, side + 2 * dip, half, side)}`;
}

/**
 * Returns the path of a band that follows a hat's rim, its two edges a height
 * apart.
 *
 * @param {number} half
 * @param {number} height
 * @param {number} [side]
 * @param {number} [dip]
 * @returns {string}
 */
function band(half, height, side = -76, dip = 11) {
  return `M${pts(-half, side)} ${rimTo(half, side, dip)} L${pts(half - 1, side - height)} Q${pts(0, side - height + 2 * dip, -half + 1, side - height)} Z`;
}

/**
 * Returns places evenly along a curve that sags in its middle, as a necklace
 * hangs.
 *
 * @param {number} count
 * @param {number} half
 * @param {number} top Its height at each end.
 * @param {number} sag How far its middle hangs below its ends.
 * @returns {[number, number, number][]} Each place, and the curve's slope there in degrees.
 */
function hang(count, half, top, sag) {
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const x = -half + 2 * half * t;
    return [x, top + 4 * sag * t * (1 - t), ((1 - 2 * t) * sag * 57.3) / half];
  });
}

/** The arms of a pair of glasses, from the frames to the sides of the head. */
const arms = (/** @type {string} */ color, y = -10) =>
  stroke(`M-43,${y} L-92,${y - 8} M43,${y} L92,${y - 8}`, color, 4.5);

/** @type {Item[]} */
const HATS = [
  {
    id: "beanie",
    name: "Beanie",
    slot: "hat",
    styles: ["cozy", "sporty"],
    dye: "coral",
    view: [0, -108, 78],
    press: [-42, 42, 0.3],
    draw: (c) =>
      shape(`M-58,-76 C-62,-152 62,-152 58,-76 ${rimTo(-58)} Z`, c.main) +
      shape(band(61, 22), c.light) +
      [-44, -22, 0, 22, 44]
        .map((x) =>
          stroke(
            `M${x},${rim(x, 61) - 5} L${x},${rim(x, 61) - 17}`,
            c.dark,
            2.6,
          ),
        )
        .join("") +
      pom(0, -138, 18, c.light),
  },
  {
    id: "earmuffs",
    fitted: true,
    name: "Earmuffs",
    slot: "hat",
    styles: ["cozy"],
    dye: "pink",
    view: [0, -50, 130],
    draw: (c) =>
      stroke("M-100,-12 C-108,-158 108,-158 100,-12", c.dark, 10) +
      pom(-104, -6, 30, c.main) +
      pom(104, -6, 30, c.main),
  },
  {
    id: "nightcap",
    name: "Nightcap",
    slot: "hat",
    styles: ["cozy", "starry"],
    dye: "violet",
    view: [22, -104, 100],
    press: [-42, 42, 0.3],
    draw: (c, p) =>
      shape(
        `M-58,-78 C-58,-134 -18,-166 34,-154 C76,-144 108,-112 116,-62 C98,-86 76,-98 58,-94 L58,-76 ${rimTo(-58)} Z`,
        c.main,
      ) +
      star(-12, -112, 10, c.light, 10) +
      star(42, -126, 7, c.light, -8) +
      shape(band(61, 20), p.felt.cream) +
      pom(118, -54, 16, p.felt.cream),
  },
  {
    id: "partyHat",
    name: "Party hat",
    slot: "hat",
    styles: ["silly"],
    dye: "pink",
    view: [0, -122, 84],
    press: [-34, 34, 0.3],
    draw: (c, p) =>
      shape(
        `M-46,-76 L0,-180 L46,-76 ${rimTo(-46)} Z`,
        c.main,
        `stroke="${c.main}" stroke-width="6" stroke-linejoin="round"`,
      ) +
      disc(-12, -98, 8, c.light) +
      disc(15, -116, 7, p.felt.gold) +
      disc(-3, -140, 6, c.light) +
      disc(22, -86, 5, p.felt.white) +
      stroke(
        [-36, -18, 0, 18, 36]
          .map((x) => `M${x},${rim(x, 46) - 2} l0.01 0`)
          .join(" "),
        p.felt.white,
        15,
      ) +
      pom(0, -183, 14, p.felt.gold),
  },
  {
    id: "propeller",
    name: "Propeller cap",
    slot: "hat",
    styles: ["silly"],
    dye: "blue",
    view: [0, -112, 74],
    press: [-40, 40, 0.3],
    draw: (c, p) =>
      shape(`M-56,-76 C-58,-134 58,-134 56,-76 ${rimTo(-56)} Z`, c.main) +
      shape(
        `M-17,-68 C-17,-108 -8,-124 0,-126 C8,-124 17,-108 17,-68 Q0,-62 -17,-68 Z`,
        c.light,
      ) +
      box(-3, -146, 6, 24, 2, p.felt.steel) +
      oval(-21, -148, 21, 7.5, p.felt.gold, -10) +
      oval(21, -148, 21, 7.5, p.felt.red, 10) +
      disc(0, -148, 6.5, p.felt.steel),
  },
  {
    id: "crown",
    name: "Crown",
    slot: "hat",
    styles: ["fancy"],
    dye: "gold",
    view: [0, -108, 76],
    press: [-38, 38, 0.3],
    draw: (c, p) =>
      shape(
        `M-50,-76 L-60,-132 L-30,-106 L0,-148 L30,-106 L60,-132 L50,-76 ${rimTo(-50)} Z`,
        c.main,
        `stroke="${c.main}" stroke-width="7" stroke-linejoin="round"`,
      ) +
      shape(band(53, 15), c.dark) +
      disc(-60, -135, 7.5, c.light) +
      disc(0, -151, 8.5, c.light) +
      disc(60, -135, 7.5, c.light) +
      disc(0, -73, 6.5, p.felt.red) +
      disc(-29, -78, 4.5, c.light) +
      disc(29, -78, 4.5, c.light),
  },
  {
    id: "topHat",
    name: "Top hat",
    slot: "hat",
    styles: ["fancy", "spooky"],
    dye: "coral",
    view: [0, -116, 82],
    press: [-46, 46, 0.3],
    draw: (c, p) =>
      oval(0, -74, 74, 15, p.felt.night) +
      shape(
        `M-44,-78 L-49,-154 Q0,-166 49,-154 L44,-78 Q0,-64 -44,-78 Z`,
        p.felt.night,
      ) +
      shape(`M-45,-84 Q0,-70 45,-84 L46,-104 Q0,-90 -46,-104 Z`, c.main),
  },
  {
    id: "beret",
    name: "Beret",
    slot: "hat",
    styles: ["fancy"],
    dye: "coral",
    view: [4, -98, 78],
    press: [-40, 44, 0.3],
    draw: (c) =>
      oval(6, -98, 68, 29, c.main, -8) +
      stroke("M-48,-80 Q2,-62 54,-86", c.dark, 8) +
      stroke("M10,-126 L15,-139", c.dark, 5.5),
  },
  {
    id: "sunHat",
    name: "Sun hat",
    slot: "hat",
    styles: ["sunny", "garden"],
    dye: "coral",
    view: [0, -98, 120],
    press: [-48, 48, 0.3],
    draw: (c, p) =>
      oval(0, -76, 114, 23, p.felt.straw) +
      stitch("M-98,-74 A98,16 0 0 0 98,-74", p.felt.taupe) +
      shape(
        `M-48,-80 C-50,-138 50,-138 48,-80 Q0,-66 -48,-80 Z`,
        mix(p.felt.straw, p.felt.white, 0.25),
      ) +
      shape(`M-48,-82 Q0,-68 48,-82 L48,-100 Q0,-86 -48,-100 Z`, c.main) +
      bow(36, -90, 30, c.main, c.dark, true),
  },
  {
    id: "witchHat",
    name: "Witch hat",
    slot: "hat",
    styles: ["spooky", "starry"],
    dye: "violet",
    view: [0, -126, 96],
    press: [-46, 46, 0.3],
    draw: (c, p) =>
      oval(0, -74, 90, 18, c.dark) +
      shape(
        `M-46,-80 C-34,-126 -14,-156 32,-190 C20,-152 40,-118 46,-80 Q0,-66 -46,-80 Z`,
        c.main,
        `stroke="${c.main}" stroke-width="5" stroke-linejoin="round"`,
      ) +
      shape(`M-46,-82 Q0,-68 46,-82 L42,-99 Q0,-85 -41,-99 Z`, p.felt.night) +
      box(-10, -93, 20, 17, 3, p.felt.gold) +
      box(-5, -88.5, 10, 8, 1.5, p.felt.night),
  },
  {
    id: "pumpkin",
    name: "Pumpkin hat",
    slot: "hat",
    styles: ["spooky", "garden"],
    dye: "orange",
    view: [0, -106, 76],
    press: [-44, 44, 0.3],
    draw: (c, p) =>
      oval(-31, -98, 31, 31, c.main) +
      oval(31, -98, 31, 31, c.main) +
      oval(0, -100, 35, 34, c.main) +
      stroke(
        "M-15,-130 C-24,-110 -24,-88 -15,-69 M15,-130 C24,-110 24,-88 15,-69",
        c.dark,
        3,
      ) +
      stroke("M0,-131 C0,-144 6,-150 15,-152", p.felt.leaf, 9) +
      stroke("M-3,-134 C-16,-144 -27,-138 -25,-129", p.felt.leaf, 4),
  },
  {
    id: "cap",
    name: "Cap",
    slot: "hat",
    styles: ["sporty", "sunny"],
    dye: "blue",
    view: [22, -100, 98],
    press: [-42, 42, 0.3],
    draw: (c) =>
      shape(`M24,-82 C64,-92 108,-82 124,-60 C94,-66 58,-62 30,-58 Z`, c.dark) +
      shape(`M-56,-76 C-60,-140 60,-140 56,-76 ${rimTo(-56)} Z`, c.main) +
      stitch("M0,-122 L0,-66", c.light) +
      star(-24, -94, 10, c.light, 0) +
      disc(0, -125, 6.5, c.light),
  },
  {
    id: "sweatband",
    fitted: true,
    name: "Sweatband",
    slot: "hat",
    styles: ["sporty"],
    dye: "coral",
    view: [0, -54, 104],
    press: [-58, 58, 0.75],
    draw: (c) =>
      shape(`M-92,-70 Q0,-44 92,-70 L88,-50 Q0,-24 -88,-50 Z`, c.main) +
      stroke("M-88,-60 Q0,-34 88,-60", c.light, 4.5),
  },
  {
    id: "flowerCrown",
    fitted: true,
    name: "Flower crown",
    slot: "hat",
    styles: ["garden", "sunny"],
    dye: "pink",
    view: [0, -76, 96],
    press: [-50, 50, 0.6],
    draw: (c, p) =>
      stroke("M-76,-80 Q0,-52 76,-80", p.felt.leaf, 7) +
      [-45, -15, 15, 45]
        .map((x) => oval(x, rim(x, 76, -80, 14) + 6, 10, 5.5, p.felt.leaf, x))
        .join("") +
      [-62, -31, 0, 31, 62]
        .map((x, i) =>
          flower(
            x,
            rim(x, 76, -80, 14) - 3,
            i % 2 ? 14 : 17,
            i % 2 ? p.felt.white : c.main,
            p.felt.gold,
            6,
            i * 17,
          ),
        )
        .join(""),
  },
  {
    id: "sprout",
    name: "Sprout",
    slot: "hat",
    styles: ["garden", "silly"],
    dye: "green",
    view: [0, -126, 60],
    draw: (c) =>
      stroke("M0,-94 C-3,-110 3,-122 0,-136", c.dark, 6.5) +
      shape(
        `M0,-136 C-10,-158 -36,-160 -46,-144 C-32,-130 -12,-128 0,-136 Z`,
        c.main,
      ) +
      shape(
        `M0,-136 C8,-156 30,-162 42,-150 C32,-134 12,-130 0,-136 Z`,
        c.light,
      ) +
      stroke("M-4,-138 C-16,-146 -28,-148 -38,-144", c.dark, 2.4) +
      stroke("M4,-139 C14,-148 24,-151 34,-149", c.main, 2.4),
  },
  {
    id: "antennae",
    fitted: true,
    name: "Antennae",
    slot: "hat",
    styles: ["starry", "silly"],
    dye: "gold",
    view: [0, -116, 76],
    draw: (c, p) =>
      stroke("M-72,-78 Q0,-54 72,-78", p.felt.steel, 7.5) +
      stroke(
        "M-32,-70 L-45,-84 L-29,-96 L-46,-110 L-31,-122 L-42,-136 M32,-70 L45,-84 L29,-96 L46,-110 L31,-122 L42,-136",
        p.felt.steel,
        4.2,
      ) +
      star(-43, -150, 17, c.main, -8) +
      star(43, -150, 17, c.main, 8),
  },
];

/** @type {Item[]} */
const GLASSES = [
  {
    id: "roundSpecs",
    name: "Round glasses",
    slot: "glasses",
    styles: ["cozy", "fancy"],
    dye: "cocoa",
    view: [0, -8, 96],
    draw: (c, p) =>
      arms(c.main) +
      disc(-23, -6, 21, p.felt.glass, 'opacity="0.2"') +
      disc(23, -6, 21, p.felt.glass, 'opacity="0.2"') +
      stroke(
        "M-2,-8 Q0,-11 2,-8 M-44,-6 a21,21 0 1 0 42,0 a21,21 0 1 0 -42,0 M2,-6 a21,21 0 1 0 42,0 a21,21 0 1 0 -42,0",
        c.main,
        5,
      ),
  },
  {
    id: "shades",
    name: "Sunglasses",
    slot: "glasses",
    styles: ["sunny", "sporty"],
    dye: "coral",
    view: [0, -8, 96],
    draw: (c, p) =>
      arms(c.main, -18) +
      shape(
        `M-46,-22 L-3,-22 C-3,0 -10,15 -24,15 C-39,15 -46,0 -46,-22 Z M3,-22 L46,-22 C46,0 39,15 24,15 C10,15 3,0 3,-22 Z`,
        p.felt.night,
        'opacity="0.86"',
      ) +
      stroke(
        "M-36,-12 L-28,-2 M12,-12 L20,-2",
        p.felt.glass,
        3,
        'opacity="0.7"',
      ) +
      box(-48, -28, 96, 9, 4.5, c.main),
  },
  {
    id: "starSpecs",
    name: "Star glasses",
    slot: "glasses",
    styles: ["starry", "silly"],
    dye: "gold",
    view: [0, -8, 96],
    draw: (c) =>
      arms(c.main) +
      shape(
        `${starPath(-27, -5, 36, 0)} ${starPath(-27, -5, 19, 0)} ${starPath(27, -5, 36, 0)} ${starPath(27, -5, 19, 0)}`,
        c.main,
        `fill-rule="evenodd" stroke="${c.main}" stroke-width="3" stroke-linejoin="round"`,
      ) +
      box(-7, -10, 14, 6, 3, c.main),
  },
  {
    id: "monocle",
    name: "Monocle",
    slot: "glasses",
    styles: ["fancy"],
    dye: "gold",
    view: [26, 18, 78],
    draw: (c, p) =>
      disc(23, -6, 22, p.felt.glass, 'opacity="0.22"') +
      stroke("M1,-6 a22,22 0 1 0 44,0 a22,22 0 1 0 -44,0", c.main, 5) +
      stitch("M38,12 C48,40 62,62 74,84", c.main, 2.6, "1 6"),
  },
  {
    id: "goggles",
    name: "Goggles",
    slot: "glasses",
    styles: ["sporty", "sunny"],
    dye: "teal",
    view: [0, -8, 104],
    draw: (c, p) =>
      stroke("M-98,-12 Q0,-2 98,-12", c.dark, 13) +
      disc(-24, -6, 25, c.main) +
      disc(24, -6, 25, c.main) +
      box(-8, -11, 16, 10, 4, c.main) +
      disc(-24, -6, 18, p.felt.glass, 'opacity="0.55"') +
      disc(24, -6, 18, p.felt.glass, 'opacity="0.55"'),
  },
  {
    id: "eyePatch",
    name: "Eye patch",
    slot: "glasses",
    styles: ["spooky", "silly"],
    dye: "lint",
    view: [0, -14, 104],
    draw: (c, p) =>
      stroke("M-98,8 L-40,-14 M-8,-24 L84,-60", p.felt.night, 4.6) +
      shape(
        `M-43,-22 L-5,-25 C-3,-1 -11,15 -24,15 C-37,14 -45,-2 -43,-22 Z`,
        p.felt.night,
        `stroke="${p.felt.night}" stroke-width="4" stroke-linejoin="round"`,
      ) +
      stitch("M-37,-16 L-11,-18", c.main, 2.2, "4 5"),
  },
  {
    id: "visor",
    name: "Visor",
    slot: "glasses",
    styles: ["starry", "sporty"],
    dye: "teal",
    view: [0, -10, 104],
    draw: (c, p) =>
      stroke("M-96,-18 L-56,-14 M96,-18 L56,-14", c.dark, 9) +
      shape(
        `M-60,-30 Q0,-38 60,-30 L55,6 Q0,16 -55,6 Z`,
        c.main,
        `opacity="0.72" stroke="${c.main}" stroke-width="4" stroke-linejoin="round"`,
      ) +
      stroke("M-60,-31 Q0,-39 60,-31", c.dark, 7) +
      stroke("M-44,-20 L-26,-22", p.felt.white, 4, 'opacity="0.75"'),
  },
];

/** @type {Item[]} */
const NECK = [
  {
    id: "scarf",
    name: "Scarf",
    slot: "neck",
    styles: ["cozy"],
    dye: "coral",
    view: [0, 66, 108],
    draw: (c) =>
      shape(`M52,58 L46,116 L70,112 L72,62 Z`, c.main) +
      shape(`M66,58 L84,108 L104,98 L80,54 Z`, c.dark) +
      stroke("M48,112 L49,122 M57,111 L58,121 M66,110 L67,120", c.main, 3.4) +
      shape(`M-96,28 Q0,66 96,28 L86,56 Q0,96 -86,56 Z`, c.main) +
      stroke("M-66,52 L-58,74 M-22,62 L-20,86 M22,62 L20,86", c.light, 7) +
      box(44, 44, 30, 28, 10, c.dark, 12),
  },
  {
    id: "bowTie",
    name: "Bow tie",
    slot: "neck",
    styles: ["fancy", "silly"],
    dye: "coral",
    view: [0, 46, 62],
    draw: (c) =>
      bow(0, 46, 76, c.main, c.dark) +
      disc(-22, 46, 3.4, c.light) +
      disc(22, 46, 3.4, c.light),
  },
  {
    id: "pearls",
    name: "Pearls",
    slot: "neck",
    styles: ["fancy"],
    dye: "cotton",
    view: [0, 54, 90],
    draw: (c) =>
      hang(11, 74, 36, 36)
        .map(
          ([x, y]) =>
            disc(x, y, 7.6, c.main) + disc(x - 2, y - 2, 2.2, c.light),
        )
        .join(""),
  },
  {
    id: "garland",
    name: "Flower garland",
    slot: "neck",
    styles: ["sunny", "garden"],
    dye: "pink",
    view: [0, 56, 104],
    draw: (c, p) =>
      stroke("M-86,22 Q0,104 86,22", p.felt.leaf, 6) +
      hang(7, 84, 24, 40)
        .map(([x, y], i) =>
          flower(
            x,
            y,
            16,
            [c.main, p.felt.white, c.light][i % 3],
            p.felt.gold,
            6,
            i * 23,
          ),
        )
        .join(""),
  },
  {
    id: "bandana",
    name: "Bandana",
    slot: "neck",
    styles: ["sporty"],
    dye: "blue",
    view: [0, 62, 104],
    draw: (c) =>
      shape(
        `M-94,28 Q0,62 94,28 L62,58 L0,100 L-62,58 Z`,
        c.main,
        `stroke="${c.main}" stroke-width="5" stroke-linejoin="round"`,
      ) +
      disc(0, 66, 5.5, c.light) +
      disc(-28, 56, 4.5, c.light) +
      disc(28, 56, 4.5, c.light) +
      disc(0, 86, 4, c.light),
  },
  {
    id: "medal",
    name: "Medal",
    slot: "neck",
    styles: ["sporty"],
    dye: "blue",
    view: [0, 58, 70],
    draw: (c, p) =>
      shape(`M-44,24 L-24,22 L8,62 L-8,70 Z`, c.main) +
      shape(`M44,24 L24,22 L-8,62 L8,70 Z`, c.dark) +
      disc(0, 78, 19, p.felt.gold) +
      star(0, 78, 10, p.felt.cream, 0),
  },
  {
    id: "cape",
    name: "Cape",
    slot: "neck",
    styles: ["spooky", "starry"],
    dye: "violet",
    view: [0, 70, 150],
    behind: (c) =>
      shape(
        `M-70,10 C-146,52 -158,124 -132,152 Q-99,128 -66,152 Q-33,128 0,152 Q33,128 66,152 Q99,128 132,152 C158,124 146,52 70,10 Z`,
        c.dark,
      ),
    draw: (c, p) =>
      shape(
        `M-58,30 L-6,50 L-44,80 Z M58,30 L6,50 L44,80 Z`,
        c.main,
        `stroke="${c.main}" stroke-width="6" stroke-linejoin="round"`,
      ) + disc(0, 52, 8, p.felt.gold),
  },
  {
    id: "ruff",
    name: "Ruff",
    slot: "neck",
    styles: ["silly", "fancy"],
    dye: "coral",
    view: [0, 76, 110],
    draw: (c, p) =>
      hang(11, 94, 44, 42)
        .map(
          ([x, y, slope], i) =>
            oval(x, y, 12, 20, i % 2 ? p.felt.white : c.main, -slope) +
            stroke(
              `M${pts(x, y - 10)} L${pts(x, y + 10)}`,
              i % 2 ? c.light : c.dark,
              2.4,
              `transform="rotate(${-slope} ${pts(x, y)})"`,
            ),
        )
        .join(""),
  },
  {
    id: "starChain",
    name: "Star necklace",
    slot: "neck",
    styles: ["starry"],
    dye: "gold",
    view: [0, 56, 84],
    draw: (c, p) =>
      stroke("M-70,34 Q0,100 70,34", p.felt.steel, 2.8) +
      star(-34, 57, 8, c.light, -12) +
      star(34, 57, 8, c.light, 12) +
      star(0, 70, 16, c.main, 0),
  },
];

/** @type {Item[]} */
const FACE = [
  {
    id: "cheeks",
    name: "Rosy cheeks",
    slot: "face",
    styles: ["cozy", "garden"],
    dye: "pink",
    view: [0, 4, 80],
    draw: (c) => oval(-52, 16, 13, 8.5, c.main) + oval(52, 16, 13, 8.5, c.main),
  },
  {
    id: "freckles",
    name: "Freckles",
    slot: "face",
    styles: ["sunny", "garden"],
    dye: "cocoa",
    view: [0, 4, 80],
    draw: (c) =>
      [
        [44, 14],
        [55, 9],
        [53, 21],
      ]
        .map(([x, y]) => disc(x, y, 3, c.main) + disc(-x, y, 3, c.main))
        .join(""),
  },
  {
    id: "lashes",
    name: "Lashes",
    slot: "face",
    styles: ["fancy"],
    dye: "lint",
    view: [0, -8, 70],
    draw: (_c, p) =>
      stroke(
        [-1, 1]
          .map(
            (s) =>
              `M${s * 31},-21 L${s * 40},-31 M${s * 35},-12 L${s * 46},-17 M${s * 24},-24 L${s * 28},-36`,
          )
          .join(" "),
        p.eye,
        3.6,
      ),
  },
  {
    id: "mustache",
    name: "Mustache",
    slot: "face",
    styles: ["fancy", "silly"],
    dye: "cocoa",
    view: [0, 28, 74],
    draw: (c) =>
      shape(
        [-1, 1]
          .map(
            (s) =>
              `M0,22 C${s * 10},11 ${s * 32},13 ${s * 42},26 C${s * 50},37 ${s * 60},33 ${s * 62},24 C${s * 60},46 ${s * 32},49 ${s * 15},38 C${s * 8},34 ${s * 3},29 0,22 Z`,
          )
          .join(" "),
        c.main,
      ),
  },
  {
    id: "starPaint",
    name: "Star paint",
    slot: "face",
    styles: ["starry", "sporty"],
    dye: "gold",
    view: [30, 10, 60],
    draw: (c) =>
      star(52, 18, 12, c.main, 8) +
      disc(66, 2, 3.2, c.main) +
      disc(40, 34, 2.8, c.light),
  },
  {
    id: "fangs",
    name: "Fangs",
    slot: "face",
    styles: ["spooky"],
    dye: "cotton",
    view: [0, 18, 56],
    draw: (c) =>
      shape(
        `M-15,20 L-3,20 L-9,36 Z M15,20 L3,20 L9,36 Z`,
        c.main,
        `stroke="${c.main}" stroke-width="3" stroke-linejoin="round"`,
      ),
  },
  {
    id: "brows",
    name: "Big brows",
    slot: "face",
    styles: ["silly"],
    dye: "cocoa",
    view: [0, -20, 70],
    draw: (c) =>
      stroke("M-39,-33 Q-24,-45 -8,-36 M39,-33 Q24,-45 8,-36", c.main, 7.5),
  },
];

/** @type {Item[]} */
const CLINGERS = [
  {
    id: "daisy",
    name: "Daisy",
    slot: "clinger",
    styles: ["garden", "sunny"],
    dye: "cotton",
    view: [0, 0, 24],
    draw: (c, p) => flower(0, 0, 17, c.main, p.felt.gold, 7),
  },
  {
    id: "leaf",
    name: "Leaf",
    slot: "clinger",
    styles: ["garden"],
    dye: "green",
    view: [0, 0, 24],
    draw: (c) =>
      shape(`M-17,7 C-13,-12 8,-19 19,-13 C17,7 1,17 -17,7 Z`, c.main) +
      stroke("M-15,6 C-4,0 8,-8 17,-12", c.dark, 2.4),
  },
  {
    id: "ladybug",
    name: "Ladybug",
    slot: "clinger",
    styles: ["garden"],
    dye: "coral",
    view: [0, 0, 24],
    draw: (c, p) =>
      disc(0, -11, 7, p.felt.night) +
      disc(0, 2, 13.5, c.main) +
      stroke("M0,-10 L0,15", p.felt.night, 2.4) +
      disc(-6, -1, 3, p.felt.night) +
      disc(6, 2, 3, p.felt.night) +
      disc(-5, 9, 2.4, p.felt.night),
  },
  {
    id: "star",
    name: "Star",
    slot: "clinger",
    styles: ["starry"],
    dye: "gold",
    view: [0, 0, 24],
    draw: (c) => star(0, 0, 17, c.main, 0),
  },
  {
    id: "moon",
    name: "Moon",
    slot: "clinger",
    styles: ["starry", "spooky"],
    dye: "gold",
    view: [0, 0, 24],
    draw: (c) =>
      shape(
        `M6,-16 A17,17 0 1 0 6,16 A11,11 0 1 1 6,-16 Z`,
        c.main,
        `stroke="${c.main}" stroke-width="3" stroke-linejoin="round"`,
      ),
  },
  {
    id: "bow",
    name: "Bow",
    slot: "clinger",
    styles: ["fancy", "silly"],
    dye: "pink",
    view: [0, 0, 26],
    draw: (c) => bow(0, 0, 40, c.main, c.dark),
  },
  {
    id: "button",
    name: "Button",
    slot: "clinger",
    styles: ["cozy"],
    dye: "blue",
    view: [0, 0, 24],
    draw: (c) => button(0, 0, 14, c.main, c.dark),
  },
  {
    id: "shell",
    name: "Shell",
    slot: "clinger",
    styles: ["sunny"],
    dye: "pink",
    view: [0, 0, 24],
    draw: (c) =>
      shape(
        `M0,15 C-24,10 -23,-12 -11,-15 C-6,-19 6,-19 11,-15 C23,-12 24,10 0,15 Z`,
        c.light,
      ) + stroke("M0,13 L-11,-9 M0,13 L0,-14 M0,13 L11,-9", c.main, 2.4),
  },
  {
    id: "bolt",
    name: "Lightning bolt",
    slot: "clinger",
    styles: ["sporty", "starry"],
    dye: "gold",
    view: [0, 0, 24],
    draw: (c) =>
      shape(
        `M5,-18 L-11,2 L-1,2 L-6,18 L12,-4 L2,-4 Z`,
        c.main,
        `stroke="${c.main}" stroke-width="3.4" stroke-linejoin="round"`,
      ),
  },
  {
    id: "burr",
    name: "Burr",
    slot: "clinger",
    styles: ["spooky", "garden"],
    dye: "cocoa",
    view: [0, 0, 24],
    draw: (c) =>
      shape(
        starPath(0, 0, 17, 0, 10, 0.56),
        c.main,
        `stroke="${c.main}" stroke-width="2" stroke-linejoin="round"`,
      ) + disc(0, 0, 6, c.dark),
  },
  {
    id: "spider",
    name: "Spider",
    slot: "clinger",
    styles: ["spooky"],
    dye: "lint",
    view: [0, 0, 26],
    draw: (c, p) =>
      stroke(
        [-1, 1]
          .map(
            (s) =>
              `M${s * 6},0 L${s * 17},-10 M${s * 7},3 L${s * 20},1 M${s * 7},6 L${s * 18},11 M${s * 5},9 L${s * 12},18`,
          )
          .join(" "),
        p.felt.night,
        2.6,
      ) +
      disc(0, 4, 10, p.felt.night) +
      disc(0, -8, 6.5, p.felt.night) +
      disc(-2.6, -9, 1.7, c.light) +
      disc(2.6, -9, 1.7, c.light),
  },
  {
    id: "pompom",
    name: "Pom-pom",
    slot: "clinger",
    styles: ["silly", "cozy"],
    dye: "teal",
    view: [0, 0, 24],
    draw: (c) => pom(0, 0, 17, c.main),
  },
  {
    id: "heart",
    name: "Heart",
    slot: "clinger",
    styles: ["cozy", "fancy"],
    dye: "coral",
    view: [0, 0, 24],
    draw: (c) =>
      shape(
        `M0,15 C-24,-2 -15,-20 0,-9 C15,-20 24,-2 0,15 Z`,
        c.main,
        `stroke="${c.main}" stroke-width="3" stroke-linejoin="round"`,
      ),
  },
  {
    id: "feather",
    name: "Feather",
    slot: "clinger",
    styles: ["fancy", "silly"],
    dye: "teal",
    view: [0, 0, 26],
    draw: (c) =>
      shape(`M-13,15 C-19,-7 -4,-23 15,-19 C17,0 5,16 -13,15 Z`, c.main) +
      stroke(
        "M-17,20 L10,-14 M-4,4 L-10,-4 M2,-3 L-3,-12 M-2,2 L8,4",
        c.dark,
        2.3,
      ),
  },
  {
    id: "snowflake",
    name: "Snowflake",
    slot: "clinger",
    styles: ["cozy"],
    dye: "cotton",
    view: [0, 0, 24],
    draw: (c) =>
      stroke(
        [0, 60, 120]
          .map((turn) => {
            const a = (turn * Math.PI) / 180;
            const x = 17 * Math.sin(a);
            const y = -17 * Math.cos(a);
            return `M${pts(-x, -y)} L${pts(x, y)}`;
          })
          .join(" "),
        c.main,
        4,
      ) + disc(0, 0, 4.5, c.light),
  },
];

/** @type {Item[]} */
const SEATS = [
  {
    id: "cushion",
    name: "Cushion",
    slot: "seat",
    styles: ["cozy"],
    dye: "coral",
    view: [0, 116, 132],
    behind: (c, p) =>
      pom(-108, 138, 10, p.felt.cream) +
      pom(108, 138, 10, p.felt.cream) +
      shape(
        `M-108,98 C-116,86 -104,78 -90,82 L90,82 C104,78 116,86 108,98 L112,128 C114,142 102,146 90,144 L-90,144 C-102,146 -114,142 -112,128 Z`,
        c.main,
      ) +
      stitch("M-100,122 L100,122", c.dark) +
      button(0, 134, 6.5, c.dark, c.light),
    draw: () => "",
  },
  {
    id: "stool",
    name: "Velvet stool",
    slot: "seat",
    styles: ["fancy"],
    dye: "violet",
    view: [0, 122, 120],
    behind: (c, p) =>
      shape(
        `M-64,112 L-48,112 L-52,156 L-62,156 Z M64,112 L48,112 L52,156 L62,156 Z`,
        p.felt.wood,
      ) +
      box(-84, 86, 168, 30, 15, c.main) +
      box(-84, 108, 168, 9, 4.5, p.felt.gold) +
      [-60, -30, 0, 30, 60]
        .map((x) => stroke(`M${x},118 L${x},128`, p.felt.gold, 3.4))
        .join(""),
    draw: () => "",
  },
  {
    id: "skateboard",
    name: "Skateboard",
    slot: "seat",
    styles: ["sporty"],
    dye: "teal",
    view: [0, 122, 132],
    behind: (c, p) =>
      disc(-72, 136, 12, p.felt.cream) +
      disc(72, 136, 12, p.felt.cream) +
      disc(-72, 136, 4.5, c.dark) +
      disc(72, 136, 4.5, c.dark) +
      shape(
        `M-122,96 C-114,110 -102,114 -90,114 L90,114 C102,114 114,110 122,96 L127,103 C118,123 104,128 90,128 L-90,128 C-104,128 -118,123 -127,103 Z`,
        c.main,
      ) +
      stroke("M-84,121 L84,121", c.light, 4),
    draw: () => "",
  },
  {
    id: "cloud",
    name: "Cloud",
    slot: "seat",
    styles: ["starry"],
    dye: "cotton",
    view: [0, 116, 128],
    behind: (c) =>
      disc(-74, 116, 30, c.main) +
      disc(-34, 102, 36, c.main) +
      disc(24, 100, 40, c.main) +
      disc(72, 114, 32, c.main) +
      box(-100, 112, 200, 34, 17, c.main),
    draw: (c) => disc(-52, 122, 18, c.main) + disc(46, 124, 20, c.main),
  },
  {
    id: "flowerpot",
    name: "Flowerpot",
    slot: "seat",
    styles: ["garden"],
    dye: "orange",
    view: [0, 118, 110],
    draw: (c) =>
      shape(`M-70,100 L70,100 L58,158 L-58,158 Z`, c.dark) +
      box(-82, 84, 164, 24, 9, c.main) +
      stitch("M-70,96 L70,96", c.light),
  },
  {
    id: "swimRing",
    name: "Swim ring",
    slot: "seat",
    styles: ["sunny"],
    dye: "coral",
    view: [0, 102, 132],
    behind: (c) => oval(0, 98, 122, 34, c.dark),
    draw: (c, p) =>
      shape(
        `M-122,98 A122,34 0 0 0 122,98 L88,98 A88,17 0 0 1 -88,98 Z`,
        c.main,
      ) +
      shape(
        `M-66,109 L-90,121 A122,34 0 0 0 -52,129 L-38,113 Z M66,109 L90,121 A122,34 0 0 1 52,129 L38,113 Z`,
        p.felt.white,
      ),
  },
  {
    id: "cauldron",
    name: "Cauldron",
    slot: "seat",
    styles: ["spooky"],
    dye: "lime",
    view: [0, 122, 116],
    behind: (c, p) =>
      shape(
        `M-58,150 L-44,150 L-48,168 L-58,168 Z M58,150 L44,150 L48,168 L58,168 Z`,
        p.felt.night,
      ) + oval(0, 92, 92, 16, c.dark),
    draw: (c, p) =>
      shape(
        `M-90,94 C-98,150 -42,162 0,162 C42,162 98,150 90,94 Z`,
        p.felt.night,
      ) +
      box(-100, 86, 200, 16, 8, mix(p.felt.night, p.felt.white, 0.16)) +
      disc(-60, 82, 9, c.main) +
      disc(-36, 74, 5.5, c.main) +
      disc(60, 80, 7.5, c.main) +
      disc(78, 70, 4.5, c.light),
  },
  {
    id: "giftBox",
    name: "Gift box",
    slot: "seat",
    styles: ["silly"],
    dye: "pink",
    view: [0, 126, 116],
    behind: (c, p) =>
      box(-80, 100, 160, 62, 8, c.main) +
      box(-13, 100, 26, 62, 0, p.felt.gold) +
      box(-90, 88, 180, 24, 9, c.dark) +
      box(-13, 88, 26, 24, 0, p.felt.gold),
    draw: () => "",
  },
];

/**
 * Returns a thing drawn larger about a point, its picture's frame with it.
 *
 * @param {Item} item
 * @param {number} by
 * @param {number} cx
 * @param {number} cy
 * @returns {Item}
 */
function grown(item, by, cx, cy) {
  if (item.fitted) return item;
  const about = `translate(${cx} ${cy}) scale(${by}) translate(${-cx} ${-cy})`;
  const { behind } = item;
  return {
    ...item,
    view: [
      cx + (item.view[0] - cx) * by,
      cy + (item.view[1] - cy) * by,
      item.view[2] * by,
    ],
    draw: (c, p) => group(about, item.draw(c, p)),
    ...(behind ? { behind: (c, p) => group(about, behind(c, p)) } : {}),
  };
}

/** Every thing a fuzzball can wear, in the order its shelf shows it. */
export const ITEMS = [
  ...HATS.map((hat) => grown(hat, 1.2, 0, -70)),
  ...GLASSES.map((glasses) => grown(glasses, 1.12, 0, -6)),
  ...NECK,
  ...FACE,
  ...CLINGERS,
  ...SEATS.map((seat) => grown(seat, 1, 0, 0)),
];

/** Every thing a fuzzball can wear, by its id. */
export const ITEM = Object.fromEntries(ITEMS.map((item) => [item.id, item]));

/** The slots, in the order their things are drawn over the fuzzball. */
export const SLOTS = /** @type {const} */ ([
  "seat",
  "neck",
  "face",
  "glasses",
  "hat",
  "clinger",
]);

/**
 * Returns the things of one slot.
 *
 * @param {Slot} slot
 * @returns {Item[]}
 */
export function itemsOf(slot) {
  return ITEMS.filter((item) => item.slot === slot);
}
