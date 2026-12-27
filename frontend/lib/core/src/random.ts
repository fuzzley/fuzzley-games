import { itemAt } from "./records";

/**
 * Returns numbers from 0 up to 1, the same sequence for the same seed.
 *
 * The sequence never changes: the screenshot scripts' deals and a game saved
 * as only its seed rely on it, and `random.spec.ts` pins its first numbers.
 */
export function createRandom(seed: number): () => number {
  // Mulberry32: small and fast, and plenty for a game's deals.
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns numbers from 0 up to 1, the same sequence for the same seed: a
 * 32-bit xorshift, started at {@link xorshiftSeed}'s state.
 *
 * Its numbers never change, since pinned fixtures and seeded games rely on
 * exact draws, and `random.spec.ts` pins its first numbers.
 */
export function createXorshift(seed: number): () => number {
  let state = xorshiftSeed(seed);
  return () => {
    state = nextXorshift(state);
    return state / 4294967296;
  };
}

/**
 * Returns the state a 32-bit xorshift starts from for a seed: its low 32
 * bits, or 1 for 0, since a xorshift from 0 steps to nothing but 0.
 */
export function xorshiftSeed(seed: number): number {
  return seed >>> 0 || 1;
}

/**
 * Returns the state a 32-bit xorshift steps to from a state
 * {@link xorshiftSeed} starts, or one it stepped to: a whole number from 1 up
 * to 2³², which {@link createXorshift} divides by 2³² for its number.
 *
 * It keeps to shifts and exclusive ors, which every engine works alike, as
 * a game's rules that step it, held to exact arithmetic, need.
 */
export function nextXorshift(state: number): number {
  const shifted = (state ^ (state << 13)) >>> 0;
  const mixed = shifted ^ (shifted >>> 17);
  return (mixed ^ (mixed << 5)) >>> 0;
}

/**
 * Returns a number from 0 up to 1 for a seed and a count of draws: the first
 * number of `createRandom()` seeded with the two mixed in the `"draw"`
 * stream, so no draw needs those before it.
 *
 * Its numbers never change, since Snake's, Brick Breaker's and Asteroid
 * Breaker's saved games keep only a seed and a count, and `random.spec.ts`
 * pins the first of them.
 */
export function drawAt(seed: number, n: number): number {
  return createRandom(mixSeed(seed, n, "draw"))();
}

/** Describes where a field's random numbers come from: its seed, and how many it has drawn. */
export interface Draws {
  /** The seed everything random on the field is drawn from. */
  readonly seed: number;
  /** How many random draws the field has made, which seeds the next. */
  draws: number;
}

/**
 * Returns a field's next random number, from 0 up to 1, and counts it: the
 * {@link drawAt} of its seed at the new count, so a field saved as its seed
 * and its count draws on as it would have.
 */
export function nextDraw(field: Draws): number {
  field.draws += 1;
  return drawAt(field.seed, field.draws);
}

/**
 * The multiplier each stream mixes a number into a seed with: odd, so each
 * number mixes a seed of its own in a stream, and its own, so the streams part
 * for any number a game counts to.
 */
const SEED_STREAMS = {
  draw: 0x9e3779b1,
  field: 0x85ebca6b,
  makeup: 0xc2b2ae35,
  scenery: 0x165667b1,
} as const;

/**
 * Names what a seed is mixed for: `"draw"`, the `n`th draw of a game that
 * counts its draws ({@link drawAt}); `"field"`, a level's or a wave's field,
 * from its run's seed and its number; `"makeup"`, what a wave made from a
 * seed holds, apart from its field's draws; and `"scenery"`, what is drawn
 * for a level or a wave but never played.
 */
export type SeedStream = keyof typeof SEED_STREAMS;

/**
 * Returns a seed mixed with a number in a stream: a seed of its own for each
 * number, apart from the other streams' for any number a game counts to.
 *
 * Its numbers never change, since Brick Breaker's and Asteroid Breaker's
 * saved games keep a run's seed rather than its level's or its wave's, and
 * Endless's waves are made again from it, and `random.spec.ts` pins the first
 * of each stream's.
 */
export function mixSeed(seed: number, n: number, stream: SeedStream): number {
  return seed ^ Math.imul(n, SEED_STREAMS[stream]);
}

/**
 * Returns a whole number from 0 up to 2³² for four whole numbers, the same
 * every time: a draw that keeps its place whatever else a move drew, since
 * it hangs on no draw before it.
 *
 * Each number counts by its low 32 bits alone, so two 2³² apart hash alike.
 * Its numbers never change, since Fuzz Flux's pinned deals and certificates
 * rely on them bit for bit, and `random.spec.ts` pins them.
 */
export function hashOf(a: number, b: number, c: number, d: number): number {
  let h = 0x9e3779b9 ^ Math.imul(a | 0, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0xc2b2ae35) ^ Math.imul(b | 0, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 13), 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) ^ Math.imul(d | 0, 0xc2b2ae3d);
  h = Math.imul(h ^ (h >>> 15), 0x27d4eb2f);
  return (h ^ (h >>> 14)) >>> 0;
}

/**
 * Returns a share from 0 up to 1 for four whole numbers, the same every
 * time: {@link hashOf}'s number for them over 2³², so it keeps its place
 * whatever else a move drew, as that does.
 */
export function hashShareOf(
  a: number,
  b: number,
  c: number,
  d: number,
): number {
  return hashOf(a, b, c, d) / 2 ** 32;
}

/** Returns a seed for a new deal. */
export function randomSeed(random: () => number = Math.random): number {
  return Math.floor(random() * 2 ** 32) | 0;
}

/**
 * Returns an item drawn from a list by the next number of a random, each as
 * likely.
 *
 * @throws {RangeError} For an empty list.
 */
export function drawFrom<I>(items: readonly I[], random: () => number): I {
  return itemAt(items, Math.floor(random() * items.length));
}

/** Returns a list's items in a random order. */
export function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const pool = [...items];
  const result: T[] = [];
  while (pool.length > 0) {
    result.push(...pool.splice(Math.floor(random() * pool.length), 1));
  }
  return result;
}
