/**
 * Types, shown depths, and numeric figure helpers for Rickashay's
 * `report:levels` script (`tools/report-levels.mjs`).
 */

/**
 * A level, so far as the report names it.
 *
 * @typedef {object} ReportLevel
 * @property {number} number Its place in the game, from 1.
 * @property {{ readonly id: string, readonly name: string }} set
 * @property {{ readonly id: string, readonly name: string, readonly around: string }} data
 */

/**
 * A level's wall in figures: its rows, the bricks it needs broken, and
 * their hits.
 *
 * @typedef {object} WallFigures
 * @property {number} rows
 * @property {number} bricks
 * @property {number} hits
 */

/**
 * How a level plays on a depth: the rounds of the solver's line, or null
 * for none; how many of the careless player's games cleared it, their
 * rounds all told, and each game's longest rally; how many of the blind
 * player's cleared it; and its sweet spot, in degrees.
 *
 * @typedef {object} DepthFigures
 * @property {number | null} rounds
 * @property {number} cleared
 * @property {number} clearedRounds
 * @property {readonly number[]} bests
 * @property {number} blind
 * @property {number} sweetSpot
 */

/**
 * What the report plays: the levels, the depths, the checks a level is held
 * to, a level's wall in figures by its number, and how it plays on a depth
 * over so many games of each player's.
 *
 * `tools/report-levels.spec.ts` holds the game's `REPORT_API` to it.
 *
 * @typedef {object} ReportApi
 * @property {readonly ReportLevel[]} levels Every level, in the order played.
 * @property {readonly number[]} depths Every depth a field has, shallowest first.
 * @property {Readonly<Record<string, number>>} floors The times in 100 the
 *   careless player must clear each level of a set, by the set's id.
 * @property {number} blindCeiling The most times in 100 aims drawn blind may
 *   clear a level.
 * @property {number} leastSweetSpot The narrowest sweet spot a level may
 *   leave, in degrees.
 * @property {(level: number) => WallFigures} wallOf
 * @property {(level: number, depth: number, firstSeed: number, games: number) => DepthFigures} figuresOf
 */

/**
 * The depths whose figures the table shows side by side.
 *
 * @type {readonly number[]}
 */
export const SHOWN_DEPTHS = [11, 16, 22];

/**
 * Returns a count in 100 of so many games.
 *
 * @param {number} count
 * @param {number} games
 * @returns {number}
 */
export function inHundred(count, games) {
  return (count * 100) / games;
}

/**
 * Returns the least or the most of a figure over the depths, and the first
 * depth it is at.
 *
 * @param {ReadonlyMap<number, DepthFigures>} byDepth
 * @param {(figures: DepthFigures) => number} figure
 * @param {-1 | 1} sign 1 for the least, -1 for the most.
 * @returns {{ value: number, depth: number }}
 */
export function extremeOf(byDepth, figure, sign) {
  let found = { value: Number.NaN, depth: Number.NaN };
  for (const [depth, figures] of byDepth) {
    const value = figure(figures);
    if (Number.isNaN(found.value) || sign * value < sign * found.value) {
      found = { value, depth };
    }
  }
  return found;
}
