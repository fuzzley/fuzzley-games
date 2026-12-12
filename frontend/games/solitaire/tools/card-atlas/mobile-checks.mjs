/**
 * Fails the atlas build where the mobile deck's layout or colours would leave
 * an index hard to read.
 */
import { DESIGN_FRAME_H, DESIGN_FRAME_W } from "./raster.mjs";
import { RANKS, SUITS } from "./mobile-marks.mjs";
import {
  COLORS,
  COLUMN_STRIP_H,
  FRAME_CLEARANCE,
  STRIP_CLEARANCE,
  WASTE_STRIP_W,
  bodyArt,
  indexOf,
} from "./mobile-layout.mjs";

/** @import { Box } from "./raster.mjs" */

/** The least contrast a suit colour may have against what it is drawn on. */
const MIN_CONTRAST = 4.5;

/**
 * Returns a box's right and bottom edges.
 *
 * @param {Box} box
 * @returns {{right: number, bottom: number}}
 */
function farEdges(box) {
  return { right: box.x + box.w, bottom: box.y + box.h };
}

/**
 * Fails the build if any card's index would be covered by the card fanned over
 * it, if anything else on a face would show in a strip, or if any ink would
 * touch the frame's edge.
 */
export function assertIndicesAreClear() {
  const columnLimit = COLUMN_STRIP_H - STRIP_CLEARANCE;
  const wasteLimit = WASTE_STRIP_W - STRIP_CLEARANCE;
  const problems = [];

  for (const suit of SUITS) {
    for (const rank of RANKS) {
      const card = `${rank.name} of ${suit.name}`;
      const index = indexOf(suit, rank);
      const body = bodyArt(suit, rank).ink;

      if (farEdges(index.rank.ink).bottom > columnLimit) {
        problems.push(`${card}: rank runs past the column's strip`);
      }
      if (farEdges(index.stripPip.ink).bottom > columnLimit) {
        problems.push(`${card}: top right pip runs past the column's strip`);
      }
      if (farEdges(index.rank.ink).right > wasteLimit) {
        problems.push(`${card}: rank runs past the waste's strip`);
      }
      if (farEdges(index.columnPip.ink).right > wasteLimit) {
        problems.push(
          `${card}: pip under the rank runs past the waste's strip`,
        );
      }
      if (index.stripPip.ink.x < farEdges(index.rank.ink).right) {
        problems.push(`${card}: top right pip overlaps the rank`);
      }
      if (body.x < WASTE_STRIP_W || body.y < COLUMN_STRIP_H) {
        problems.push(`${card}: body art shows in a strip`);
      }

      /** @type {[string, Box][]} */
      const marks = [
        ["rank", index.rank.ink],
        ["pip under the rank", index.columnPip.ink],
        ["top right pip", index.stripPip.ink],
        ["body art", body],
      ];
      for (const [mark, ink] of marks) {
        const { right, bottom } = farEdges(ink);
        if (
          ink.x < FRAME_CLEARANCE ||
          ink.y < FRAME_CLEARANCE ||
          right > DESIGN_FRAME_W - FRAME_CLEARANCE ||
          bottom > DESIGN_FRAME_H - FRAME_CLEARANCE
        ) {
          problems.push(`${card}: ${mark} touches the frame's edge`);
        }
      }
    }
  }

  if (problems.length > 0) {
    throw new Error(
      `The mobile deck's layout is off:\n  ${problems.join("\n  ")}`,
    );
  }
}

/**
 * Returns a colour's relative luminance, as WCAG defines it.
 *
 * @param {string} hex The colour, as `#rrggbb`.
 * @returns {number}
 */
function luminance(hex) {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Returns the WCAG contrast ratio between two colours.
 *
 * @param {string} first
 * @param {string} second
 * @returns {number}
 */
function contrast(first, second) {
  const luminances = [luminance(first), luminance(second)];
  return (Math.max(...luminances) + 0.05) / (Math.min(...luminances) + 0.05);
}

/**
 * Fails the build if a suit colour is too faint against the paper, or against
 * the panel the large rank is drawn on.
 */
export function assertSuitColorsAreLegible() {
  const problems = [];
  for (const color of new Set(SUITS.map((suit) => suit.color))) {
    for (const [ground, hex] of /** @type {const} */ ([
      ["paper", COLORS.paper],
      ["panel", COLORS.panel[color]],
    ])) {
      const ratio = contrast(COLORS[color], hex);
      if (ratio < MIN_CONTRAST) {
        problems.push(`${color} on ${ground}: ${ratio.toFixed(2)}:1`);
      }
    }
  }
  if (problems.length > 0) {
    throw new Error(
      `Suit colours under ${MIN_CONTRAST}:1 contrast:\n  ${problems.join("\n  ")}`,
    );
  }
}
