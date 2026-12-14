// The view's feel (C9): every number of how the fuzzballs and the board
// move and live that no beat reads, in squares, milliseconds and shares
// unless a name says otherwise. Every number a beat reads, those inside a
// wave among them, is the rules' (`src/rules/timing.ts`), and the
// timelines read it there. Less motion is a feel of its own, made from the
// design's, so every part of the view that takes a feel plays it alike.

import type { BlinkTiming } from "@fz/core/motion";

/** Describes the numbers of the view's feel (C9): how the fuzzballs and the board move and live. */
export interface Feel {
  /** How long each fuzzball's blink lasts, and how far apart they come. */
  readonly blink: BlinkTiming;

  /** How fast the clump in play glides to its square: how long it takes to cover 63% of the way, a share of 1 - 1/e. */
  readonly glideMs: number;
  /** How far above its squares a new clump starts its glide in. */
  readonly enterFromSquares: number;
  /** How small a turn shrinks the clump, which springs back over `turnMs`. */
  readonly turnScale: number;
  readonly turnMs: number;
  /** How far a turn that squeezes the clump over narrows it, and back, over `squeezeMs`. */
  readonly squeeze: number;
  readonly squeezeMs: number;
  /** How much a fuzzball grows the other way for each share it is squashed or squeezed. */
  readonly bulge: number;
  /** How far a clump settling on the pile breathes taller and back. */
  readonly breath: number;
  /** How long a settling clump's breath takes to move a radian of its swing. */
  readonly breathRadianMs: number;

  /** How far a fuzzball landing at full weight squashes, then springs back, over `squashMs`. */
  readonly squash: number;
  readonly squashMs: number;
  /** How far through its squash a landing fuzzball is squashed most, and starts to spring back. */
  readonly squashTurnAt: number;
  /** How many half turns its spring back swings through: up past its size and back, dying away by its end. */
  readonly squashSpringHalfTurns: number;
  /** How far a squashed fuzzball sinks for each share it is squashed, so its foot stays where it landed. */
  readonly footSink: number;
  /** How hard a clump the player dropped lands, from 0 to 1. */
  readonly dropWeight: number;
  /** How hard a clump that fell by itself lands. */
  readonly setDownWeight: number;
  /** How hard a fuzzball lands from a fall or a tumble. */
  readonly fallWeight: number;
  /** How long after it lands a fuzzball blinks. */
  readonly landBlinkAfterMs: number;
  /** How many rows a clump is dropped before each of its fuzzballs throws a tuft as it lands. */
  readonly dropFluffRows: number;
  readonly dropTufts: number;
  /** How far below a landing fuzzball's middle its tufts are thrown from. */
  readonly dropFluffBelow: number;

  /** How far outside each wall a bolt's head starts and ends its run along a row. */
  readonly boltPast: number;
  /** How long a bolt takes to fade once it has crossed its row. */
  readonly boltFadeMs: number;
  /**
   * How long a bolt shows each of its shapes before it flickers to the
   * next: Infinity, as Less motion has it, for a bolt that keeps one shape.
   */
  readonly boltFlickerMs: number;
  /** How far up a fuzzball hops off its row. */
  readonly hopRise: number;
  /** How large a fuzzball swells as it hops off. */
  readonly hopSwell: number;
  /** How far through its hop a fuzzball starts to fade, gone by its end. */
  readonly hopFadeFrom: number;
  readonly hopTufts: number;
  /** How loud the first column's hop plays, from 0 to 1; each column to the right a little louder. */
  readonly hopGain: number;
  readonly hopGainPerColumn: number;
  /** How long a wave's score line shows. */
  readonly scoreMs: number;
  /** How far above the middle of its top row a wave's score line starts. */
  readonly scoreAbove: number;
  /** How far a score line rises over its time. */
  readonly scoreRise: number;
  /** How far through its time a score line starts to fade. */
  readonly scoreFadeFrom: number;
  /** How far above its score line a later wave of a chain shows its mark. */
  readonly chainAbove: number;
  /** How wide the board shakes, in CSS pixels, half of it each way, for 1 to 4 rows at once. */
  readonly rowShakeCssPx: readonly number[];
  /** How wide a shake of the pile shakes the board, in CSS pixels, through its rattle. */
  readonly shakeCssPx: number;
  /** How long the board's shake takes to halve. */
  readonly shakeHalfMs: number;
  /** How narrow, in CSS pixels, the board's shake is when it stops. */
  readonly shakeStopCssPx: number;

  /** How much taller a fuzzball stretches halfway through a fall. */
  readonly fallStretch: number;
  /** How loud a fall lands. */
  readonly landGain: number;

