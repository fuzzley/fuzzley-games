// Dressing room, clinger, makeover, picture, hop, refusal and idle feel numbers.

/** Describes the feel of dressing room actions, clingers, makeovers, pictures, hops, refusals and resting idle motion. */
export interface DressingFeel {
  /** How long a tile pressed takes to dip. */
  readonly pressMs: number;
  /** How far a tile pressed dips, as a share of its size. */
  readonly pressDip: number;
  /** How long a thing takes to fly from its tile to the fuzzball. */
  readonly flyMs: number;
  /** How high the arc it flies on rises. */
  readonly flyArc: number;
  /** How large it starts its flight, as a share of its size. */
  readonly flyFrom: number;
  /** How long the fur takes to settle as a thing lands. */
  readonly landMs: number;
  /** How far a hat sinks into the fur as it lands. */
  readonly sink: number;
  /** How far the fur squashes as a thing lands, as a share of its height. */
  readonly squash: number;
  /** How long the blink a landing gives lasts. */
  readonly blinkMs: number;
  /** How long a thing taken off takes to lift. */
  readonly liftMs: number;
  /** How long it takes to fly home to its tile, fading. */
  readonly flyBackMs: number;
  /** How long a clinger takes to fly to the fur, spinning. */
  readonly clingFlyMs: number;
  /** How long it wobbles once it sticks. */
  readonly clingWobbleMs: number;
  /** How long a look takes to puff away for Surprise me. */
  readonly poofMs: number;
  /** How far apart the new look's things land. */
  readonly surpriseGapMs: number;
  /** How long a picture's flash lasts. */
  readonly flashMs: number;
  /** How long its print takes to rise. */
  readonly printMs: number;
  /** How long after Surprise me shows its new look the look's things have sprung on, which the wishes it grants or breaks are played from. */
  readonly surpriseLandsMs: number;
  /** How long a fuzzball at rest takes to breathe in and out. */
  readonly breathMs: number;
  /** How far apart a fuzzball at rest blinks. */
  readonly blinkEveryMs: number;
  /** How far a fuzzball at rest swells and squashes as it breathes, as a share of its height. */
  readonly breathSquash: number;
  /** How far into each while between blinks a fuzzball at rest blinks. */
  readonly blinkAfterMs: number;
  /** How many whiles between blinks a fuzzball at rest glances aside once in. */
  readonly glanceEvery: number;
  /** Which of those whiles it glances in, counting from 0. */
  readonly glanceIn: number;
  /** How far into that while it starts to glance. */
  readonly glanceFromMs: number;
  /** How far into it it looks ahead again. */
  readonly glanceUntilMs: number;
  /** How far across it glances. */
  readonly glanceX: number;
  /** How far down it glances. */
  readonly glanceY: number;
  /** How far a thing flying to the fuzzball is turned as it leaves its tile, in degrees, coming straight as it lands. */
  readonly flyTurn: number;
  /** How far the fuzzball rises as a seat flies in under it. */
  readonly seatLift: number;
  /** How far past a landing's squash or shift its wobble is scaled, as a wobble's first swing reaches a little over half its size. */
  readonly landWobble: number;
  /** How much of the squash a thing that lands lightly gives the fur, anything but a hat or a seat, as a share. */
  readonly landLight: number;
  /** How far a hat shrinks as it sinks into the fur, as a share of its size. */
  readonly hatLandShrink: number;
  /** How far glasses swell as they land, as a share of their size. */
  readonly glassesLandSwell: number;
  /** How far glasses drop as they land. */
  readonly glassesLandDrop: number;
  /** How far a neck thing turns as it lands, in degrees. */
  readonly neckLandTurn: number;
  /** How far a neck thing swells as it lands, as a share of its size. */
  readonly neckLandSwell: number;
  /** How far a face thing swells as it lands, as a share of its size. */
  readonly faceLandSwell: number;
  /** How far a seat drops as the fuzzball lands on it. */
  readonly seatLandDrop: number;
  /** How far a seat swells as the fuzzball lands on it, as a share of its size. */
  readonly seatLandSwell: number;
  /** How far up the eyes look at a hat as it lands. */
  readonly hatGlanceUp: number;
  /** How long they look up at it. */
  readonly hatGlanceMs: number;
  /** How long fluff takes to fly and fall, where a moment doesn't say. */
  readonly fluffMs: number;
  /** How many tufts fly from the fur as a hat lands. */
  readonly hatFluff: number;
  /** How far they fly out over their life, in units, which each tuft scales by a factor of its own. */
  readonly hatFluffSpeed: number;
  /** How far either side of straight up they fly, in degrees. */
  readonly hatFluffSpread: number;
  /** How far up they are flung as well. */
  readonly hatFluffRise: number;
  /** How far below the fuzzball's middle they fly from, up being less than 0. */
  readonly hatFluffY: number;
  /** What the length of a hat's id is multiplied by for the seed its fluff is scattered from. */
  readonly hatFluffSeed: number;
  /** How many tufts fly from the fur as the fuzzball lands on a seat. */
  readonly seatFluff: number;
  /** How far they fly out over their life, in units, which each tuft scales by a factor of its own. */
  readonly seatFluffSpeed: number;
  /** The angle, in degrees clockwise from straight up, from which they fly. */
  readonly seatFluffFrom: number;
  /** The angle to which they fly. */
  readonly seatFluffTo: number;
  /** How far below the fuzzball's middle they fly from. */
  readonly seatFluffY: number;
  /** What the length of a seat's id is multiplied by for the seed its fluff is scattered from. */
  readonly seatFluffSeed: number;
  /** How far the eyes look toward a place at the most. */
  readonly gazeMost: number;
  /** How far a place is for each unit the eyes look toward it, where they look less than their most. */
  readonly gazeNear: number;
  /** How far below the fuzzball's middle its eyes look from. */
  readonly eyesBelow: number;
  /** How far a thing taken off lifts before it flies home. */
  readonly liftHeight: number;
  /** How far it swells as it lifts, as a share of its size. */
  readonly liftSwell: number;
  /** How far above a thing lifting off the eyes look. */
  readonly liftGlanceAbove: number;
  /** How far the fur swells as a thing comes off it, as a share of its height. */
  readonly offSquash: number;
  /** How long the fur takes to settle as a thing comes off it. */
  readonly offSettleMs: number;
  /** How far a thing flying home turns by the time it reaches its tile, in degrees. */
  readonly flyHomeTurn: number;
  /** How high the arc a clinger flies on rises. */
  readonly clingArc: number;
  /** How large a clinger starts its flight, as a share of its drawing. */
  readonly clingFlyFrom: number;
  /** How large a clinger is drawn stuck in the fur, as a share of its drawing, which its flight grows to. */
  readonly clingerSize: number;
  /** How far a clinger is turned as it leaves its tile, in degrees, spinning to its own turn as it sticks. */
  readonly clingSpin: number;
  /** How long the eyes look at a clinger once it sticks. */
  readonly clingGlanceMs: number;
  /** How far the fur sways as a clinger sticks, in degrees. */
  readonly clingSway: number;
  /** How far a clinger turns as it wobbles, in degrees. */
  readonly clingWobbleTurn: number;
  /** How far it swells as it wobbles, as a share of its size. */
  readonly clingWobbleSwell: number;
  /** How long after the tap Shake off's clingers are gone. */
  readonly shakeOffAtMs: number;
  /** How far the fuzzball leans as it shakes them off, in degrees, dying away. */
  readonly shakeOffTurn: number;
  /** How long its shake takes to turn through a radian, a whole shake taking 2π as long. */
  readonly shakeOffRadianMs: number;
  /** How long its shake takes to die away. */
  readonly shakeOffMs: number;
  /** How long its eyes are shut as it shakes. */
  readonly shakeOffBlinkMs: number;
  /** How long after the tap the first clinger shaken off sounds. */
  readonly shakeOffCuesFromMs: number;
  /** How long after a clinger shaken off sounds the next does. */
  readonly shakeOffCuesGapMs: number;
  /** How many clingers shaken off sound at the most. */
  readonly shakeOffCuesMost: number;
  /** How far a thing worn, or a clinger, swells as it is dyed, which a wobble eases. */
  readonly dyedSwell: number;
  /** How long a thing worn, or a clinger, wobbles as it is dyed. */
  readonly dyedMs: number;
  /** How far the fur squashes as everything puffs away. */
  readonly poofSquash: number;
  /** How far everything worn shrinks as it puffs away, as a share of its size. */
  readonly poofShrink: number;
  /** How long after the tap the cloud of fluff a look puffs away in flies. */
  readonly poofCloudAtMs: number;
  /** How many tufts the cloud of fluff a look puffs away in holds. */
  readonly poofTufts: number;
  /** How far the cloud's tufts fly. */
  readonly poofSpeed: number;
  /** How long the cloud's tufts take to fall and fade. */
  readonly poofCloudMs: number;
  /** The seed the cloud's tufts are scattered from. */
  readonly poofSeed: number;
  /** How long each thing of a new look takes to spring on, and its charge to spring up. */
  readonly arriveMs: number;
  /** How large each thing of a new look starts, as a share of its size. */
  readonly arriveFrom: number;
  /** How many times faster a thing of a new look shows than it springs on. */
  readonly arriveFadeIn: number;
  /** How far below its charge a new look's fur springs up from. */
  readonly surpriseChargeDrop: number;
  /** How far the fur wobbles as a new look lands. */
  readonly surpriseSquash: number;
  /** How long the fur wobbles as a new look lands. */
  readonly surpriseWobbleMs: number;
  /** How long the eyes are shut as a new look lands. */
  readonly surpriseBlinkMs: number;
  /** How long after a new look lands the eyes are happy until. */
  readonly surpriseHappyUntilMs: number;
  /** How long after Restart's or the album's look lands the eyes are happy until, as long as the sketch plays them. */
  readonly madeOverHappyUntilMs: number;
  /** How far a hop at a tap lifts the fuzzball, four times as high as it rises. */
  readonly hopLift: number;
  /** How far the fuzzball shakes its head at a tap that does nothing, in degrees, which dies away. */
  readonly refusalTurn: number;
  /** How long its head shake takes to turn a radian. */
  readonly refusalRadianMs: number;
  /** How long its head shake takes to die away. */
  readonly refusalMs: number;
  /** How long its eyes are shut as it shakes its head. */
  readonly refusalBlinkMs: number;
  /** How long the eyes are happy as a picture is taken. */
  readonly pictureHappyMs: number;
}

