/**
 * Arithmetic that comes out the same, bit for bit, in every engine: `+`, `-`,
 * `*`, `/` and the functions of `Math` whose every digit the standard fixes.
 *
 * The rules and the bots keep to it, so a game played again anywhere is the
 * same game. Steps and dice are reckoned as `@fz/core/clock` and
 * `@fz/core/random` reckon them.
 */

/** A whole turn, in radians. */
const TURN = 6.283185307179586;

/** The highest power of the angle that `sineOf()` sums. */
const HIGHEST_POWER = 17;

/**
 * Returns the sine of an angle counted in turns, within 5e-14 of
 * `Math.sin()`'s.
 *
 * @param {number} turns
 * @returns {number}
 */
export function sineOf(turns) {
  // The angle's place in its turn, from half a turn back to half a turn on,
  // folded to the quarter turn whose sine is the same.
  let part = turns - Math.floor(turns + 0.5);
  if (part > 0.25) part = 0.5 - part;
  else if (part < -0.25) part = -0.5 - part;
  const angle = part * TURN;
  const squared = angle * angle;
  let sum = 1;
  for (let power = HIGHEST_POWER; power > 1; power -= 2) {
    sum = 1 - (squared * sum) / (power * (power - 1));
  }
  return angle * sum;
}

/**
 * Returns a number raised to a whole power.
 *
 * @param {number} base
 * @param {number} power
 * @returns {number}
 */
export function powerOf(base, power) {
  let product = 1;
  for (let times = 0; times < power; times++) product *= base;
  return product;
}

/**
 * Returns whether two places are within a distance of each other.
 *
 * @param {{x: number, y: number}} a
 * @param {{x: number, y: number}} b
 * @param {number} reach
 * @returns {boolean}
 */
export function isWithin(a, b, reach) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy <= reach * reach;
}

/**
 * Returns how many steps `stepMs` long a time spans, to the nearest.
 *
 * @param {number} ms
 * @param {number} stepMs
 * @returns {number}
 */
export function stepsIn(ms, stepMs) {
  return Math.round(ms / stepMs);
}

/**
 * Returns numbers from 0 up to 1, the same sequence for the same seed.
 *
 * @param {number} seed
 * @returns {() => number}
 */
export function createRandom(seed) {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns a number from 0 up to 1 for a seed and a count of draws, so no draw
 * needs those before it.
 *
 * @param {number} seed
 * @param {number} n
 * @returns {number}
 */
export function drawAt(seed, n) {
  return createRandom(seed ^ Math.imul(n, 0x9e3779b1))();
}
