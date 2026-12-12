/**
 * Holds the mobile deck's suits, ranks, font and pips, and fits a rank or a
 * pip into a box by the ink it is measured to cover.
 *
 * A mark is measured in its own units; the boxes it is fitted into are the
 * caller's.
 */
import { Resvg } from "@resvg/resvg-js";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** @import { Box } from "./raster.mjs" */

/**
 * A suit, by frame name, with the colour it is drawn in.
 *
 * @typedef {{name: "clubs" | "diamonds" | "hearts" | "spades", color: "red" | "black"}} Suit
 */

/**
 * A rank, by frame name, with the index it shows.
 *
 * @typedef {{name: string, label: string}} Rank
 */

/**
 * An SVG element, and where its ink lands.
 *
 * @typedef {{svg: string, ink: Box}} Mark
 */

/** The face the ranks are drawn in, loaded from the tool rather than the system. */
export const FONT = {
  fontFiles: [
    join(
      dirname(fileURLToPath(import.meta.url)),
      "fonts/BarlowCondensed-Bold.ttf",
    ),
  ],
  loadSystemFonts: false,
  defaultFontFamily: "Barlow Condensed",
};

const FONT_FAMILY = "Barlow Condensed";
const FONT_WEIGHT = 700;

/**
 * The suits, with the colour each is drawn in.
 *
 * @type {readonly Suit[]}
 */
export const SUITS = [
  { name: "clubs", color: "black" },
  { name: "diamonds", color: "red" },
  { name: "hearts", color: "red" },
  { name: "spades", color: "black" },
];

/**
 * The ranks, by frame name, with the index each shows.
 *
 * @type {readonly Rank[]}
 */
export const RANKS = [
  { name: "ace", label: "A" },
  { name: "2", label: "2" },
  { name: "3", label: "3" },
  { name: "4", label: "4" },
  { name: "5", label: "5" },
  { name: "6", label: "6" },
  { name: "7", label: "7" },
  { name: "8", label: "8" },
  { name: "9", label: "9" },
  { name: "10", label: "10" },
  { name: "jack", label: "J" },
  { name: "queen", label: "Q" },
  { name: "king", label: "K" },
];

/**
 * Each suit's pip, drawn about a 100 x 100 box: solid shapes with no outline,
 * which stay recognizable a few pixels across.
 */
const PIP_PATHS = {
  hearts:
    "M50 100 C34 86 0 62 0 30 C0 12 13 0 28 0 C39 0 46 6 50 15" +
    " C54 6 61 0 72 0 C87 0 100 12 100 30 C100 62 66 86 50 100 Z",
  // Wider than a playing card's usual diamond, which reads smaller than the
  // other suits at the size of an index.
  diamonds: "M50 0 L94 50 L50 100 L6 50 Z",
  spades:
    "M50 0 C62 18 100 40 100 64 C100 80 88 90 74 90 C64 90 57 85 54 79" +
    " C55 89 59 95 68 100 L32 100 C41 95 45 89 46 79" +
    " C43 85 36 90 26 90 C12 90 0 80 0 64 C0 40 38 18 50 0 Z",
  clubs:
    "M50 0 C64 0 74 10 74 24 C74 30 72 35 69 39 C72 37 76 36 80 36" +
    " C92 36 100 46 100 58 C100 70 92 80 80 80 C68 80 59 74 55 67" +
    " C56 82 60 92 68 100 L32 100 C40 92 44 82 45 67" +
    " C41 74 32 80 20 80 C8 80 0 70 0 58 C0 46 8 36 20 36" +
    " C24 36 28 37 31 39 C28 35 26 30 26 24 C26 10 36 0 50 0 Z",
};

/** Pixels per design unit when measuring a mark's ink. */
const MEASURE_PPU = 4;

/**
 * Returns the ink bounds of an SVG fragment, in its own units, by rendering it
 * alone.
 *
 * @param {string} fragment SVG elements, within (-100, -200) to (300, 200).
 * @returns {Box} The bounds.
 */