  /** How far a tumbling fuzzball is turned as it lets go, in radians for each row it will fall, turning back as it falls. */
  readonly tumbleTurnPerRow: number;
  /** How many rungs a tumble's landing may play on, each its own, the same every time. */
  readonly tumbleRungs: number;
  /** How loud each of a shake's first `loudTumbles` tumbles lands; after them only each `quietTumbleEvery`th plays, at `quietTumbleGain`. */
  readonly tumbleGain: number;
  readonly loudTumbles: number;
  readonly quietTumbleEvery: number;
  readonly quietTumbleGain: number;

  /** How long a tuft of fluff flies, each from the least to the most, its own the same every time. */
  readonly tuftLeastMs: number;
  readonly tuftMostMs: number;
  /** How fast a tuft is thrown, in squares a second, from the least to that and the spread more. */
  readonly tuftSpeed: number;
  readonly tuftSpeedSpread: number;
  /** How much faster, in squares a second, every tuft is thrown upward. */
  readonly tuftLift: number;
  /** How fast a tuft's throw slows, by the power of e a second takes off it. */
  readonly tuftDrag: number;
  /** How far a tuft drops, in squares for the square of each second it flies. */
  readonly tuftFall: number;
  /** The most tufts that fly at once, a limit: as many as four rows' 32 hops and a long drop's four landings throw. */
  readonly mostTufts: number;
  /** How much of each throw of tufts Less motion keeps, a share, rounded up. */
  readonly lessMotionFluff: number;
}

/** The numbers of the view's feel, as the design and its sketch pin them. */
export const PINNED_FEEL: Feel = {
  blink: { blinkMs: 120, blinkLeastMs: 3000, blinkMostMs: 8000 },

  glideMs: 32,
  enterFromSquares: 0.6,
  turnScale: 0.88,
  turnMs: 110,
  squeeze: 0.14,
  squeezeMs: 160,
  bulge: 0.6,
  breath: 0.03,
  breathRadianMs: 60,

  squash: 0.2,
  squashMs: 220,
  squashTurnAt: 0.27,
  squashSpringHalfTurns: 1.5,
  footSink: 0.4,
  dropWeight: 1,
  setDownWeight: 0.6,
  fallWeight: 0.8,
  landBlinkAfterMs: 40,
  dropFluffRows: 3,
  dropTufts: 1,
  dropFluffBelow: 0.4,

  boltPast: 0.4,
  boltFadeMs: 140,
  boltFlickerMs: 45,
  hopRise: 0.5,
  hopSwell: 1.28,
  hopFadeFrom: 0.3,
  hopTufts: 4,
  hopGain: 0.7,
  hopGainPerColumn: 0.04,
  scoreMs: 800,
  scoreAbove: 0.2,
  scoreRise: 0.7,
  scoreFadeFrom: 0.7,
  chainAbove: 0.9,
  rowShakeCssPx: [0, 0, 2.5, 5],
  shakeCssPx: 7,
  shakeHalfMs: 80,
  shakeStopCssPx: 0.05,

  fallStretch: 0.06,
  landGain: 0.9,

  tumbleTurnPerRow: Math.PI / 2,
  tumbleRungs: 3,
  tumbleGain: 0.8,
  loudTumbles: 6,
  quietTumbleEvery: 3,
  quietTumbleGain: 0.6,

  tuftLeastMs: 420,
  tuftMostMs: 680,
  tuftSpeed: 1.2,
  tuftSpeedSpread: 2.2,
  tuftLift: 1.2,
  tuftDrag: 5,
  tuftFall: 0.9,
  mostTufts: 132,
  lessMotionFluff: 0.25,
};

/**
 * Returns a feel as the player sets motion: itself where they welcome it,
 * and with Less motion where not, so a feel tuned while playing keeps its
 * numbers either way.
 */
export function feelFor(feel: Feel, welcomesMotion: boolean): Feel {
  return welcomesMotion ? feel : lessMotionOf(feel);
}

/**
 * Returns a feel with Less motion: no shake of the board, no tumbling
 * spin, a bolt that holds its shape, a hop that neither rises nor swells,
 * and a quarter of each throw of tufts, rounded up.
 */
function lessMotionOf(feel: Feel): Feel {
  return {
    ...feel,
    rowShakeCssPx: feel.rowShakeCssPx.map(() => 0),
    shakeCssPx: 0,
    tumbleTurnPerRow: 0,
    boltFlickerMs: Number.POSITIVE_INFINITY,
    hopRise: 0,
    hopSwell: 1,
    hopTufts: Math.ceil(feel.hopTufts * feel.lessMotionFluff),
    dropTufts: Math.ceil(feel.dropTufts * feel.lessMotionFluff),
  };
}
