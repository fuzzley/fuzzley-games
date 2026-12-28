/**
 * Describes every number of how the game moves and looks alive, none of
 * which changes what a game comes to but {@link nudge}, which steers you.
 *
 * Lengths are in widths, 1 the distance between two neighbors in a flock,
 * and a share is of a fuzzball's own size. A time ends its name in `Ms` and
 * is in milliseconds of play, and an angle ends it in `Degrees`. A function
 * that reckons with one is handed this record, so the debug menu can tune it
 * in play.
 */
export interface Feel {
  // A wake.

  /** How long a woken sleeper's eyes are wide and its fur on end. */
  readonly wokenMs: number;
  /** How large it grows, as a share of its size, before it rises. */
  readonly wokenScale: number;
  /** How long it grows where it woke before it rises. */
  readonly floatAfterMs: number;
  /** How fast it starts to rise, in widths a second. */
  readonly floatSpeed: number;
  /** How much its rise has gathered: the widths it adds in the first second, and more by the time squared. */
  readonly floatGather: number;
  /** How far to each side it sways as it rises. */
  readonly floatSway: number;
  /** How long it takes to sway there and back. */
  readonly floatSwayMs: number;
  /** Over how many widths, up to {@link floatGoneAbove}, it fades out, or over all it has left to rise where that is less. */
  readonly floatFade: number;
  /** How far over the sky's top it is gone. */
  readonly floatGoneAbove: number;

  // Tufts and rings.

  /** How many tufts of fur a wake throws, a whole number. */
  readonly tufts: number;
  /** How far a tuft flies. */
  readonly tuftFly: number;
  /** How long a tuft takes to fly 63% of its way, a share of 1 - 1/e. */
  readonly tuftFlyMs: number;
  /** How far a tuft falls in its first second, and more by the time squared. */
  readonly tuftFall: number;
  /** How long a tuft takes to fade. */
  readonly tuftMs: number;
  /** How large a tuft is, as a share of the size it is drawn at. */
  readonly tuftScale: number;
  /** How long the ring at a wake, a stir or a landing spreads and fades. */
  readonly ringMs: number;
  /** The ring's radius as it starts. */
  readonly ringFrom: number;
  /** How fast its radius grows, in widths a second. */
  readonly ringSpeed: number;
  /** How long the ring where a yawn pops spreads and fades. */
  readonly popMs: number;
  /** That ring's radius as it starts. */
  readonly popFrom: number;
  /** How fast its radius grows, in widths a second. */
  readonly popSpeed: number;
  /** How long the puff over you as you turn drowsy rises and fades. */
  readonly puffMs: number;
  /** How opaque the puff is as it starts, from 0 to 1. */
  readonly puffAlpha: number;
  /** How far over your middle the puff starts. */
  readonly puffFrom: number;
  /** How fast the puff rises, in widths a second. */
  readonly puffSpeed: number;
  /** How much larger the puff grows each second, as a share of its size. */
  readonly puffGrowth: number;

  // A jolt.

  /** How long a bolt shows, fading. */
  readonly boltMs: number;
  /** How long a bolt holds its zigzag before it takes another. */
  readonly boltFlickerMs: number;
  /** How far apart a bolt's corners are along it. */
  readonly boltCornerEvery: number;
  /** How far off its line a bolt's corners reach, at the most. */
  readonly boltJag: number;
  /** How far off it they reach at the least, as a share of {@link boltJag}. */
  readonly boltJagLeast: number;
  /** How wide a bolt is drawn. */
  readonly boltWidth: number;
  /** How far up a bolt goes that found no sleeper of the flock. */
  readonly boltMissHeight: number;
  /** The height at which a jolt's two bolts run along the rug, one toward each wall. */
  readonly boltRugY: number;
  /** How far short of its wall each of those two stops. */
  readonly boltRugShort: number;
  /** How far a jolt shakes the sky, at its start. */
  readonly shake: number;
  /** How long the shake takes to halve. */
  readonly shakeHalvesMs: number;

  // Asleep in the flock.

  /** How wide a sleeper lies, as a share of its size. */
  readonly asleepWide: number;
  /** How tall a sleeper lies. */
  readonly asleepTall: number;
  /** How much of its size a sleeper's breath takes off its width and adds to its height, and back. */
  readonly breath: number;
  /** How long a breath in and out takes. */
  readonly breathMs: number;
  /** How far under its place a sinker is drawn, by its weight. */
  readonly sinkerHangs: number;
  /** How wide a yawner stretches before it yawns. */
  readonly stretchWide: number;
  /** How tall a yawner stretches. */
  readonly stretchTall: number;
  /** How far each way a sleeper rocks before it rolls out. */
  readonly rockDegrees: number;
  /** How long it takes to rock there and back. */
  readonly rockMs: number;
  /** How far a sleeper's fur has risen while static is on its way to it, as a fuzzball's lift, which the frame baked nearest to it shows. */
  readonly struckLift: number;

  // In the air.

  /** About how long a tumbler takes to turn right round, to the side it swings to: so many whole turns fill its fall, so it lands upright. */
  readonly tumbleTurnMs: number;
  /** How much of its size a yawn's wobble adds to its width and takes off its height, and back. */
  readonly yawnWobble: number;
  /** How long a yawn takes to wobble there and back. */
  readonly yawnWobbleMs: number;
  /** How large a spark is, as a share of the size it is drawn at. */
  readonly sparkScale: number;

  // You, and those on the rug.

