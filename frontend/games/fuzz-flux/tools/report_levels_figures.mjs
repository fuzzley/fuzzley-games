/**
 * Figure calculations for `tools/report-levels.mjs`: plays each level across
 * 40 deals with the casual and careful players and computes its target moves,
 * deals, proofs, stars, and wave/special/shuffle/gust metrics.
 */

/**
 * A level, so far as the report reads it: its place in the game, from 1,
 * its set, and its name, moves, deals and stars as its file keeps them.
 *
 * @typedef {object} ReportLevel
 * @property {number} number
 * @property {{ readonly id: string }} set
 * @property {{ readonly name: string, readonly moves: number, readonly deals: ReadonlyArray<number>, readonly stars: ReadonlyArray<number> }} data
 */

/**
 * A deal the report plays: its level, by the level's number, the moves it
 * is dealt, and its seed.
 *
 * @typedef {object} ReportDeal
 * @property {number} level
 * @property {number} moves
 * @property {number} seed
 */

/**
 * How a player's game on a deal went: whether it cleared the level, and
 * the moves it used.
 *
 * @typedef {object} GameFigures
 * @property {boolean} cleared
 * @property {number} used
 */

/**
 * How the careful player's game on a deal went, and what its moves were
 * made of: how many waves each played, how many specials its bunches
 * made, how many of its moves ended in a shuffle, and how many pieces
 * each turn of the wind after them moved.
 *
 * @typedef {GameFigures & { readonly waves: ReadonlyArray<number>, readonly specials: number, readonly shuffles: number, readonly gusts: ReadonlyArray<number> }} CarefulFigures
 */

/**
 * What the report plays: the levels, how many times in 100 the casual
 * player should clear one, by its number, and on a deal the casual
 * player's games, the careful player's and the proof's line, or null for
 * none.
 *
 * `tools/report-levels.spec.ts` holds the game's `REPORT_API` to it.
 *
 * @typedef {object} ReportApi
 * @property {readonly ReportLevel[]} levels Every level, in the order played.
 * @property {(level: number) => number} asked
 * @property {(deal: ReportDeal) => readonly GameFigures[]} casualGames
 * @property {(deal: ReportDeal) => CarefulFigures} careful
 * @property {(deal: ReportDeal) => ReadonlyArray<unknown> | null} proof
 */

/**
 * How a level played on the report's deals, and the moves, deals and stars
 * its games set.
 *
 * @typedef {object} LevelFigures
 * @property {number} number The level's place in the game, from 1.
 * @property {number} asked How many times in 100 the casual player should
 *   clear it.
 * @property {number} moves The moves its games set.
 * @property {number} casual The share of the casual player's games that
 *   cleared it in those moves.
 * @property {number} careful The share of the careful player's that did.
 * @property {number} casualMiddle The moves the casual player's middle game
 *   used, {@link UNCLEARED} for a game that didn't clear it.
 * @property {number} carefulMiddle The same of the careful player's.
 * @property {readonly number[]} rates The share of the casual player's games
 *   on each deal that cleared it in its moves, by the deal's seed from 1.
 * @property {readonly number[]} deals The deals its games set, the nearest
 *   to its ask first.
 * @property {readonly number[]} dealRates The share of the casual player's
 *   games on each of those deals that cleared it, in the deals' order.
 * @property {readonly number[]} proofs The moves of each deal's proof, in
 *   the deals' order.
 * @property {readonly [number, number, number]} stars The moves to spare
 *   each star asks for.
 * @property {number} wavesAMove The waves each of the careful player's
 *   moves played, on average.
 * @property {number} mostWaves The most waves one of its moves played.
 * @property {number} specialsAGame The specials its bunches made in a game,
 *   on average, the careful player playing a game a deal.
 * @property {number} shufflesAGame Its moves that ended in a shuffle in a
 *   game, on average.
 * @property {number} gusts How many times the wind turned after its moves.
 * @property {number} gustsThatMove How many of those turns moved a
 *   fuzzball.
 */

/** How many deals the report plays each level on, by their seeds from 1. */
export const REPORT_DEALS = 40;

/** How many deals a level's games set it: the 8 every level has. */
export const LEVEL_DEALS = 8;

/** The moves each game the report plays is dealt: more than any level has, so a game ends only once cleared, or with its player out of moves. */
const OPEN_MOVES = 99;

/** What a game that didn't clear its level counts as among the moves the games used, so it sorts after every game that did. */
export const UNCLEARED = OPEN_MOVES + 1;

/**
 * Taken off the share a level asks before it is read off the casual games,
 * so a share that falls exactly on a game's place reads that game, the
 * last the share takes in, not the one after it.
 */
const HAIR = 1e-9;

/** The share of the careful player's games a level's moves must clear, with a move to spare. */
const CAREFUL_SHARE = 0.75;