/** The dressing room, clinger, makeover, picture, hop, refusal and idle feel as the design sets it. */
export const DRESSING_FEEL: DressingFeel = {
  pressMs: 90,
  pressDip: 0.07,
  flyMs: 240,
  flyArc: 46,
  flyFrom: 0.55,
  landMs: 300,
  sink: 9,
  squash: 0.07,
  blinkMs: 140,
  liftMs: 110,
  flyBackMs: 200,
  clingFlyMs: 210,
  clingWobbleMs: 320,
  poofMs: 140,
  surpriseGapMs: 55,
  flashMs: 110,
  printMs: 320,
  surpriseLandsMs: 420,
  breathMs: 3200,
  blinkEveryMs: 4600,
  breathSquash: 0.012,
  blinkAfterMs: 4200,
  glanceEvery: 3,
  glanceIn: 1,
  glanceFromMs: 1500,
  glanceUntilMs: 2600,
  glanceX: 4,
  glanceY: 1,
  flyTurn: -16,
  seatLift: 34,
  landWobble: 1.6,
  landLight: 0.4,
  hatLandShrink: 0.05,
  glassesLandSwell: 0.16,
  glassesLandDrop: 3,
  neckLandTurn: 6,
  neckLandSwell: 0.08,
  faceLandSwell: 0.3,
  seatLandDrop: 6,
  seatLandSwell: 0.04,
  hatGlanceUp: 5,
  hatGlanceMs: 260,
  fluffMs: 520,
  hatFluff: 6,
  hatFluffSpeed: 62,
  hatFluffSpread: 110,
  hatFluffRise: 4,
  hatFluffY: -78,
  hatFluffSeed: 97,
  seatFluff: 6,
  seatFluffSpeed: 70,
  seatFluffFrom: 60,
  seatFluffTo: 300,
  seatFluffY: 104,
  seatFluffSeed: 53,
  gazeMost: 6,
  gazeNear: 14,
  eyesBelow: 6,
  liftHeight: 18,
  liftSwell: 0.06,
  liftGlanceAbove: 30,
  offSquash: 0.035,
  offSettleMs: 280,
  flyHomeTurn: 14,
  clingArc: 38,
  clingFlyFrom: 0.9,
  clingerSize: 1.5,
  clingSpin: -120,
  clingGlanceMs: 300,
  clingSway: 5,
  clingWobbleTurn: 26,
  clingWobbleSwell: 0.24,
  shakeOffAtMs: 150,
  shakeOffTurn: 9,
  shakeOffRadianMs: 24,
  shakeOffMs: 380,
  shakeOffBlinkMs: 400,
  shakeOffCuesFromMs: 90,
  shakeOffCuesGapMs: 70,
  shakeOffCuesMost: 3,
  dyedSwell: 0.16,
  dyedMs: 260,
  poofSquash: 0.1,
  poofShrink: 0.5,
  poofCloudAtMs: 40,
  poofTufts: 16,
  poofSpeed: 150,
  poofCloudMs: 620,
  poofSeed: 131,
  arriveMs: 300,
  arriveFrom: 0.4,
  arriveFadeIn: 4,
  surpriseChargeDrop: 1.2,
  surpriseSquash: 0.06,
  surpriseWobbleMs: 320,
  surpriseBlinkMs: 200,
  surpriseHappyUntilMs: 800,
  madeOverHappyUntilMs: 700,
  hopLift: 56,
  refusalTurn: 5,
  refusalRadianMs: 28,
  refusalMs: 260,
  refusalBlinkMs: 300,
  pictureHappyMs: 520,
};