  /** How far up your eyes look. */
  readonly lookUp: number;
  /** How far to the side your eyes look at a full slide, or at a napper you push. */
  readonly lookAside: number;
  /** How far down your eyes look while drowsy. */
  readonly lookDrowsy: number;
  /** How long you take to come 63% of the way to how you should lean, look or sag, a share of 1 - 1/e, and the rest as gently: above 0. */
  readonly leanMs: number;
  /** How far you lean for each width a second you slide. */
  readonly leanDegrees: number;
  /** The most you lean into a slide. */
  readonly leanMostDegrees: number;
  /** How far you lean into a napper as you push it. */
  readonly pushLeanDegrees: number;
  /** How far a slide button slides you where it is pressed with no hold, as a switch or a screen reader presses it, and a key let go before a frame sees it. */
  readonly nudge: number;
  /** How far a napper leans away from you as it is about to wake, less the less you have pushed it. */
  readonly napperLeanDegrees: number;
  /** How far a napper's fur has risen as it is about to wake, as a fuzzball's lift. */
  readonly napperLift: number;
  /** How far under the rug's middle a napper is drawn, as it sags. */
  readonly napperHangs: number;
  /** How long a tumbler that has landed takes to come over to its place on the rug, which is elsewhere where there was no room: fast, then slowing, and above 0. */
  readonly landingMs: number;
  /** How wide a napper lies, you while drowsy, and you and the flock once the game is over. */
  readonly sagWide: number;
  /** How tall they lie. */
  readonly sagTall: number;

  // The end.

  /** How long the flock takes to settle where it landed, and you to nod off: fast, then slowing, and above 0. */
  readonly settleMs: number;
  /** How far the flock sinks into the rug as it settles. */
  readonly settleDrop: number;

  // Pacing the scene and the shell share.

  /** How long a wave's flock is named once it has come, time to read it. */
  readonly flockNamedMs: number;
  /** How long after a wake the next one still climbs the notes, rather than starting them again. */
  readonly ladderHoldsMs: number;
  /** How long after the end its card waits to open. */
  readonly endCardMs: number;
  /** How long after the end a new best is heard, over the last of the end's lullaby. */
  readonly endBestMs: number;
}

/** The numbers the design settled on. */
export const PINNED_FEEL: Feel = {
  wokenMs: 260,
  wokenScale: 1.12,
  floatAfterMs: 140,
  floatSpeed: 1.2,
  floatGather: 3.4,
  floatSway: 0.18,
  floatSwayMs: 1257,
  floatFade: 2,
  floatGoneAbove: 0.3,

  tufts: 4,
  tuftFly: 0.9,
  tuftFlyMs: 167,
  tuftFall: 0.6,
  tuftMs: 500,
  tuftScale: 0.6,
  ringMs: 300,
  ringFrom: 0.35,
  ringSpeed: 1.6,
  popMs: 300,
  popFrom: 0.2,
  popSpeed: 0.9,
  puffMs: 400,
  puffAlpha: 0.8,
  puffFrom: 0.5,
  puffSpeed: 1.2,
  puffGrowth: 1.5,

  boltMs: 160,
  boltFlickerMs: 50,
  boltCornerEvery: 0.3,
  boltJag: 0.13,
  boltJagLeast: 0.6,
  boltWidth: 0.09,
  boltMissHeight: 2.5,
  boltRugY: 0.95,
  boltRugShort: 0.5,
  shake: 0.12,
  shakeHalvesMs: 77,

  asleepWide: 1.04,
  asleepTall: 0.93,
  breath: 0.02,
  breathMs: 2856,
  sinkerHangs: 0.07,
  stretchWide: 0.95,
  stretchTall: 1.1,
  rockDegrees: 16,
  rockMs: 312.5,
  struckLift: 0.7,

  tumbleTurnMs: 900,
  yawnWobble: 0.15,
  yawnWobbleMs: 900,
  sparkScale: 0.9,

  lookUp: 0.025,
  lookAside: 0.02,
  lookDrowsy: 0.01,
  leanMs: 70,
  leanDegrees: 1.4,
  leanMostDegrees: 10,
  pushLeanDegrees: 8,
  nudge: 1,
  napperLeanDegrees: 8,
  napperLift: 0.5,
  napperHangs: 0.03,
  landingMs: 150,
  sagWide: 1.06,
  sagTall: 0.9,

  settleMs: 600,
  settleDrop: 0.12,

  flockNamedMs: 2600,
  ladderHoldsMs: 1500,
  endCardMs: 1200,
  endBestMs: 1500,
};

/**
 * Returns a feel as the player sets motion: itself where they welcome it,
 * and with Less motion where not, so a feel tuned in play keeps its numbers
 * either way.
 */
export function feelFor(feel: Feel, welcomesMotion: boolean): Feel {
  return welcomesMotion ? feel : lessMotionOf(feel);
}

/**
 * Returns a feel with Less motion: 1 tuft at a wake, no shake, a bolt that
 * holds one shape, no sway as a woken sleeper rises, no breath, no turning
 * round as a tumbler falls, which only comes upright from its rock, no wobble
 * of a yawn and no lean of yours. What tells the player something still moves,
 * as a sleeper rocks before it rolls out and a tumbler comes over to where it
 * is in your way, and so does the flock as it settles at the end, slowly and
 * once.
 */
function lessMotionOf(feel: Feel): Feel {
  return {
    ...feel,
    tufts: Math.min(1, feel.tufts),
    shake: 0,
    boltFlickerMs: Number.POSITIVE_INFINITY,
    floatSway: 0,
    breath: 0,
    tumbleTurnMs: Number.POSITIVE_INFINITY,
    yawnWobble: 0,
    leanDegrees: 0,
    pushLeanDegrees: 0,
  };
}
