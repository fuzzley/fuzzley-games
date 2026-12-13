/**
 * Players for the sketch: bots that choose where each clump goes.
 *
 * None of them is a person. A bot never slides a clump under an overhang,
 * and its slips are dice, so what they measure is how the rules compare with
 * each other, not how long a person lasts.
 */

/**
 * @import { Active, Cell, Game, LockRecord, Shape } from './engine.mjs'
 */

import {
  canShake,
  clearFull,
  distinctTurns,
  drop,
  fallRoom,
  fits,
  heights,
  holes,
  shake,
  squares,
  usePocket,
} from "./engine.mjs";

/**
 * @typedef {object} Player How a bot plays.
 * @property {string} name
 * @property {boolean} pockets Whether it uses the pocket.
 * @property {number} care The chance that it takes the best place on offer.
 *   Otherwise it takes the next best with the same chance, and so on down.
 * @property {number} slip The chance that a clump lands a column off at
 *   level 1.
 * @property {number} slipPerLevel How much that chance grows a level.
 * @property {boolean} shakes Whether it uses a shake.
 */

/**
 * @typedef {object} Place Where a clump can come to rest.
 * @property {Active} active The clump as it comes to rest.
 * @property {number} cost How bad the board is afterwards, lower is better.
 * @property {number} rows Rows it clears.
 * @property {(Cell | null)[][]} grid The board afterwards.
 */

/** @type {Player} */
export const CAREFUL = {
  name: "careful",
  pockets: true,
  care: 1,
  slip: 0,
  slipPerLevel: 0,
  shakes: true,
};

/** @type {Player} */
export const STEADY = {
  name: "steady",
  pockets: false,
  care: 0.9,
  slip: 0.01,
  slipPerLevel: 0.008,
  shakes: true,
};

/** @type {Player} */
export const CASUAL = {
  name: "casual",
  pockets: false,
  care: 0.75,
  slip: 0.03,
  slipPerLevel: 0.014,
  shakes: true,
};

/** @type {Player} */
export const NEW = {
  name: "new",
  pockets: false,
  care: 0.6,
  slip: 0.06,
  slipPerLevel: 0.02,
  shakes: true,
};

/**
 * Returns how bad a board is to play on.
 *
 * @param {(Cell | null)[][]} grid
 * @param {number} rows Rows just cleared to reach it.
 * @returns {number}
 */
export function cost(grid, rows) {
  const tall = heights(grid);
  const total = tall.reduce((a, b) => a + b, 0);
  const highest = Math.max(...tall);
  let bumps = 0;
  for (let x = 1; x < tall.length; x++)
    bumps += Math.abs(tall[x] - tall[x - 1]);
  let deep = 0;
  for (let x = 0; x < tall.length; x++) {
    const left = x === 0 ? Infinity : tall[x - 1];
    const right = x === tall.length - 1 ? Infinity : tall[x + 1];
    const depth = Math.min(left, right) - tall[x];
    if (depth >= 3) deep += depth - 2;
  }
  const limit = grid.length;
  const danger = Math.max(0, highest - (limit - 6));
  return (
    0.45 * total +
    7.5 * holes(grid) +
    1.1 * bumps +
    1.6 * deep +
    4 * danger * danger -
    [0, 1, 4, 8, 14][Math.min(rows, 4)]
  );
}

/**
 * Returns every place a shape can come to rest by a turn, a slide and a
 * straight drop.
 *
 * @param {Game} game
 * @param {Shape} shape
 * @param {(Cell | null)[][]} [grid] A board to try it on instead of the
 *   game's own.
 * @returns {Place[]}
 */
