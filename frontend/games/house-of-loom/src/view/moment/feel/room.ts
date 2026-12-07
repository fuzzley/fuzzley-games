// Room furnishing, dyeing, surprise and interactive answer feel numbers.

/** Describes the feel of room landings, wall/floor washes, tints, room surprise and room things answering taps. */
export interface RoomFeel {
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
  /** How long its bump takes. */
  readonly bumpMs: number;
  /** How long a room thing, but walls or a floor, takes to show as it starts to land. */
  readonly landFadeInMs: number;
  /** How long a thing hung takes to show as it starts to slide down. */
  readonly hangFadeInMs: number;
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
  /** How much of walls or a floor shows as it starts to wash in, as a share. */
  readonly washFrom: number;
  /** How long a thing put in a room plays on once it has settled, the eyes happy where it grants a wish. */
  readonly furnishRestMs: number;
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
  /** How long the eyes are shut as Surprise me makes a room over, from a poof's while after the tap, before they are happy. */
  readonly roomSurpriseBlinkMs: number;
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
  /** How far apart the 4 stars a starry room thing answers with pop. */
  readonly starsGapMs: number;
  /** How long a star takes to pop and shrink away. */
  readonly starMs: number;
  /** How large a star grows at the most, as a share of half its thing's width. */
  readonly starSize: number;
  /** How small a star is at the least, in a room's units. */
  readonly starLeast: number;
  /** How far round each star after the first is turned, in degrees. */
  readonly starTurnEach: number;
  /** How far a star turns as it pops, in degrees. */
  readonly starSpin: number;
  /** Where the first star pops, across from its thing's middle, as a share of half its width. */
  readonly starFirstX: number;
  /** Where the first star pops, down from its thing's middle, as a share of half its width. */
  readonly starFirstY: number;
  /** Where the second star pops, across. */
  readonly starSecondX: number;
  /** Where the second star pops, down. */
  readonly starSecondY: number;
  /** Where the third star pops, across. */
  readonly starThirdX: number;
  /** Where the third star pops, down. */
  readonly starThirdY: number;
  /** Where the fourth star pops, across. */
  readonly starFourthX: number;
  /** Where the fourth star pops, down. */
  readonly starFourthY: number;
  /** How many drops the bath splashes. */
  readonly splashDrops: number;
  /** How far apart they leave it. */
  readonly splashGapMs: number;
  /** How long a drop takes to arc up and fall. */
  readonly splashMs: number;
  /** How far apart the drops spread as they leave, as a share of half the bath's width, which grows as they fly. */
  readonly splashSpread: number;
  /** How much of their spread the drops start with, the rest growing over their arc. */
  readonly splashSpreadFrom: number;
  /** How far above the bath's middle a drop starts, as a share of half its width. */
  readonly splashFrom: number;
  /** How high a drop's arc rises, as a share of half the bath's width, 4 times as high as at its top. */
  readonly splashArc: number;
  /** How large a drop is, as a share of half the bath's width. */
  readonly splashDropSize: number;
  /** How many puffs of steam the kettle puffs. */
  readonly steamPuffs: number;
  /** How far apart they puff. */
  readonly steamGapMs: number;
  /** How long a puff takes to rise and fade. */
  readonly steamMs: number;
  /** How far right of the stove's middle a puff rises, as a share of half its width. */
  readonly steamAcross: number;
  /** How far a puff sways either way as it rises, as a share of half the stove's width. */
  readonly steamSway: number;
  /** How far round its sway each puff after the first starts, in radians. */
  readonly steamSwayEach: number;
  /** How many radians a puff sways through over its life. */
  readonly steamSwayRadians: number;
  /** How far above the stove's middle a puff starts, as a share of half its width. */
  readonly steamFrom: number;
  /** How far it rises over its life, as a share of half the stove's width. */
  readonly steamRise: number;
  /** How large a puff starts, as a share of half the stove's width. */
  readonly steamSize: number;
  /** How much larger it grows over its life, as a share of half the stove's width. */
  readonly steamGrows: number;
  /** How strong a puff starts, as a share, fading to nothing. */
  readonly steamOpacity: number;
  /** How far across a room a thing that answers lies, in a room's units, for each unit the eyes look across toward it. */
  readonly answerGazeAcross: number;
  /** How far across the eyes look toward it at the most, either way. */
  readonly answerGazeAcrossMost: number;
  /** How far below a room's middle a thing lies that the eyes look level at. */
  readonly answerGazeLevel: number;
  /** How far below that a thing lies for each unit the eyes look down toward it. */
  readonly answerGazeDown: number;
  /** How far up the eyes look toward it at the most. */
  readonly answerGazeUpMost: number;
  /** How far down they look toward it at the most. */
  readonly answerGazeDownMost: number;
}

/** The room feel as the design sets it. */
export const ROOM_FEEL: RoomFeel = {
  dropMs: 190,
  dropHeight: 34,
  dropSquash: 0.07,
  roomSettleMs: 380,
  bumpUp: 7,
  bumpMs: 180,
  landFadeInMs: 70,
  hangFadeInMs: 90,
  hangSwing: 5,
  hangSwingAbove: 9,
  rugFrom: 0.55,
  rugMs: 570,
  washMs: 330,
  washFrom: 0.25,
  furnishRestMs: 200,
  tintSwell: 0.1,
  tintMs: 300,
  tintBlinkFrom: 0.55,
  tintBlinkMs: 240,
  roomSurpriseGapMs: 70,
  roomSurpriseBlinkMs: 500,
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
  starsGapMs: 90,
  starMs: 420,
  starSize: 0.2,
  starLeast: 0.5,
  starTurnEach: 20,
  starSpin: 40,
  starFirstX: -0.72,
  starFirstY: -0.62,
  starSecondX: 0.78,
  starSecondY: -0.34,
  starThirdX: -0.4,
  starThirdY: 0.66,
  starFourthX: 0.56,
  starFourthY: 0.72,
  splashDrops: 5,
  splashGapMs: 45,
  splashMs: 520,
  splashSpread: 0.26,
  splashSpreadFrom: 0.4,
  splashFrom: 0.25,
  splashArc: 1.5,
  splashDropSize: 0.06,
  steamPuffs: 3,
  steamGapMs: 130,
  steamMs: 700,
  steamAcross: 0.3,
  steamSway: 0.1,
  steamSwayEach: 2,
  steamSwayRadians: 5,
  steamFrom: 0.7,
  steamRise: 0.7,
  steamSize: 0.08,
  steamGrows: 0.1,
  steamOpacity: 0.6,
  answerGazeAcross: 26,
  answerGazeAcrossMost: 7,
  answerGazeLevel: 120,
  answerGazeDown: 40,
  answerGazeUpMost: 6,
  answerGazeDownMost: 3,
};
