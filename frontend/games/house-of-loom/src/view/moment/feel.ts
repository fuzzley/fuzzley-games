// The feel: every number of the design's "The feel in numbers", by the
// names of the sketch's FEEL where it has one, every number of each way a
// room thing answers a tap (the sketch's ANSWERS_FOR and answer()), and the
// blink of dyed walls (its tint()), as one record of numbers, which the
// view is handed and the debug menu's `createTuning()` takes. The sketch's
// other numbers of its own, as its breath's squash, join it with the
// moments that play them. Nothing in the view reads one from a module, so
// retuning changes numbers, never code. Times are in milliseconds; sizes in the design's units, a
// fuzzball's body 100 across its radius and a room 400 a side; turns in
// degrees; a share of a size as a share.

/** Describes the feel of every moment, each number named for its moment. */
export interface FeelTuning {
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
  /** How long a charge stepped takes to spring past its level and back. */
  readonly chargeMs: number;
  /** How long the fuzzball held takes to charge a level. */
  readonly holdALevelMs: number;
  /** How long the fur takes to pull in for a new cut. */
  readonly cutInMs: number;
  /** How long it takes to spring out in the new cut. */
  readonly cutOutMs: number;
  /** How many trimmings fall as the fur is cut. */
  readonly trimmings: number;
  /** How long a new dye or pattern takes to soak up from the bottom. */
  readonly dyeMs: number;
  /** How long after a thing lands a wish it grants is cheered. */
  readonly cheerAfterMs: number;
  /** How long the hop a wish granted gives takes. */
  readonly hopMs: number;
  /** How high it hops. */
  readonly hopHeight: number;
  /** How long its eyes are happy. */
  readonly happyMs: number;
  /** How long its eyes cross at a thing it won't wear. */
  readonly crossMs: number;
  /** How long the shake that goes with them takes to die away. */
  readonly shakeMs: number;
  /** How long it crouches as a visit is done. */
  readonly drumRollMs: number;
  /** How long its jump takes. */
  readonly jumpMs: number;
  /** How high it jumps. */
  readonly jumpHeight: number;
  /** How long after the crouch begins the visit's card shows. */
  readonly cardAfterMs: number;
  /** How long the card takes to rise. */
  readonly cardRiseMs: number;
  /** How far apart the card's stars light. */
  readonly starEveryMs: number;
  /** How long a look takes to puff away for Surprise me. */
  readonly poofMs: number;
  /** How far apart the new look's things land. */
  readonly surpriseGapMs: number;
  /** How long a picture's flash lasts. */
  readonly flashMs: number;
  /** How long its print takes to rise. */
  readonly printMs: number;
  /** How long the first of the 3 hops a visitor arrives in takes. */
  readonly hopInFirstMs: number;
  /** How long the second takes, shorter and lower. */
  readonly hopInSecondMs: number;
  /** How long the third takes, shorter and lower again. */
  readonly hopInThirdMs: number;
  /** How long a fuzzball at rest takes to breathe in and out. */
  readonly breathMs: number;
  /** How far apart a fuzzball at rest blinks. */
  readonly blinkEveryMs: number;
  /** How long a room thing takes to drop into its spot, or slide down to it. */
  readonly dropMs: number;
  /** How far it drops or slides. */
  readonly dropHeight: number;
  /** How far furniture squashes as it lands, as a share of its height. */
  readonly dropSquash: number;
  /** How long it takes to settle. */
  readonly roomSettleMs: number;
  /** How far the fuzzball is bumped up as furniture lands beside it. */
  readonly bumpUp: number;
  /** How far a thing hung on a wall swings as it lands. */
  readonly hangSwing: number;
  /** How far a thing hung from the ceiling swings as it lands. */
  readonly hangSwingAbove: number;
  /** How large a rug starts as it spreads, as a share of its size. */
  readonly rugFrom: number;
  /** How long it takes to spread past its size and back. */
  readonly rugMs: number;
  /** How long walls or a floor take to wash in. */
  readonly washMs: number;
  /** How far a room thing dyed swells, as a share of its size. */
  readonly tintSwell: number;
  /** How long it takes to settle. */
  readonly tintMs: number;
  /** How much of walls, a floor or a rug dyed shows as it starts to blink back, as a share. */
  readonly tintBlinkFrom: number;
  /** How long it takes to blink back. */
  readonly tintBlinkMs: number;
  /** How far apart Surprise me lands a thing in each of a room's spots, back to front. */
  readonly roomSurpriseGapMs: number;
  /** How far a room thing that swings turns from its top. */
  readonly swingTurn: number;
  /** How long its swing takes to die away. */
  readonly swingMs: number;
  /** How long it takes to sway through a radian, a whole swing taking 2π as long. */
  readonly swingRadianMs: number;
  /** How far a room thing that rocks turns on its base. */
  readonly rockTurn: number;
  /** How long its rocking takes to die away. */
  readonly rockMs: number;
  /** How long it takes to rock through a radian, a whole rock taking 2π as long. */
  readonly rockRadianMs: number;
  /** How sharply a swing or a rocking dies away: the power of the share of its time still to come that its turn is scaled by. */
  readonly answerDieAway: number;
  /** How far a room thing that bounces squashes, as a share of its height. */
  readonly bounceSquash: number;
  /** How far it widens as it squashes, as a share of its width. */
  readonly bounceWiden: number;
  /** How many times it bounces. */
  readonly bounces: number;
  /** How long its bounces take. */
  readonly bounceMs: number;
  /** How far a room thing that flutters turns as it shivers. */
  readonly flutterTurn: number;
  /** How long its shiver takes to turn through a radian. */
  readonly flutterRadianMs: number;
  /** How far it widens as it shivers, as a share of its width. */
  readonly flutterWiden: number;
  /** How long its widening takes through a radian, a slower beat than its turn's. */
  readonly flutterWidenRadianMs: number;
  /** How long it flutters. */
  readonly flutterMs: number;
  /** How far a room thing that pulses swells, as a share of its size. */
  readonly pulseSwell: number;
  /** How long it takes to swell and come back. */
  readonly pulseMs: number;
  /** How long the crackle where something touches the fur lasts. */
  readonly crackleMs: number;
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
}

