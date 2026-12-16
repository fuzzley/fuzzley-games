/**
 * Every number of the feel, in one place, so tuning changes numbers and
 * never code.
 *
 * Times are in ms and distances in squares unless a name says otherwise.
 */

export const FEEL = {
  /** A held arrow key waits this long, then repeats. */
  keyDelay: 167,
  keyRepeat: 33,
  /** A row a clump is moved down by hand takes this long while Down is held. */
  softRow: 45,
  /** A clump on the pile settles after this long without a move. */
  settle: 500,
  /** Moves and turns that can put the settling off, for one clump. */
  settleMoves: 12,
  /** The next clump waits this long after the board is at rest. */
  entry: 90,

  /** A touch that moves less than this, in CSS px, and lifts in time, is a tap. */
  tapTravel: 10,
  tapTime: 250,
  /** A flick down this many squares long, this fast, drops the clump. */
  flickRows: 2,
  flickTime: 160,
  /** A clump glides to its square this fast: the time to cover 63% of the way. */
  glide: 32,
  /** A turn shrinks the clump to this and lets it spring back. */
  turnPop: 0.88,
  turnTime: 110,

  /** A fuzzball that lands squashes by this share, then springs back. */
  squash: 0.2,
  squashTime: 220,
  /** Static runs along a full row, a square in this long. */
  sparkSquare: 20,
  /** A fuzzball stands frizzed this long after static reaches it, then hops. */
  frizzHold: 80,
  /** A fuzzball hops off in this long. */
  hop: 150,
  hopRise: 0.5,
  hopSwell: 1.28,
  /** What is left waits this long, then falls. */
  beforeFall: 40,
  /** A fall of D squares takes fallBase + fallPer x D^fallPower. */
  fallBase: 70,
  fallPer: 55,
  fallPower: 0.7,
  /** A wave of a chain starts this long after the last came to rest. */
  betweenWaves: 90,
  /** Tufts a fuzzball leaves when it hops off. */
  tufts: 4,

  /** A shake rattles the board this long, this wide in CSS px. */
  shakeTime: 520,
  shakeWidth: 7,
  /** Each fuzzball lets go at a moment of its own inside this long. */
  letGo: 220,

  /** The board's shake, in CSS px, for 1 to 4 rows at once. */
  rowShake: [0, 0, 2.5, 5],
  /** A shake of the board halves in this long. */
  shakeHalves: 80,

  /** A fuzzball at rest blinks every so often, between these. */
  blinkFrom: 3000,
  blinkTo: 8000,
  blink: 120,
  /** One left alone this long, with 2 or more above it, falls asleep. */
  asleepAfter: 18000,
  /** The pile is near the rim when it stands within this many rows of it. */
  nearRim: 3,
  /**
   * At the end, the pile falls asleep this long for each square of distance
   * from where the clumps came in.
   */
  nodOff: 45,
};
