/**
 * The colors the design is drawn in: two of the house's palettes, sampled from
 * its pictures, the fur's dyes and the felt everything else is cut from.
 */

import { FUR_STANDS_OUT, PALE, contrast, luminance, mix } from "./kit.mjs";

/**
 * @typedef {object} Dye One color fur or felt can be dyed.
 * @property {string} id
 * @property {string} name The word a player reads.
 * @property {string} main
 * @property {string} dark A shade for folds, bands and the far side.
 * @property {string} light A tint for trims and tips.
 * @property {string} [rim] The color of the thin rim its fur wears, where its
 *   main color would not stand out from the palette's plain backdrop.
 */

/**
 * @typedef {object} Palette The colors of one palette of the site.
 * @property {string} id
 * @property {string} name
 * @property {"dark" | "light"} mode
 * @property {string} page
 * @property {string} panel
 * @property {string} well
 * @property {string} raised A tile or a button on a panel.
 * @property {string} edge
 * @property {string} text
 * @property {string} dim
 * @property {string} accent
 * @property {string} onAccent
 * @property {string} good
 * @property {string} warning
 * @property {string} eye
 * @property {string} glint
 * @property {string} spark
 * @property {Record<string, string>} felt The neutral felts and trims.
 * @property {Record<string, Dye>} dyes
 * @property {string[]} dyeOrder
 */

/** The dyes' names, in the order a shelf shows them. */
const DYE_NAMES = {
  blue: "Blue",
  coral: "Coral",
  gold: "Gold",
  green: "Green",
  violet: "Violet",
  pink: "Pink",
  teal: "Teal",
  orange: "Orange",
  lime: "Lime",
  cocoa: "Cocoa",
  lint: "Lint gray",
  cotton: "Cotton white",
};

/**
 * Builds a palette's dyes from their main colors.
 *
 * @param {Record<string, string>} mains
 * @param {string} toward What a shade leans toward.
 * @param {string} tint What a tint leans toward.
 * @returns {Record<string, Dye>}
 */
function dyesOf(mains, toward, tint) {
  /** @type {Record<string, Dye>} */
  const out = {};
  for (const [id, main] of Object.entries(mains)) {
    out[id] = {
      id,
      name: DYE_NAMES[/** @type {keyof typeof DYE_NAMES} */ (id)],
      main,
      dark: mix(main, toward, 0.26),
      light: mix(main, tint, 0.42),
    };
  }
  return out;
}

/** @type {Palette} */
const MIDNIGHT = {
  id: "midnight",
  name: "Midnight blue",
  mode: "dark",
  page: "#0e1a2b",
  panel: "#192b47",
  well: "#16253f",
  raised: "#22375a",
  edge: "#2c426a",
  text: "#e4eef8",
  dim: "#93a6bf",
  accent: "#4ac2ff",
  onAccent: "#06202f",
  good: "#72d36b",
  warning: "#f8c127",
  eye: "#0d1524",
  glint: "#ffffff",
  spark: "#fff3a6",
  felt: {
    cream: "#f3e6c8",
    oat: "#dcc9a3",
    taupe: "#b79a78",
    wood: "#a8744b",
    steel: "#9fb0c6",
    night: "#3a4660",
    white: "#f6f9fd",
    gold: "#f2c53a",
    straw: "#e9cf86",
    leaf: "#62c46a",
    red: "#f0625c",
    glass: "#bfe6ff",
  },
  dyes: dyesOf(
    {
      blue: "#72aeff",
      coral: "#ff7b70",
      gold: "#f2cb44",
      green: "#72d36b",
      violet: "#b892ff",
      pink: "#f47fb9",
      teal: "#45cfc0",
      orange: "#ff9d4d",
      lime: "#c3e45a",
      cocoa: "#c08d68",
      lint: "#aab6c6",
      cotton: "#f1f5fb",
    },
    "#0e1a2b",
    "#ffffff",
  ),
  dyeOrder: Object.keys(DYE_NAMES),
};

/** @type {Palette} */
const FELT = {
  id: "felt",
  name: "Classic felt",
  mode: "light",
  page: "#f3f5f7",
  panel: "#ffffff",
  well: "#e3e8ef",
  raised: "#eef1f6",
  edge: "#cdd5e0",
  text: "#17191c",
  dim: "#5d6878",
  accent: "#1668c7",
  onAccent: "#ffffff",
  good: "#288040",
  warning: "#b97700",
  eye: "#10151f",
  glint: "#ffffff",
  spark: "#e0a100",
  felt: {
    cream: "#f7ecd2",
    oat: "#dfcba4",
    taupe: "#a88a69",
    wood: "#8e5d38",
    steel: "#7d8ca1",
    night: "#2a3144",
    white: "#ffffff",
    gold: "#dba514",
    straw: "#d9b85e",
    leaf: "#2f9247",
    red: "#d5312d",
    glass: "#8fc9ee",
  },
  dyes: dyesOf(
    {
      blue: "#266ed3",
      coral: "#e0483f",
      gold: "#cf9300",
      green: "#288040",
      violet: "#8b55d2",
      pink: "#cc3187",
      teal: "#0f8f86",
      orange: "#e06a10",
      lime: "#7a9a12",
      cocoa: "#8a5a3c",
      lint: "#7f8b9b",
      cotton: "#fbfcfe",
    },
    "#17191c",
    "#ffffff",
  ),
  dyeOrder: Object.keys(DYE_NAMES),
};

/**
 * Returns a palette with a rim for each dye whose fur would not stand out
 * from the plain backdrop, in the dye's dark shade. A pale dye gets none:
 * what is behind pale fur deepens instead.
 *
 * @param {Palette} palette
 * @returns {Palette}
 */
function rimmed(palette) {
  const faint = (/** @type {Dye} */ dye) =>
    luminance(dye.main) <= PALE &&
    contrast(dye.main, palette.well) < FUR_STANDS_OUT;
  return {
    ...palette,
    dyes: Object.fromEntries(
      Object.entries(palette.dyes).map(([id, dye]) => [
        id,
        faint(dye) ? { ...dye, rim: dye.dark } : dye,
      ]),
    ),
  };
}

/** The two palettes the design draws, the site's dark default and its light. */
export const PALETTES = { midnight: rimmed(MIDNIGHT), felt: rimmed(FELT) };

/**
 * Returns a palette's dye by its id.
 *
 * @param {Palette} palette
 * @param {string} id
 * @returns {Dye}
 */
export function dyeOf(palette, id) {
  const dye = palette.dyes[id];
  if (!dye) throw new Error(`No dye called ${id}`);
  return dye;
}