function measureInk(fragment) {
  const size = 400 * MEASURE_PPU;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"` +
    ` viewBox="-100 -200 400 400">${fragment}</svg>`;
  const { pixels, width, height } = new Resvg(svg, { font: FONT }).render();

  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (pixels[(y * width + x) * 4 + 3] === 0) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  if (right < 0) throw new Error(`Nothing drawn by ${fragment}`);
  return {
    x: left / MEASURE_PPU - 100,
    y: top / MEASURE_PPU - 200,
    w: (right + 1 - left) / MEASURE_PPU,
    h: (bottom + 1 - top) / MEASURE_PPU,
  };
}

/**
 * Returns a rank set at 100 units with its baseline on the origin.
 *
 * @param {string} label
 * @returns {string}
 */
function rankText(label) {
  return (
    `<text x="0" y="0" font-family="${FONT_FAMILY}"` +
    ` font-weight="${FONT_WEIGHT}" font-size="100">${label}</text>`
  );
}

/** The cap height of the font at 100 units, measured off a flat-topped letter. */
const CAP_H = -measureInk(rankText("H")).y;

/** Each rank's ink at 100 units, measured once. */
const RANK_INK = new Map(
  RANKS.map((rank) => [rank.label, measureInk(rankText(rank.label))]),
);

/** Each pip's ink as drawn, measured once. */
const PIP_INK = new Map(
  Object.entries(PIP_PATHS).map(([suit, d]) => [
    suit,
    measureInk(`<path d="${d}"/>`),
  ]),
);

/**
 * Returns a rank fitted into a box: at a cap height, or smaller where its tail
 * would leave the box, top-aligned, centred across, and narrowed where it is
 * too wide.
 *
 * @param {string} label The rank's index.
 * @param {Box} box Where its ink must stay.
 * @param {string} color The fill.
 * @param {number} capH The cap height to draw it at.
 * @returns {Mark}
 */
export function fittedRank(label, box, color, capH) {
  const ink = RANK_INK.get(label);
  if (!ink) throw new Error(`No rank "${label}"`);
  // The ink's top is the cap line, give or take an overshoot, so scaling the
  // cap to capH scales the whole glyph to match.
  const scaleY = Math.min(capH / CAP_H, box.h / ink.h);
  const scaleX = Math.min(scaleY, box.w / ink.w);
  const landed = centredIn(
    { ...box, h: ink.h * scaleY },
    ink.w * scaleX,
    ink.h * scaleY,
  );
  return {
    svg:
      `<g transform="translate(${landed.x - ink.x * scaleX}` +
      ` ${landed.y - ink.y * scaleY}) scale(${scaleX} ${scaleY})"` +
      ` fill="${color}">${rankText(label)}</g>`,
    ink: landed,
  };
}

/**
 * Returns a suit's pip fitted into a box, as large as it fits and centred.
 *
 * @param {Suit["name"]} suit
 * @param {Box} box Where the pip goes.
 * @param {string} color The fill.
 * @returns {Mark}
 */
export function fittedPip(suit, box, color) {
  const ink = PIP_INK.get(suit);
  if (!ink) throw new Error(`No suit "${suit}"`);
  const scale = Math.min(box.w / ink.w, box.h / ink.h);
  const landed = centredIn(box, ink.w * scale, ink.h * scale);
  return {
    svg:
      `<path transform="translate(${landed.x - ink.x * scale}` +
      ` ${landed.y - ink.y * scale}) scale(${scale})"` +
      ` fill="${color}" d="${PIP_PATHS[suit]}"/>`,
    ink: landed,
  };
}

/**
 * Returns a box of a given size centred in another.
 *
 * @param {Box} box
 * @param {number} w
 * @param {number} h
 * @returns {Box}
 */
export function centredIn(box, w, h) {
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}
