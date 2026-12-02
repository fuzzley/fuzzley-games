// The design's sketch's seeded numbers, `seeded()` in its art/kit.mjs,
// bit for bit, so the solver's random dresser and decorator draw the
// sketch's own numbers and play its own looks and rooms. The report
// (tools/report-visits.mjs) loads them through Vite, so this is held as the
// rules are (eslint.config.js), to their fence.

/**
 * Returns a source of numbers from 0 up to 1 that gives the same numbers for
 * the same seed, as the sketch's `seeded()` does: a 32-bit xorshift, the seed
 * taken by its low 32 bits, and 0 taken as 1, since a xorshift from 0 gives
 * nothing but 0.
 */
export function seeded(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}
