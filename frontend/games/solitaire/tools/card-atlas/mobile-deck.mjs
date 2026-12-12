/**
 * Draws the mobile deck's flat faces, whose rank and suit fill the strips a
 * fanned card leaves showing, and the plain backs every deck is given.
 *
 * Coordinates are design units on the 220 x 307 frame, origin top left.
 */
import { Resvg } from "@resvg/resvg-js";

import {
  DESIGN_FRAME_H,
  DESIGN_FRAME_W,
  drawEach,
  drawFrame,
} from "./raster.mjs";
import {
  assertIndicesAreClear,
  assertSuitColorsAreLegible,
} from "./mobile-checks.mjs";
import { COLORS, bodyArt, indexOf } from "./mobile-layout.mjs";
import { FONT, RANKS, SUITS } from "./mobile-marks.mjs";

/** @import { Frame } from "./raster.mjs" */
/** @import { Rank, Suit } from "./mobile-marks.mjs" */

/**
 * The colours of the two plain backs, by frame name, which
 * `src/ui/app/styles/_palette.scss` mirrors for the settings drawer's preview.
 */
const BACKS = {
  "card-back-blue": { field: "#1d4f9f", lattice: "#2a62b8" },
  "card-back-red": { field: "#a3172b", lattice: "#b92a3f" },
};

/**
 * Wraps a frame's elements in an SVG document of the design frame size.
 *
 * @param {string} content
 * @returns {string}
 */
function frameSvg(content) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg"` +
    ` width="${DESIGN_FRAME_W}" height="${DESIGN_FRAME_H}"` +
    ` viewBox="0 0 ${DESIGN_FRAME_W} ${DESIGN_FRAME_H}">${content}</svg>`
  );
}

/**
 * Returns the SVG of one card face.
 *
 * @param {Suit} suit
 * @param {Rank} rank
 * @returns {string}
 */
function faceSvg(suit, rank) {
  const index = indexOf(suit, rank);
  return frameSvg(
    `<rect width="${DESIGN_FRAME_W}" height="${DESIGN_FRAME_H}" rx="1.5"` +
      ` fill="${COLORS.paper}"/>` +
      index.rank.svg +
      index.columnPip.svg +
      index.stripPip.svg +
      bodyArt(suit, rank).svg,
  );
}

/**
 * Returns the SVG of a back: a flat field with a light inset border, which is
 * all a face-down card in a column shows, and a quiet lattice inside it.
 *
 * @param {{field: string, lattice: string}} colors
 * @returns {string}
 */
function backSvg(colors) {
  const inset = 7;
  return frameSvg(
    `<defs><pattern id="lattice" width="16" height="16"` +
      ` patternUnits="userSpaceOnUse" patternTransform="rotate(45)">` +
      `<rect width="16" height="16" fill="${colors.field}"/>` +
      `<rect width="8" height="8" fill="${colors.lattice}"/>` +
      `</pattern></defs>` +
      `<rect width="${DESIGN_FRAME_W}" height="${DESIGN_FRAME_H}" rx="1.5"` +
      ` fill="${colors.field}"/>` +
      `<rect x="${inset}" y="${inset}" width="${DESIGN_FRAME_W - 2 * inset}"` +
      ` height="${DESIGN_FRAME_H - 2 * inset}" rx="6" fill="url(#lattice)"` +
      ` stroke="${COLORS.paper}" stroke-width="4"/>`,
  );
}

/** The whole design frame, which every face and back fills. */
const FRAME_BOX = { x: 0, y: 0, w: DESIGN_FRAME_W, h: DESIGN_FRAME_H };

/**
 * Draws the mobile deck's faces at a density, after checking that its layout
 * and colours keep every index legible.
 *
 * @param {number} artScale Texels per design unit.
 * @returns {Promise<Frame[]>}
 */
export async function drawMobileFaces(artScale) {
  assertIndicesAreClear();
  assertSuitColorsAreLegible();

  return drawEach(mobileFaces(), ({ name, svg }) =>
    drawFrame(name, svg, FRAME_BOX, artScale, FONT),
  );
}

/**
 * Returns every face of the mobile deck, by frame name, as an SVG document.
 *
 * @returns {{name: string, svg: string}[]}
 */
function mobileFaces() {
  return SUITS.flatMap((suit) =>
    RANKS.map((rank) => ({
      name: `card-${suit.name}-${rank.name}`,
      svg: faceSvg(suit, rank),
    })),
  );
}

/**
 * Returns the faces and plain backs, by frame name, as SVG documents a browser
 * can draw at any size on its own: each rank set as paths, since an SVG drawn
 * as an image cannot load a font.
 *
 * @returns {Record<string, string>}
 */
export function mobileFrameVectors() {
  assertIndicesAreClear();
  assertSuitColorsAreLegible();

  const frames = [
    ...mobileFaces(),
    ...Object.entries(BACKS).map(([name, colors]) => ({
      name,
      svg: backSvg(colors),
    })),
  ];
  return Object.fromEntries(
    frames.map(({ name, svg }) => [
      name,
      // resvg writes the document back out with its text turned to outlines.
      new Resvg(svg, { font: FONT }).toString(),
    ]),
  );
}

/**
 * Draws the plain backs at a density.
 *
 * @param {number} artScale Texels per design unit.
 * @returns {Promise<Frame[]>}
 */
export async function drawPlainBacks(artScale) {
  return drawEach(Object.entries(BACKS), ([name, colors]) =>
    drawFrame(name, backSvg(colors), FRAME_BOX, artScale),
  );
}
