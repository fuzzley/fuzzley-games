// Move-event timing and amplitude details for picking up, refused swaps,
// huddles, hops, run-ins, made specials, wave marks, falls, and landings.

/** Describes move-event detail numbers for input, bunches, made specials, marks, and falls. */
export interface WaveDetailsFeel {
  /** How long a fuzzball put down takes to spring back to its size. */
  readonly putDownMs: number;
  /** How long a special set off where it stands waits before it goes off. */
  readonly setOffWaitMs: number;
  /** How hard the two of a refused swap shake their heads as they lean out, dying away over the refused swap. */
  readonly refusedWobble: number;
  /** How long they look cross. */
  readonly refusedCrossMs: number;
  /** How far a head shaken with a wobble of 1 sways each way. */
  readonly wobbleSquares: number;
  /** How long a wobble's sway takes to turn a radian. */
  readonly wobbleRadianMs: number;
  /** How small a bunch shrinks as it huddles. */
  readonly huddleScale: number;
  /** How far apart the bunches of a wave hop off. */
  readonly bunchGapMs: number;
  /** How much of a hop's time its fade takes. */
  readonly hopFadeLength: number;
  /** How hard tufts fly where nothing throws them harder, as a run-in's and the first wave's hops' do. */
  readonly tuftPower: number;
  /** The most tufts a later wave adds to each fuzzball that hops off, a tuft a wave. */
  readonly mostWaveTufts: number;
  /** How much harder its tufts fly for each wave before its own. */
  readonly tuftPowerPerWave: number;
  /** How far the ring a fuzzball leaves as it hops off spreads. */
  readonly hopRingSquares: number;
  /** How long that ring takes to spread. */
  readonly hopRingMs: number;
  /** How small the rest of a bunch shrinks as it runs into the special it makes. */
  readonly runInScale: number;
  /** How far through its run it starts to fade, which it takes the rest of the way to do. */
  readonly runInFadeFrom: number;
  /** How many tufts each fuzzball that runs in leaves. */
  readonly runInTufts: number;
  /** How long before the run-in ends the special shows. */
  readonly madeLeadMs: number;
  /** How long a special made takes to lay its fur down. */
  readonly madeFurDownMs: number;
  /** How far the white ring spreads as a special is made. */
  readonly madeWhiteRingSquares: number;
  /** How long it takes to spread. */
  readonly madeWhiteRingMs: number;
  /** How far the ring in the special's color spreads. */
  readonly madeInkRingSquares: number;
  /** How long after the white one it starts. */
  readonly madeInkRingAfterMs: number;
  /** How long it takes to spread. */
  readonly madeInkRingMs: number;
  /** How hard the tufts fly as a special is made. */
  readonly madeTuftPower: number;
  /** How long a special made stands wide-eyed over the board. */
  readonly madeStareMs: number;
  /** How far the board dims as a frizzball is made. */
  readonly frizzballMadeDim: number;
  /** How long it stays dim before it brightens. */
  readonly frizzballMadeDimWaitMs: number;
  /** How long it takes to brighten. */
  readonly frizzballMadeDimMs: number;
  /** How far toward the frizzball made everyone on the board looks. */
  readonly frizzballMadeLook: number;
  /** How long they look at it, wide-eyed. */
  readonly frizzballMadeStareMs: number;
  /** How much of a hop's time after a bunch's last hop is due passes before the board's wait to fall starts. */
  readonly fallAfterHop: number;
  /** How long the board waits to fall after a bunch's run-in ends. */
  readonly fallAfterMadeMs: number;
  /** How far above a bunch's middle its wave's mark shows. */
  readonly markAboveSquares: number;
  /** How long a wave's mark shows. */
  readonly markMs: number;
  /** How far it rises as it shows. */
  readonly markRiseSquares: number;
  /** How far down along its fall a fuzzball looks as it falls. */
  readonly fallLook: number;
  /** How much a falling fuzzball narrows across its fall. */
  readonly fallNarrow: number;
  /** How many times as fast as its fall a falling fuzzball's stretch grows, so that it is whole at 1 over this of the way. */
  readonly fallStretchGrowth: number;
  /** How much a landing widens across its fall as it squashes. */
  readonly landWiden: number;
  /** How long after it lands a fuzzball blinks. */
  readonly landBlinkAfterMs: number;
  /** How long a blink keeps the eyes shut. */
  readonly blinkMs: number;
  /** How long a wave that lets nothing fall waits after its last moment. */
  readonly restWithoutFallMs: number;
  /** How long after a wave's bunches hop off a special the move sets off goes off. */
  readonly blastAfterMs: number;
}

/** The sketch's move-event detail numbers for input, bunches, made specials, marks, and falls. */
export const WAVE_DETAILS_FEEL: WaveDetailsFeel = {
  putDownMs: 160,
  setOffWaitMs: 30,
  refusedWobble: 0.5,
  refusedCrossMs: 380,
  wobbleSquares: 0.07,
  wobbleRadianMs: 18,
  huddleScale: 0.93,
  bunchGapMs: 50,
  hopFadeLength: 0.75,
  tuftPower: 1,
  mostWaveTufts: 6,
  tuftPowerPerWave: 0.06,
  hopRingSquares: 0.75,
  hopRingMs: 220,
  runInScale: 0.5,
  runInFadeFrom: 0.5,
  runInTufts: 3,
  madeLeadMs: 20,
  madeFurDownMs: 260,
  madeWhiteRingSquares: 1.5,
  madeWhiteRingMs: 380,
  madeInkRingSquares: 1,
  madeInkRingAfterMs: 60,
  madeInkRingMs: 320,
  madeTuftPower: 1.4,
  madeStareMs: 560,
  frizzballMadeDim: 0.4,
  frizzballMadeDimWaitMs: 200,
  frizzballMadeDimMs: 500,
  frizzballMadeLook: 0.9,
  frizzballMadeStareMs: 620,
  fallAfterHop: 0.6,
  fallAfterMadeMs: 180,
  markAboveSquares: 0.5,
  markMs: 620,
  markRiseSquares: 0.5,
  fallLook: 0.8,
  fallNarrow: 0.1,
  fallStretchGrowth: 1.4,
  landWiden: 0.16,
  landBlinkAfterMs: 20,
  blinkMs: 110,
  restWithoutFallMs: 150,
  blastAfterMs: 20,
};
