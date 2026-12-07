/**
 * Markdown table headings, row cells, shortfall sentences, and
 * Prettier-compatible table formatting for Rickashay's `report:levels` script
 * (`tools/report-levels.mjs`).
 */
import { middleAndMost } from "@fz/dev/report";
import {
  SHOWN_DEPTHS,
  extremeOf,
  inHundred,
} from "./report_levels_figures.mjs";

/** @import { DepthFigures, ReportApi, ReportLevel } from "./report_levels_figures.mjs" */

/**
 * A level's row of the table, its cells in the order of {@link HEADINGS}, and
 * the sentences that say how it falls short of a check, if it does.
 *
 * @typedef {object} LevelRow
 * @property {readonly string[]} cells
 * @property {readonly string[]} shortfalls
 */

/**
 * The table's headings, ending with each level's narrowest sweet spot and
 * its most games cleared blind.
 *
 * @type {readonly string[]}
 */
export const HEADINGS = [
  "#",
  "Level",
  "Built around",
  "Rows",
  "Bricks",
  "Hits",
  "Solver's rounds",
  "Cleared, %",
  "Its least",
  "Its rounds",
  "A game's best rally",
  "Sweet spot, °",
  "Narrowest",
  "Blind, most",
];

/**
 * Returns a count in 100 as a sentence says it: whole, or to a tenth, so
 * one just short of a check doesn't read as meeting it.
 *
 * @param {number} value
 * @returns {string}
 */
function hundredText(value) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/**
 * Returns depths in words, as fields: "a field 12 deep", "fields 12 and 13
 * deep".
 *
 * @param {readonly number[]} depths At least one.
 * @returns {string}
 */
function fieldsOf(depths) {
  const listed = new Intl.ListFormat("en-GB", { type: "conjunction" }).format(
    depths.map(String),
  );
  return depths.length === 1
    ? `a field ${listed} deep`
    : `fields ${listed} deep`;
}

/**
 * Returns a level's row of the table from its wall and how it plays on
 * every depth, over so many games of each player's, and how it falls short
 * of the checks.
 *
 * @param {ReportApi} api
 * @param {ReportLevel} level
 * @param {ReadonlyMap<number, DepthFigures>} byDepth
 * @param {number} games
 * @returns {LevelRow}
 */
export function rowOf(api, level, byDepth, games) {
  const wall = api.wallOf(level.number);
  /**
   * Returns a cell of figures on the shown depths, a depth not played a dash.
   *
   * @param {(figures: DepthFigures) => string} cell
   * @returns {string}
   */
  const shown = (cell) =>
    SHOWN_DEPTHS.map((depth) => {
      const figures = byDepth.get(depth);
      return figures === undefined ? "-" : cell(figures);
    }).join(" / ");
  const unsolved = [...byDepth]
    .filter(([, figures]) => figures.rounds === null)
    .map(([depth]) => depth);
  const rounds = [...byDepth.values()].flatMap(({ rounds: line }) =>
    line === null ? [] : [line],
  );
  const least = extremeOf(byDepth, (f) => inHundred(f.cleared, games), 1);
  const narrowest = extremeOf(byDepth, (f) => f.sweetSpot, 1);
  const most = extremeOf(byDepth, (f) => inHundred(f.blind, games), -1);
  const floor = api.floors[level.set.id] ?? 0;
  const named = `Level ${String(level.number)}, ${level.data.name},`;
  const shortfalls = [
    unsolved.length === 0
      ? null
      : `${named} has no line on ${fieldsOf(unsolved)}: the solver can't clear it with a row to spare.`,
    least.value >= floor
      ? null
      : `${named} is cleared ${hundredText(least.value)} times in 100 on a field ${String(least.depth)} deep, under ${level.set.name}'s floor of ${String(floor)}.`,
    most.value <= api.blindCeiling
      ? null
      : `${named} is cleared blind ${hundredText(most.value)} times in 100 on a field ${String(most.depth)} deep, more than ${String(api.blindCeiling)}.`,
    narrowest.value >= api.leastSweetSpot
      ? null
      : `${named} leaves a sweet spot of ${narrowest.value.toFixed(2)}° on a field ${String(narrowest.depth)} deep, under ${String(api.leastSweetSpot)}°.`,
  ].filter((line) => line !== null);
  const cells = [
    String(level.number),
    level.data.name,
    level.data.around,
    String(wall.rows),
    String(wall.bricks),
    String(wall.hits),
    unsolved.length > 0
      ? `none on ${unsolved.join(", ")}`
      : `${String(Math.min(...rounds))}-${String(Math.max(...rounds))}`,
    shown((f) => String(Math.round(inHundred(f.cleared, games)))),
    least.value < 100
      ? `${String(Math.round(least.value))}, on ${String(least.depth)}`
      : "100",
    shown((f) =>
      f.cleared === 0 ? "-" : (f.clearedRounds / f.cleared).toFixed(0),
    ),
    shown((f) => {
      const [middle] = middleAndMost(f.bests);
      return middle === undefined ? "-" : String(middle);
    }),
    shown((f) => f.sweetSpot.toFixed(1)),
    `${narrowest.value.toFixed(2)}, on ${String(narrowest.depth)}`,
    most.value > 0
      ? `${String(Math.round(most.value))}, on ${String(most.depth)}`
      : "0",
  ];
  return { cells, shortfalls };
}

/**
 * Returns a table's lines as Prettier lays out Markdown: each column as
 * wide as its widest cell, three at the least, and a rule under the
 * headings.
 *
 * @param {readonly string[]} headings
 * @param {readonly (readonly string[])[]} rows
 * @returns {string[]}
 */
export function tableLines(headings, rows) {
  const widths = headings.map((heading, column) =>
    Math.max(
      3,
      heading.length,
      ...rows.map((row) => (row[column] ?? "").length),
    ),
  );
  /**
   * Returns a row of cells laid out to the columns' widths.
   *
   * @param {readonly string[]} cells
   * @returns {string}
   */
  const line = (cells) =>
    `| ${widths.map((width, column) => (cells[column] ?? "").padEnd(width)).join(" | ")} |`;
  return [
    line(headings),
    line(widths.map((width) => "-".repeat(width))),
    ...rows.map(line),
  ];
}
