// The players' dice: numbers rolled from a seed, the same numbers the
// design's sketch's players roll from it, bit for bit, so the players' games
// are the sketch's. They are the players' own, apart from the game's draws,
// which the deal takes from the game's seed (C2).

/** Rolls a number from 0 up to 1. */
export type Dice = () => number;

/** What each roll multiplies the dice's state by, as the sketch's do. */
const MULTIPLIER = 1664525;

/** What each roll adds to the dice's state once multiplied, as the sketch's do. */
const INCREMENT = 1013904223;

/** How many states the dice have: 2³², which each roll's state is divided by. */
const STATES = 4294967296;

/**
 * Returns dice that roll the same numbers for the same seed: a 32-bit
 * linear congruential generator, started at the seed's low 32 bits, each
 * roll its new state over 2³².
 */
export function seededDice(seed: number): Dice {
  let state = seed >>> 0;
  return () => {
    // The product stays under 2⁵³, so it is exact, and `>>> 0` keeps its
    // low 32 bits, as the sketch's `Math.imul()` does.
    state = (state * MULTIPLIER + INCREMENT) >>> 0;
    return state / STATES;
  };
}

/**
 * Returns dice that roll the numbers given, in turn, for a spec to choose
 * what a player rolls.
 *
 * @throws {RangeError} for a roll past the last number given.
 */
export function loadedDice(rolls: readonly number[]): Dice {
  let rolled = 0;
  return () => {
    const roll = rolls[rolled];
    if (roll === undefined) {
      throw new RangeError(
        `The dice were asked for a roll past the ${String(rolls.length)} loaded.`,
      );
    }
    rolled += 1;
    return roll;
  };
}
