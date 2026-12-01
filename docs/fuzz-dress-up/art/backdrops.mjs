/**
 * The 9 backdrops a fuzzball can stand before, each a felt scene 400 units
 * square with its middle at the origin, drawn at dusk in a dark palette and by
 * day in a light one.
 */

import {
  box,
  deeperFor,
  disc,
  mix,
  oval,
  pom,
  pts,
  shape,
  star,
  stitch,
  stroke,
} from "./kit.mjs";

/** @import { Palette } from "./palette.mjs" */
/** @import { Style } from "./wardrobe.mjs" */

/**
 * @typedef {object} Backdrop
 * @property {string} id
 * @property {string} name
 * @property {Style[]} styles
 * @property {(p: Palette) => string} draw
 */

/** A rectangle the whole backdrop wide, from one height to another. */
const across = (
  /** @type {number} */ from,
  /** @type {number} */ to,
  /** @type {string} */ fill,
) =>
  `<rect x="-200" y="${from}" width="400" height="${to - from}" fill="${fill}"/>`;

/**
 * Chooses between a color for dusk and one for day.
 *
 * @param {Palette} p
 * @param {string} dusk
 * @param {string} day
 * @returns {string}
 */
const tone = (p, dusk, day) => (p.mode === "dark" ? dusk : day);

/** Draws a pine tree of 3 felt triangles. */
const pine = (
  /** @type {number} */ x,
  /** @type {number} */ y,
  /** @type {number} */ size,
  /** @type {string} */ fill,
  /** @type {string} */ trunk,
) =>
  box(x - size * 0.09, y - size * 0.2, size * 0.18, size * 0.3, 2, trunk) +
  [0, 1, 2]
    .map((i) => {
      const top = y - size * (1.25 - i * 0.3);
      const half = size * (0.3 + i * 0.12);
      return shape(
        `M${pts(x, top)} L${pts(x + half, top + size * 0.52)} L${pts(x - half, top + size * 0.52)} Z`,
        fill,
        `stroke="${fill}" stroke-width="5" stroke-linejoin="round"`,
      );
    })
    .join("");

