/**
 * Places the marks on a mobile deck face, the index in the strips a fanned card
 * leaves showing and the panel below and to the right of them, and holds the
 * strips, clearances and colours they are measured by.
 *
 * Coordinates are design units on the 220 x 307 frame, origin top left.
 */
import { DESIGN_FRAME_H, DESIGN_FRAME_W } from "./raster.mjs";
import { centredIn, fittedPip, fittedRank } from "./mobile-marks.mjs";

/** @import { Mark, Rank, Suit } from "./mobile-marks.mjs" */

/**
 * How much of a face-up card a fanned column leaves showing, from the top.
 *
 * Mirrors `TABLEAU_FACE_UP_OFFSET` in `src/games/common/pile_layouts.ts`.
 */
export const COLUMN_STRIP_H = 45;

/**
 * How much of a card a fanned waste leaves showing, from the left.
 *
 * Mirrors `WASTE_FAN_OFFSET_X` in `src/games/common/pile_layouts.ts`.
 */
export const WASTE_STRIP_W = 55;

/**
 * How far the index keeps from the edge of a strip, so the card laid over it
 * neither covers nor crowds it.
 */
export const STRIP_CLEARANCE = 3;

/** How far any ink keeps from the frame's edge, clear of the stamped edge. */
export const FRAME_CLEARANCE = 3;

/** How far below the frame's top edge the rank and the top right pip start. */
const INDEX_TOP = 6;

/** The colours the faces are drawn in. */
export const COLORS = {
  paper: "#ffffff",
  red: "#c8102e",
  black: "#141414",
  /** The panel behind a face's large rank, by suit colour. */
  panel: { red: "#fbe4e8", black: "#e6e8ee" },
};

/**
 * Where the index goes: a rank and a pip in the column at the left, which a
 * fanned waste leaves showing, and a second pip at the top right, so the strip
 * a fanned column leaves showing has the rank at one end and the suit at the
 * other.
 */
const INDEX = {
  /** Where the rank's ink may go, descenders included. */
  rank: {
    x: FRAME_CLEARANCE + 1,
    y: INDEX_TOP,
    w: WASTE_STRIP_W - STRIP_CLEARANCE - FRAME_CLEARANCE - 1,
    h: COLUMN_STRIP_H - STRIP_CLEARANCE - INDEX_TOP,
  },
  /** The pip under the rank. */
  columnPip: { x: 10, y: 46, w: 34, h: 34 },
  /** The pip at the top right. */
  stripPip: {
    x: DESIGN_FRAME_W - FRAME_CLEARANCE - 1 - 35,
    y: INDEX_TOP,
    w: 35,
    h: 35,
  },
};

/** The cap height an index's rank is drawn at, unless its ink would leave its box. */
const RANK_CAP_H = 36;

/**
 * The face right of the waste's strip and below the column's, which carries
 * the panel, so the strips show nothing but the index.
 */
const BODY = {
  x: WASTE_STRIP_W + STRIP_CLEARANCE,
  y: COLUMN_STRIP_H + STRIP_CLEARANCE,
  w: DESIGN_FRAME_W - WASTE_STRIP_W - STRIP_CLEARANCE - FRAME_CLEARANCE,
  h: DESIGN_FRAME_H - COLUMN_STRIP_H - STRIP_CLEARANCE - FRAME_CLEARANCE,
};

/** The large rank on the panel, the pip under it, and the gap between them. */
const PANEL_ART = { rankCapH: 100, pipSize: 60, gap: 18 };

/**
 * Returns the art outside the strips: the rank over its suit's pip, on a panel
 * tinted by suit colour.
 *
 * @param {Suit} suit
 * @param {Rank} rank
 * @returns {Mark} The elements, and the box they cover.
 */
export function bodyArt(suit, rank) {
  const color = COLORS[suit.color];
  // The rank and the pip under it, as one group centred in the panel.
  const group = centredIn(
    BODY,
    BODY.w,
    PANEL_ART.rankCapH + PANEL_ART.gap + PANEL_ART.pipSize,
  );
  // Room below the cap line for the Q's tail, so it is not shrunk to fit.
  const rankBox = { ...group, h: PANEL_ART.rankCapH * 1.2 };
  const pipBox = centredIn(
    {
      ...group,
      y: group.y + PANEL_ART.rankCapH + PANEL_ART.gap,
      h: PANEL_ART.pipSize,
    },
    PANEL_ART.pipSize,
    PANEL_ART.pipSize,
  );
  return {
    svg:
      `<rect x="${BODY.x}" y="${BODY.y}" width="${BODY.w}" height="${BODY.h}"` +
      ` rx="10" fill="${COLORS.panel[suit.color]}"/>` +
      fittedRank(rank.label, rankBox, color, PANEL_ART.rankCapH).svg +
      fittedPip(suit.name, pipBox, color).svg,
    ink: BODY,
  };
}

/**
 * Returns the marks that make up one card's index.
 *
 * @param {Suit} suit
 * @param {Rank} rank
 * @returns {{rank: Mark, columnPip: Mark, stripPip: Mark}}
 */
export function indexOf(suit, rank) {
  const color = COLORS[suit.color];
  return {
    rank: fittedRank(rank.label, INDEX.rank, color, RANK_CAP_H),
    columnPip: fittedPip(suit.name, INDEX.columnPip, color),
    stripPip: fittedPip(suit.name, INDEX.stripPip, color),
  };
}