/** The feel as the design sets it, which the game plays at and the debug menu tunes from. */
export const FEEL: FeelTuning = {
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
  chargeMs: 280,
  holdALevelMs: 420,
  cutInMs: 120,
  cutOutMs: 320,
  trimmings: 12,
  dyeMs: 340,
  cheerAfterMs: 200,
  hopMs: 300,
  hopHeight: 20,
  happyMs: 560,
  crossMs: 700,
  shakeMs: 360,
  drumRollMs: 300,
  jumpMs: 420,
  jumpHeight: 48,
  cardAfterMs: 900,
  cardRiseMs: 260,
  starEveryMs: 300,
  poofMs: 140,
  surpriseGapMs: 55,
  flashMs: 110,
  printMs: 320,
  hopInFirstMs: 260,
  hopInSecondMs: 220,
  hopInThirdMs: 180,
  breathMs: 3200,
  blinkEveryMs: 4600,
  dropMs: 190,
  dropHeight: 34,
  dropSquash: 0.07,
  roomSettleMs: 380,
  bumpUp: 7,
  hangSwing: 5,
  hangSwingAbove: 9,
  rugFrom: 0.55,
  rugMs: 570,
  washMs: 330,
  tintSwell: 0.1,
  tintMs: 300,
  tintBlinkFrom: 0.55,
  tintBlinkMs: 240,
  roomSurpriseGapMs: 70,
  swingTurn: 9,
  swingMs: 1300,
  swingRadianMs: 150,
  rockTurn: 6,
  rockMs: 1000,
  rockRadianMs: 130,
  answerDieAway: 1.5,
  bounceSquash: 0.16,
  bounceWiden: 0.08,
  bounces: 2,
  bounceMs: 620,
  flutterTurn: 3.5,
  flutterRadianMs: 42,
  flutterWiden: 0.03,
  flutterWidenRadianMs: 60,
  flutterMs: 560,
  pulseSwell: 0.08,
  pulseMs: 460,
  crackleMs: 180,
  breathSquash: 0.012,
  blinkAfterMs: 4200,
  glanceEvery: 3,
  glanceIn: 1,
  glanceFromMs: 1500,
  glanceUntilMs: 2600,
  glanceX: 4,
  glanceY: 1,
};