/** @type {Backdrop[]} */
const LIST = [
  {
    id: "plain",
    name: "Plain",
    styles: [],
    draw: (p) =>
      across(-200, 200, p.well) +
      across(118, 200, tone(p, "#1c2f4f", "#d6dde7")) +
      stitch("M-184,118 L184,118", tone(p, "#2c426a", "#c2cbd8")),
  },
  {
    id: "beach",
    name: "Beach",
    styles: ["sunny"],
    draw: (p) =>
      across(-200, 40, tone(p, "#263a66", "#bfe6fa")) +
      disc(104, tone(p, 30, -84), 46, tone(p, "#f3a65a", "#ffd23f")) +
      across(30, 100, tone(p, "#2a6f8f", "#58b8e0")) +
      stitch(
        "M-170,52 L-96,52 M-40,66 L60,66 M96,48 L176,48",
        tone(p, "#6fb6cf", "#d3f0fc"),
        3,
        "14 10",
      ) +
      shape(
        `M-200,96 Q-90,78 20,92 T200,88 L200,200 L-200,200 Z`,
        tone(p, "#8d7852", "#f2dfae"),
      ) +
      stitch(
        "M-150,150 L-110,150 M70,166 L120,166 M-30,178 L10,178",
        tone(p, "#75633f", "#dcc48a"),
      ) +
      star(-150, 124, 13, tone(p, "#d98a6a", "#f08a5d"), 12) +
      shape(
        `M-200,-200 L-96,-200 C-128,-176 -160,-150 -200,-104 Z`,
        tone(p, "#2f6b55", "#4fae6a"),
      ) +
      shape(
        `M-200,-200 L-150,-200 C-130,-150 -150,-110 -200,-64 Z`,
        tone(p, "#3a7f63", "#66c07c"),
      ),
  },
  {
    id: "snow",
    name: "Snowy hill",
    styles: ["cozy"],
    draw: (p) =>
      across(-200, 200, tone(p, "#1f2f52", "#cfe3f4")) +
      oval(-90, 150, 260, 120, tone(p, "#50648a", "#e6eef6")) +
      pine(
        -140,
        60,
        76,
        tone(p, "#2f6b55", "#3f8f63"),
        tone(p, "#4a3a34", "#8e5d38"),
      ) +
      pine(
        150,
        76,
        58,
        tone(p, "#2a5f4c", "#52a070"),
        tone(p, "#4a3a34", "#8e5d38"),
      ) +
      oval(70, 210, 320, 120, tone(p, "#c9d6e8", "#ffffff")) +
      [
        [-160, -150, 4],
        [-90, -110, 3],
        [-20, -168, 4],
        [60, -130, 3],
        [130, -160, 4],
        [170, -70, 3],
        [-176, -40, 3],
        [110, -30, 3.5],
        [-120, -10, 3],
      ]
        .map(([x, y, r]) => disc(x, y, r, tone(p, "#e8f0fa", "#ffffff")))
        .join(""),
  },
  {
    id: "stage",
    name: "On stage",
    styles: ["fancy"],
    draw: (p) => {
      const curtain = tone(p, "#8f2f45", "#cf4a57");
      const fold = tone(p, "#6f2236", "#b03a48");
      const drape = (/** @type {number} */ s) =>
        shape(
          `M${s * 200},-200 L${s * 118},-200 C${s * 130},-80 ${s * 112},20 ${s * 132},118 L${s * 200},118 Z`,
          curtain,
        ) +
        stroke(
          `M${s * 150},-190 C${s * 158},-80 ${s * 146},20 ${s * 160},112 M${s * 178},-190 C${s * 184},-80 ${s * 176},20 ${s * 186},112`,
          fold,
          5,
        );
      return (
        across(-200, 200, tone(p, "#2a1f3d", "#f1e4d3")) +
        disc(0, -6, 150, tone(p, "#3b2f55", "#fff6df")) +
        across(118, 200, tone(p, "#5a4034", "#c79a6b")) +
        stitch(
          "M-200,146 L200,146 M-200,174 L200,174",
          tone(p, "#4a3329", "#b08556"),
          2.4,
          "30 8",
        ) +
        drape(-1) +
        drape(1) +
        stroke(
          [-175, -125, -75, -25, 25, 75, 125, 175]
            .map((x) => `M${x},-182 l0.01 0`)
            .join(" "),
          fold,
          58,
        ) +
        across(-200, -178, fold)
      );
    },
  },
  {
    id: "moonlit",
    name: "Moonlit night",
    styles: ["spooky"],
    draw: (p) => {
      const tree = tone(p, "#0c1329", "#232d55");
      const bat = (
        /** @type {number} */ x,
        /** @type {number} */ y,
        /** @type {number} */ s,
      ) =>
        shape(
          `M${pts(x - 16 * s, y - 3 * s)} Q${pts(x - 8 * s, y - 9 * s, x, y)} Q${pts(x + 8 * s, y - 9 * s, x + 16 * s, y - 3 * s)} Q${pts(x + 8 * s, y - 1 * s, x + 5 * s, y + 5 * s)} Q${pts(x, y + 1 * s, x - 5 * s, y + 5 * s)} Q${pts(x - 8 * s, y - 1 * s, x - 16 * s, y - 3 * s)} Z`,
          tree,
        );
      return (
        across(-200, 200, tone(p, "#141d3a", "#3a4a7c")) +
        disc(-98, -98, 56, tone(p, "#f3e6b0", "#fff2bf")) +
        disc(-116, -112, 9, tone(p, "#e2d294", "#f2e2a2")) +
        disc(-80, -78, 6, tone(p, "#e2d294", "#f2e2a2")) +
        oval(-110, 190, 240, 110, tone(p, "#24304f", "#55679c")) +
        oval(120, 200, 230, 100, tone(p, "#1b2542", "#46578a")) +
        stroke(
          "M150,120 C146,60 152,10 146,-40 M148,10 C170,-10 180,-30 184,-56 M148,-20 C128,-36 120,-56 118,-76 M170,-18 L190,-20",
          tree,
          9,
        ) +
        bat(40, -130, 1) +
        bat(96, -96, 0.7) +
        bat(-10, -156, 0.6)
      );
    },
  },
  {
    id: "field",
    name: "Playing field",
    styles: ["sporty"],
    draw: (p) =>
      across(-200, 0, tone(p, "#1d3158", "#bfe0f7")) +
      across(-36, 8, tone(p, "#31456f", "#8fb4d6")) +
      [-180, -140, -100, -60, -20, 20, 60, 100, 140, 180]
        .map((x, i) =>
          shape(
            `M${x - 14},-36 L${x + 14},-36 L${x},-12 Z`,
            [p.dyes.coral.main, p.dyes.gold.main, p.dyes.blue.main][i % 3],
          ),
        )
        .join("") +
      across(8, 200, tone(p, "#2f7a4c", "#62b565")) +
      [-200, -120, -40, 40, 120]
        .map(
          (x) =>
            `<rect x="${x}" y="8" width="40" height="192" fill="${tone(p, "#2a6d44", "#56a85a")}"/>`,
        )
        .join("") +
      stroke(
        "M-200,60 L200,60 M-70,60 A70,22 0 0 0 70,60",
        tone(p, "#cfe5d8", "#ffffff"),
        4.5,
      ),
  },
  {
    id: "party",
    name: "Party",
    styles: ["silly"],
    draw: (p) => {
      const inks = ["coral", "gold", "teal", "pink", "blue", "lime"].map(
        (id) => p.dyes[id].main,
      );
      const balloon = (
        /** @type {number} */ x,
        /** @type {number} */ y,
        /** @type {string} */ fill,
      ) =>
        stroke(
          `M${x},${y + 34} C${x - 8},${y + 70} ${x + 8},${y + 100} ${x},${y + 140}`,
          tone(p, "#7d78a8", "#b9a3ad"),
          2.4,
        ) +
        oval(x, y, 27, 33, fill) +
        shape(
          `M${x - 6},${y + 37} L${x + 6},${y + 37} L${x},${y + 30} Z`,
          fill,
        );
      return (
        across(-200, 200, tone(p, "#2b2553", "#ffeef4")) +
        across(118, 200, tone(p, "#3a3170", "#ffd9e6")) +
        stroke(
          "M-200,-166 Q0,-116 200,-166",
          tone(p, "#7d78a8", "#b9a3ad"),
          3,
        ) +
        [-168, -126, -84, -42, 0, 42, 84, 126, 168]
          .map((x, i) => {
            const y = -166 + 50 * (1 - (x / 200) ** 2) - 2;
            return shape(
              `M${x - 15},${pts(y)} L${x + 15},${pts(y)} L${x},${pts(y + 32)} Z`,
              inks[i % inks.length],
              `stroke="${inks[i % inks.length]}" stroke-width="3" stroke-linejoin="round"`,
            );
          })
          .join("") +
        balloon(-158, -30, inks[0]) +
        balloon(-122, 0, inks[2]) +
        balloon(160, -24, inks[3]) +
        [
          [-60, -70, 0],
          [70, -86, 1],
          [112, 36, 2],
          [-96, 84, 3],
          [20, -52, 4],
          [-170, 150, 5],
          [150, 150, 1],
          [60, 172, 0],
          [-40, 160, 2],
          [128, -64, 5],
        ]
          .map(([x, y, i]) => box(x, y, 9, 9, 2.5, inks[i], x * 3))
          .join("")
      );
    },
  },
  {
    id: "space",
    name: "Outer space",
    styles: ["starry"],
    draw: (p) =>
      across(-200, 200, tone(p, "#0c1230", "#2a336d")) +
      [
        [-160, -160, 9],
        [-60, -130, 6],
        [40, -170, 8],
        [150, -40, 7],
        [-170, -30, 6],
        [176, -150, 6],
      ]
        .map(([x, y, r], i) => star(x, y, r, "#f6f1c9", i * 20))
        .join("") +
      [
        [-110, -80],
        [-10, -100],
        [90, -120],
        [130, -90],
        [-140, 40],
        [170, 30],
        [-30, -180],
      ]
        .map(([x, y]) => disc(x, y, 2.6, "#f6f1c9"))
        .join("") +
      disc(112, -112, 34, "#e58a5c") +
      stroke("M62,-100 Q112,-136 164,-124", "#f3c9a0", 7) +
      disc(-150, -100, 15, "#6fb3d9") +
      disc(0, 560, 460, tone(p, "#6b7690", "#b7c0d6")) +
      oval(-120, 150, 30, 9, tone(p, "#58627a", "#9aa5bf")) +
      oval(110, 140, 22, 7, tone(p, "#58627a", "#9aa5bf")) +
      oval(30, 178, 36, 10, tone(p, "#58627a", "#9aa5bf")),
  },
  {
    id: "meadow",
    name: "Meadow",
    styles: ["garden"],
    draw: (p) => {
      const bloom = (
        /** @type {number} */ x,
        /** @type {number} */ y,
        /** @type {string} */ fill,
      ) =>
        stroke(`M${x},${y} L${x},${y + 30}`, tone(p, "#3f8f5c", "#3f9a4c"), 4) +
        pom(x, y, 11, fill, 6) +
        disc(x, y, 4, p.felt.gold);
      return (
        across(-200, 200, tone(p, "#20355c", "#c9e9fb")) +
        disc(-120, -124, 26, tone(p, "#5d74a0", "#ffffff")) +
        disc(-88, -116, 32, tone(p, "#5d74a0", "#ffffff")) +
        disc(-52, -122, 24, tone(p, "#5d74a0", "#ffffff")) +
        disc(120, -150, 20, tone(p, "#5d74a0", "#ffffff")) +
        disc(146, -144, 26, tone(p, "#5d74a0", "#ffffff")) +
        oval(-120, 170, 260, 130, tone(p, "#2b6b4a", "#7cc46a")) +
        oval(130, 200, 280, 130, tone(p, "#235a3e", "#68b55a")) +
        bloom(-160, 96, p.dyes.pink.main) +
        bloom(-126, 126, p.dyes.gold.main) +
        bloom(150, 110, p.dyes.coral.main) +
        bloom(176, 140, p.dyes.violet.main) +
        bloom(118, 150, p.felt.white)
      );
    },
  },
];

/** Every backdrop, by its id, in the order a shelf shows them. */
export const BACKDROPS = Object.fromEntries(LIST.map((b) => [b.id, b]));

/** The contrast a fuzzball's fur must reach against what is behind it. */
export const FUR_STANDS_OUT = 3;

/**
 * Draws the Plain backdrop behind fur of a color: as it is, or a tone deeper
 * where pale fur would not stand out from it.
 *
 * @param {Palette} p
 * @param {string} fur The fur's main color.
 * @returns {string}
 */
export function plainBehind(p, fur) {
  const share = deeperFor(
    (deep) => mix(p.well, p.text, deep),
    [fur],
    FUR_STANDS_OUT,
  );
  if (!share) return BACKDROPS.plain.draw(p);
  const wall = mix(p.well, p.text, share);
  return (
    across(-200, 200, wall) +
    across(118, 200, mix(wall, p.text, 0.14)) +
    stitch("M-184,118 L184,118", mix(wall, p.text, 0.3))
  );
}