export function places(game, shape, grid = game.grid) {
  /** @type {Place[]} */
  const found = [];
  const probe = { ...game, grid };
  for (const turn of distinctTurns(shape)) {
    for (let x = -shape.box; x < game.rules.width; x++) {
      /** @type {Active} */
      const high = { shape, turn, x, y: -shape.box };
      if (!fits(probe, high)) continue;
      const active = { ...high, y: high.y + fallRoom(probe, high) };
      const cells = squares(active);
      if (cells.some(([, y]) => y < 0)) continue;
      const after = grid.map((row) => row.slice());
      for (const [cx, cy] of cells) after[cy][cx] = { kind: shape.kind };
      const waves = clearFull(after, game.rules.gravity);
      const rows = waves.reduce((n, w) => n + w.rows.length, 0);
      found.push({ active, cost: cost(after, rows), rows, grid: after });
    }
  }
  return found;
}

/**
 * Returns the place a player chooses for a shape, or null if it has none.
 *
 * @param {Game} game
 * @param {Shape} shape
 * @param {Player} player
 * @param {() => number} random
 * @returns {Place | null}
 */
export function choose(game, shape, player, random) {
  const found = places(game, shape);
  if (found.length === 0) return null;
  found.sort((p, q) => p.cost - q.cost);
  let rank = 0;
  while (rank < found.length - 1 && random() >= player.care) rank++;
  return found[rank];
}

/**
 * Plays one clump as a player would, and returns what it did, or null if the
 * game was over already.
 *
 * @param {Game} game
 * @param {Player} player
 * @param {() => number} random The player's own dice, apart from the deal's.
 * @returns {LockRecord | null}
 */
export function playClump(game, player, random) {
  if (game.over || !game.active) return null;
  if (player.shakes && canShake(game) && wantsShake(game)) shake(game);
  let place = choose(game, game.active.shape, player, random);
  if (player.pockets && !game.pocketUsed) {
    if (game.pocket) {
      const swapped = choose(game, game.pocket, player, random);
      if (swapped && (!place || swapped.cost < place.cost - 0.5)) {
        usePocket(game);
        if (game.over || !game.active) return null;
        place = swapped;
      }
    } else if (!place || holes(place.grid) > holes(game.grid)) {
      // An empty pocket swaps for a clump nobody has seen, so it takes only
      // one that would leave a hole.
      usePocket(game);
      if (game.over || !game.active) return null;
      place = choose(game, game.active.shape, player, random);
    }
  }
  if (!place) return drop(game);
  let { active } = place;
  const chance = player.slip + player.slipPerLevel * (game.level - 1);
  if (random() < chance) {
    const off = { ...active, x: active.x + (random() < 0.5 ? -1 : 1) };
    const high = { ...off, y: -off.shape.box };
    if (fits(game, high)) active = high;
  }
  game.active = { ...active, y: -active.shape.box };
  if (!fits(game, game.active)) game.active = active;
  return drop(game);
}

/**
 * Returns whether a bot would spend its shake now: when the pile is high or
 * full of holes.
 *
 * @param {Game} game
 * @returns {boolean}
 */
export function wantsShake(game) {
  const highest = Math.max(...heights(game.grid));
  return (
    holes(game.grid) >= game.rules.width || highest >= game.rules.height - 4
  );
}

/**
 * @typedef {object} Tally What a played game came to.
 * @property {number} clumps
 * @property {number} rows
 * @property {number} level
 * @property {number} score
 * @property {number} shakes
 * @property {boolean} over Whether it ended, rather than reached the limit.
 */

/**
 * Plays a game to its end, or to a limit of clumps, and returns what it came
 * to.
 *
 * @param {Game} game
 * @param {Player} player
 * @param {number} seed For the player's dice.
 * @param {number} limit
 * @param {(game: Game, record: LockRecord) => void} [watch] Called after
 *   each clump.
 * @returns {Tally}
 */
export function playGame(game, player, seed, limit, watch) {
  let state = seed >>> 0;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  while (game.clumps < limit) {
    const record = playClump(game, player, random);
    if (!record) break;
    if (watch) watch(game, record);
    if (record.over) break;
  }
  return {
    clumps: game.clumps,
    rows: game.rows,
    level: game.level,
    score: game.score,
    shakes: game.shakes,
    over: game.over,
  };
}