/**
 * Returns the value a share of the way up a list sorted from the least, or
 * {@link OPEN_MOVES} for an empty one.
 *
 * @param {readonly number[]} sorted
 * @param {number} share From 0 to 1.
 * @returns {number}
 */
function shareOfTheWay(sorted, share) {
  return (
    sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] ??
    OPEN_MOVES
  );
}

/**
 * Returns the moves a game used, or {@link UNCLEARED} for one that didn't
 * clear its level.
 *
 * @param {GameFigures} game
 * @returns {number}
 */
function movesUsed({ cleared, used }) {
  return cleared ? used : UNCLEARED;
}

/**
 * Returns numbers sorted from the least.
 *
 * @param {readonly number[]} numbers
 * @returns {number[]}
 */
function ascending(numbers) {
  return [...numbers].sort((a, b) => a - b);
}

/**
 * Returns the share of games, by the moves each used, that cleared their
 * level in so many moves.
 *
 * @param {readonly number[]} games
 * @param {number} moves
 * @returns {number}
 */
function clearedIn(games, moves) {
  const limit = Math.min(moves, OPEN_MOVES);
  return games.filter((used) => used <= limit).length / games.length;
}

/**
 * Returns how a level plays on the report's deals, and the moves, deals and
 * stars its games set.
 *
 * @param {ReportApi} api
 * @param {ReportLevel} level
 * @returns {LevelFigures}
 */
export function figuresOf(api, { number }) {
  const asked = api.asked(number);
  const ask = asked / 100;
  /** @type {number[][]} */
  const byDeal = [];
  /** @type {number[]} */
  const carefulGames = [];
  /** @type {number[]} */
  const waves = [];
  /** @type {number[]} */
  const gusts = [];
  let specials = 0;
  let shuffles = 0;
  for (let seed = 1; seed <= REPORT_DEALS; seed++) {
    const deal = { level: number, moves: OPEN_MOVES, seed };
    byDeal.push(api.casualGames(deal).map(movesUsed));
    const careful = api.careful(deal);
    carefulGames.push(movesUsed(careful));
    waves.push(...careful.waves);
    specials += careful.specials;
    shuffles += careful.shuffles;
    gusts.push(...careful.gusts);
  }
  const casual = ascending(byDeal.flat());
  const careful = ascending(carefulGames);
  const moves = Math.max(
    shareOfTheWay(casual, ask - HAIR),
    shareOfTheWay(careful, CAREFUL_SHARE) + 1,
  );
  const rates = byDeal.map((games) => clearedIn(games, moves));
  const nearest = rates
    .map((rate, at) => ({ seed: at + 1, rate }))
    .sort(
      (p, q) =>
        Math.abs(p.rate - ask) - Math.abs(q.rate - ask) || p.seed - q.seed,
    );
  /** @type {number[]} */
  const deals = [];
  /** @type {number[]} */
  const dealRates = [];
  /** @type {number[]} */
  const proofs = [];
  for (const { seed, rate } of nearest) {
    if (deals.length === LEVEL_DEALS) break;
    const line = api.proof({ level: number, moves, seed });
    if (line === null) continue;
    deals.push(seed);
    dealRates.push(rate);
    proofs.push(line.length);
  }
  const carefulMiddle = shareOfTheWay(careful, 0.5);
  const third = Math.max(1, moves - carefulMiddle);
  return {
    number,
    asked,
    moves,
    casual: clearedIn(casual, moves),
    careful: clearedIn(careful, moves),
    casualMiddle: shareOfTheWay(casual, 0.5),
    carefulMiddle,
    rates,
    deals,
    dealRates,
    proofs,
    stars: [0, Math.max(1, Math.floor(third / 2)), third],
    wavesAMove:
      waves.reduce((sum, wave) => sum + wave, 0) / Math.max(1, waves.length),
    mostWaves: Math.max(0, ...waves),
    specialsAGame: specials / REPORT_DEALS,
    shufflesAGame: shuffles / REPORT_DEALS,
    gusts: gusts.length,
    gustsThatMove: gusts.filter((moved) => moved > 0).length,
  };
}

/**
 * Returns a level's figures, by its number, as a thread of the report plays
 * it, or throws, naming the level, where playing it throws.
 *
 * @param {ReportApi} api
 * @param {number} number
 * @returns {LevelFigures}
 */
export function playedLevel(api, number) {
  try {
    const level = api.levels[number - 1];
    if (level === undefined) {
      throw new RangeError(
        `The levels run from 1 to ${String(api.levels.length)}.`,
      );
    }
    return figuresOf(api, level);
  } catch (error) {
    throw new Error(`Playing level ${String(number)} failed.`, {
      cause: error,
    });
  }
}
