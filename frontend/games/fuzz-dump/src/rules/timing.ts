/**
 * Describes every number the beats and the clock read, each in steps,
 * which are milliseconds.
 *
 * The view's timelines read the beats' numbers from the same record as the
 * rules, the one each rest's or shake's event carries, so what is drawn and
 * how long the pile is busy can't disagree, however the debug menu tunes
 * them.
 */
export interface Timing {
  /** The most steps one frame takes, however long it was, so a stall slows the game rather than leaping it on. */
  readonly maxStepsPerFrame: number;
  /** How long the clump takes to fall a row by itself at each level, from level 1; past the last level, as at the last. */
  readonly fallMsByLevel: readonly number[];
  /** How long the clump takes to fall a row while Move down is held. */
  readonly softRowMs: number;
  /** How long a held Left or Right waits after its first move before it moves again. */
  readonly keyDelayMs: number;
  /** How long a held Left or Right waits between its moves after the first wait. */
  readonly keyRepeatMs: number;
  /** How long a clump lies on the pile before it comes to rest, counted again from a restart. */
  readonly settleMs: number;
  /** How many moves and turns made on the pile may start a clump's settle again: a count of moves, not a time. */
  readonly settleRestarts: number;
  /** How long after a clump comes to rest the first wave of a chain starts, where it filled a row. */
  readonly firstWaveAfterMs: number;
  /** How long static takes to cross one square of a full row, running from the left wall. */
  readonly sparkSquareMs: number;
  /** How long a fuzzball stands frizzed once static reaches it, before it hops off. */
  readonly frizzHoldMs: number;
  /** How long a fuzzball takes to hop off. */
  readonly hopMs: number;
  /** How long what a wave cut loose waits, once a whole row's static, frizz and hop have played, before it falls. */
  readonly beforeFallMs: number;
  /** How long a group takes to fall, by how many rows it falls, from 1: 70 + 55 × rows^0.7, rounded. */
  readonly groupFallMsByRows: readonly number[];
  /** How long after the last of a wave has landed the next wave starts, or the pile is at rest. */
  readonly betweenWavesMs: number;
  /** How long the next clump waits once the pile is at rest, before it starts to fall. */
  readonly entryMs: number;
  /** How long a shake rattles the pile, every fuzzball on end, before they let go. */
  readonly rattleMs: number;
  /** How long after the rattle each fuzzball a shake shakes loose may let go, each at a moment of its own. */
  readonly letGoWithinMs: number;
  /** How long after the last tumbling fuzzball has landed the rows a shake filled start to clear. */
  readonly afterTumbleMs: number;
  /** How long a fuzzball waits to nod off at the end of a game for each square of distance from where the clumps come in. */
  readonly nodOffSquareMs: number;
  /** How long the end of a game goes on once the farthest fuzzball begins to nod off. */
  readonly nodOffTailMs: number;
}

/**
 * The numbers the beats and the clock read, as the design's sketch has
 * them, in its numbers of the feel and the arithmetic of its view, but for
 * the most steps a frame takes, which is the game's own.
 *
 * The two powers of the sketch are tables, since the rules keep to exact
 * arithmetic: a row's fall time by level, `1000 × 0.84^(level - 1)`, and a
 * group's by rows fallen, each rounded.
 */
export const PINNED_TIMING: Timing = {
  maxStepsPerFrame: 100,
  fallMsByLevel: [
    1000, 840, 706, 593, 498, 418, 351, 295, 248, 208, 175, 147, 123, 104, 87,
  ],
  softRowMs: 45,
  keyDelayMs: 167,
  keyRepeatMs: 33,
  settleMs: 500,
  settleRestarts: 12,
  firstWaveAfterMs: 50,
  sparkSquareMs: 20,
  frizzHoldMs: 80,
  hopMs: 150,
  beforeFallMs: 40,
  groupFallMsByRows: [
    125, 159, 189, 215, 240, 263, 285, 306, 326, 346, 365, 383, 401, 419, 436,
  ],
  betweenWavesMs: 90,
  entryMs: 90,
  rattleMs: 260,
  letGoWithinMs: 220,
  afterTumbleMs: 120,
  nodOffSquareMs: 45,
  nodOffTailMs: 500,
};
