/**
 * Markdown table formatting and level-file mismatch sentences for
 * `tools/report-levels.mjs`.
 */
import { middleAndMost } from "@fz/dev/report";
import { LEVEL_DEALS, REPORT_DEALS } from "./report_levels_figures.mjs";

/** @import { LevelFigures, ReportLevel } from "./report_levels_figures.mjs" */

/**
 * The report table's Markdown headings and separator rule.
 *
 * @type {readonly string[]}
 */
export const TABLE_HEAD = [
  "| # | Level | Moves | Asked | Casual | Careful | Casual's middle | Careful's middle | Proof's middle | Proof's longest | Deals | Casual on its deals | Its deals range | All 40 deals range | Moves to spare for 2 and 3 stars | Waves a move | Most waves | Specials a game | Shuffles a game | Turns of the wind that move a fuzzball |",
  "| - | ----- | ----- | ----- | ------ | ------- | --------------- | ---------------- | -------------- | --------------- | ----- | ------------------- | --------------- | ------------------ | -------------------------------- | ------------ | ---------- | --------------- | --------------- | -------------------------------------- |",
];

/**
 * Returns a share as the table writes it, in whole times in 100.
 *
 * @param {number} share
 * @returns {string}
 */
function percent(share) {
  return `${String(Math.round(share * 100))}%`;
}

/**
 * Returns the least and the most of some shares as the table writes them,
 * or a dash for none.
 *
 * @param {readonly number[]} shares
 * @returns {string}
 */
function rangeOf(shares) {
  return shares.length === 0
    ? "-"
    : `${percent(Math.min(...shares))} to ${percent(Math.max(...shares))}`;
}

/**
 * Returns a count as the table writes it, or a dash for none.
 *
 * @param {number | undefined} count
 * @returns {string}
 */
function countText(count) {
  return count === undefined ? "-" : String(count);
}

/**
 * Returns a level's cell of the wind's column: the share of the wind's
 * turns that moved a fuzzball, and how many in how many, since a share
 * that rounds to 0% may still hold a turn that did; or a dash where the
 * wind never turned.
 *
 * @param {LevelFigures} figures
 * @returns {string}
 */
function gustsText({ gusts, gustsThatMove }) {
  return gusts === 0
    ? "-"
    : `${percent(gustsThatMove / gusts)} (${String(gustsThatMove)} of ${String(gusts)})`;
}

/**
 * Returns a level's Markdown table row, including its wind-turn column.
 *
 * @param {ReportLevel} level
 * @param {LevelFigures} figures
 * @returns {string}
 */
export function rowOf({ data }, figures) {
  const { dealRates } = figures;
  const [proofMiddle, proofLongest] = middleAndMost(figures.proofs);
  const [, second, third] = figures.stars;
  const cells = [
    String(figures.number),
    data.name,
    String(figures.moves),
    `${String(figures.asked)}%`,
    percent(figures.casual),
    percent(figures.careful),
    String(figures.casualMiddle),
    String(figures.carefulMiddle),
    countText(proofMiddle),
    countText(proofLongest),
    String(figures.deals.length),
    dealRates.length === 0
      ? "-"
      : percent(
          dealRates.reduce((sum, rate) => sum + rate, 0) / dealRates.length,
        ),
    rangeOf(dealRates),
    rangeOf(figures.rates),
    `${String(second)}, ${String(third)}`,
    figures.wavesAMove.toFixed(2),
    String(figures.mostWaves),
    figures.specialsAGame.toFixed(1),
    figures.shufflesAGame.toFixed(2),
    gustsText(figures),
  ];
  return `| ${cells.join(" | ")} |`;
}

/**
 * Returns numbers in words, as a sentence lists them.
 *
 * @param {readonly number[]} numbers
 * @returns {string}
 */
function listed(numbers) {
  return new Intl.ListFormat("en-GB", { type: "conjunction" }).format(
    numbers.map(String),
  );
}

/**
 * Returns whether two lists hold the same numbers in the same order.
 *
 * @param {readonly number[]} first
 * @param {readonly number[]} second
 * @returns {boolean}
 */
function sameNumbers(first, second) {
  return (
    first.length === second.length &&
    first.every((number, at) => number === second[at])
  );
}

/**
 * Returns the sentences that say where a level's file keeps other moves,
 * stars or deals than its games set, or that it has fewer deals proven
 * than it needs: none for a level whose file keeps what they set.
 *
 * @param {ReportLevel} level
 * @param {LevelFigures} figures
 * @returns {string[]}
 */
export function differencesOf({ number, data }, figures) {
  const named = `Level ${String(number)}, ${data.name}:`;
  const kept = ", where its file keeps";
  const { moves, stars, deals } = figures;
  return [
    moves === data.moves
      ? null
      : `${named} its games set ${String(moves)} moves${kept} ${String(data.moves)}.`,
    sameNumbers(stars, data.stars)
      ? null
      : `${named} its games set its stars at ${listed(stars)} moves to spare${kept} ${listed(data.stars)}.`,
    deals.length < LEVEL_DEALS
      ? `${named} ${String(deals.length)} of its ${String(REPORT_DEALS)} deals are proven in ${String(moves)} moves, short of ${String(LEVEL_DEALS)}.`
      : sameNumbers(deals, data.deals)
        ? null
        : `${named} its games set the deals ${listed(deals)}${kept} ${listed(data.deals)}.`,
  ].filter((line) => line !== null);
}
