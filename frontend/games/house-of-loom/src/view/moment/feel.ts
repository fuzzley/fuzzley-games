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
  /** How long the fuzzball crouches before the hop a wish granted gives. */
  readonly cheerCrouchMs: number;
  /** How far it squashes as it crouches, as a share of its height. */
  readonly cheerCrouch: number;
  /** How far it wobbles as it lands from the hop, as a share of its height. */
  readonly cheerLandSquash: number;
  /** How long it wobbles as it lands from the hop. */
  readonly cheerLandMs: number;
  /** How much longer than the feel's happy its eyes stay happy as a wish is granted. */
  readonly cheerHappyMoreMs: number;
  /** How far apart the wishes one change grants are each cheered. */
  readonly cheerGapMs: number;
  /** How long after the last of them is cheered the chord sounds, where they leave all 3 granted. */
  readonly perfectAfterMs: number;
  /** How large a ring's radius starts. */
  readonly ringFrom: number;
  /** How large it ends. */
  readonly ringTo: number;
  /** How long a ring takes to widen and fade. */
  readonly ringMs: number;
  /** How far into a charge stepped, in its springs, the fur has reached its new level, which the wishes it grants or breaks are played from. */
  readonly chargeLandsFor: number;
  /** How long after Surprise me shows its new look the look's things have sprung on, which the wishes it grants or breaks are played from. */
  readonly surpriseLandsMs: number;
  /** How long after a change lands a visitor minds the wish it breaks. */
  readonly mindAfterMs: number;
  /** How far the fuzzball turns each way as it shakes at a thing it won't wear, in degrees, which dies away. */
  readonly dislikeTurn: number;
  /** How long a whole swing of its shake takes. */
  readonly dislikeSwingMs: number;
  /** How far the fuzzball squashes as it crouches for Done, as a share of its height. */
  readonly crouchSquash: number;
  /** How far it trembles as it crouches, as a share of its height. */
  readonly crouchTremble: number;
  /** How long its trembling takes to turn a radian. */
  readonly crouchTrembleRadianMs: number;
  /** How far it stretches as it jumps, as a share of its height, which rises and falls back. */
  readonly jumpStretch: number;
  /** How far it squashes as it lands from its jump, as a share of its height, which a wobble eases. */
  readonly jumpLandSquash: number;
  /** How long it wobbles as it lands. */
  readonly jumpLandMs: number;
  /** The seed the fluff flung from it as it jumps is scattered from. */
  readonly doneFluffSeed: number;
  /** How far below its middle the fluff flies from. */
  readonly doneFluffY: number;
  /** How many tufts fly with no star given. */
  readonly doneFluff: number;
  /** How many more fly for each star. */
  readonly doneFluffPerStar: number;
  /** How far they fly out over their life, in units, which each tuft scales by a factor of its own. */
  readonly doneFluffSpeed: number;
  /** How long they take to fall and fade. */
  readonly doneFluffMs: number;
  /** How far up they are flung as well. */
  readonly doneFluffRise: number;
  /** How long after the first the second burst of fluff flies as it jumps. */
  readonly doneLateFluffAfterMs: number;
  /** The seed the second burst is scattered from. */
  readonly doneLateFluffSeed: number;
  /** How far below its middle the second burst flies from. */
  readonly doneLateFluffY: number;
  /** How many tufts the second burst holds with no star given. */
  readonly doneLateFluff: number;
  /** How many more it holds for each star. */
  readonly doneLateFluffPerStar: number;
  /** How far they fly out over their life, in units, which each tuft scales by a factor of its own. */
  readonly doneLateFluffSpeed: number;
  /** How long they take to fall and fade. */
  readonly doneLateFluffMs: number;
  /** How far up they are flung as well. */
  readonly doneLateFluffRise: number;
  /** How long after each star is due to light its sound plays, which lights it. */
  readonly starSoundAfterMs: number;
  /** How long after the last star is due the loom clacks, where a gift is woven. */
  readonly loomAfterMs: number;
  /** How long after the loom clacks the gift shows. */
  readonly giftAfterLoomMs: number;
  /** How long after the last star is due the fuzzball stays happy. */
  readonly doneHappyAfterStarsMs: number;
  /** How far across the first of the 3 hops a visitor arrives in carries it. */
  readonly hopInFirstFar: number;
  /** How far across the second carries it. */
  readonly hopInSecondFar: number;
  /** How far across the third carries it, to where it stands. */
  readonly hopInThirdFar: number;
  /** How high the first of the 3 hops lifts it. */
  readonly hopInFirstHigh: number;
  /** How high the second lifts it. */
  readonly hopInSecondHigh: number;
  /** How high the third lifts it. */
  readonly hopInThirdHigh: number;
  /** How far a visitor stretches as it hops in, as a share of its height. */
  readonly hopInStretch: number;
  /** How far it leans as it hops in, in degrees clockwise. */
  readonly hopInTurn: number;
  /** How far its fur trails as it hops in, in degrees. */
  readonly hopInSway: number;
  /** How far it squashes as it lands from its last hop, as a share of its height, which a wobble eases. */
  readonly hopInLandSquash: number;
  /** How long it wobbles as it lands. */
  readonly hopInLandMs: number;
  /** How long its eyes stay happy once it has landed. */
  readonly hopInHappyMs: number;
  /** How long after it lands its card starts to rise. */
  readonly cardAfterHopsMs: number;
  /** How long after the doorbell a visitor says hello. */
  readonly helloAfterMs: number;
  /** How long the fuzzball before a visitor takes to hop off. */
  readonly leaveMs: number;
  /** How many times as fast as a visitor hops in the fuzzball before it hops off, playing the hops back. */
  readonly leaveSpeed: number;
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
  /** The highest charge the fur's spring may reach. */
  readonly chargeMost: number;
  /** How far the fur squashes, or stretches as it calms, as a charge steps, which a wobble eases. */
  readonly chargeSquash: number;
  /** How far the fuzzball leans as its fur goes Frizzy, in degrees, which dies away. */
  readonly frizzTilt: number;
  /** How long its lean as its fur goes Frizzy takes to turn a radian. */
  readonly frizzTiltRadianMs: number;
  /** How long its lean as its fur goes Frizzy lasts, in a charge's springs. */
  readonly frizzTiltFor: number;
  /** How long its eyes stay wide as its fur goes Frizzy, in a charge's springs. */
  readonly frizzWideFor: number;
  /** How long its eyes are shut as its fur calms, in a charge's springs. */
  readonly calmBlinkFor: number;
  /** The share of its height the fur is squashed to under a held finger, about which it trembles. */
  readonly holdSquash: number;
  /** How far the fur trembles under a held finger, as a share of its height. */
  readonly holdTremble: number;
  /** How long its trembling under a held finger takes to turn a radian. */
  readonly holdTrembleRadianMs: number;
  /** How far the fuzzball leans one way and the other as a hold charges it past Fluffy, in degrees. */
  readonly holdTilt: number;
  /** How long its lean as a hold charges it takes to turn a radian. */
  readonly holdTiltRadianMs: number;
  /** The charge past which a hold crackles. */
  readonly holdCrackleAbove: number;
  /** How often a hold crackles once it does. */
  readonly holdCrackleEveryMs: number;
  /** How far down from the fuzzball's middle a hold crackles, under the finger. */
  readonly holdCrackleY: number;
  /** How long a charge stepped, or a finger lifted, plays, in its springs. */
  readonly chargeLasts: number;
  /** The charge past which a hold opens the eyes wide. */
  readonly holdWideAbove: number;
  /** How long a hold trembles, crackles and flickers at the most, the finger still down, before it rests as it left the fur. */
  readonly holdMostMs: number;
  /** How far the fur wobbles as a finger lifts from it, as a share of its height. */
  readonly letGoSquash: number;
  /** How long the eyes stay wide as a finger lifts at Frizzy, in a charge's springs. */
  readonly letGoWideFor: number;
  /** How far a new cut pulls the fur's charge in. */
  readonly cutPull: number;
  /** How far a new cut squashes the fur as it pulls in, and swells it as it springs out. */
  readonly cutSquash: number;
  /** How long the eyes are shut as a new cut springs out, in its springing's times. */
  readonly cutBlinkFor: number;
  /** How long the eyes are happy as a new cut springs out, from its start, in its springing's times. */
  readonly cutHappyFor: number;
  /** How long after the tap a new cut's trimmings fall. */
  readonly trimmingsAtMs: number;
  /** How far down from the fuzzball's middle its trimmings fly from, up being less. */
  readonly trimmingsY: number;
  /** How far its trimmings fly out over their life, in units, which each tuft scales by a factor of its own. */
  readonly trimmingsSpeed: number;
  /** How long its trimmings take to fall and fade. */
  readonly trimmingsMs: number;
  /** What a cut's name's length is multiplied by to seed how its trimmings fly. */
  readonly trimmingsSeed: number;
  /** How far down from the fuzzball's middle a new dye starts soaking up from. */
  readonly soakFromY: number;
  /** How far down from the fuzzball's middle a new dye has soaked up to as it ends, up being less. */
  readonly soakToY: number;
  /** How far down the eyes look as a dye starts soaking up. */
  readonly soakGazeFrom: number;
  /** How far down the eyes look as the dye ends soaking up, up being less. */
  readonly soakGazeTo: number;
  /** How far the fur swells as a dye soaks up it. */
  readonly soakSwell: number;
  /** How far the fur wobbles once a dye has soaked up it. */
  readonly soakedSquash: number;
  /** How long after a dye starts soaking up the eyes open again, in its soak's times. */
  readonly soakedBlinkUntil: number;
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
  /** The least factor a tuft scales its fluff's distance by. */
  readonly tuftSpeedFrom: number;
  /** How much more a tuft's factor may be. */
  readonly tuftSpeedSpread: number;
  /** How sharply a tuft slows as it flies, the power its way left is raised to. */
  readonly tuftReachPower: number;
  /** How far a tuft falls over its life. */
  readonly tuftFall: number;
  /** How far a tuft spins over its life at the most, in degrees. */
  readonly tuftSpin: number;
  /** How long a tuft is at the least. */
  readonly tuftLength: number;
  /** How much longer a tuft may be. */
  readonly tuftLonger: number;
  /** How thick a tuft is at the least. */
  readonly tuftWidth: number;
  /** How much thicker a tuft may be. */
  readonly tuftWider: number;
  /** How far through its life a tuft starts to fade. */
  readonly tuftFadeFrom: number;
  /** How much thicker than its thinnest a ring starts. */
  readonly ringWidth: number;
  /** How thick a ring is as it ends. */
  readonly ringWidthLeast: number;
  /** How strong a ring starts, as a share. */
  readonly ringOpacity: number;
  /** The angle of a crackle's first spark, in degrees clockwise from straight up. */
  readonly crackleFirstAt: number;
  /** The angle of a crackle's second spark. */
  readonly crackleSecondAt: number;
  /** The angle of a crackle's third spark. */
  readonly crackleThirdAt: number;
  /** How far from where it crackles a spark starts. */
  readonly crackleNear: number;
  /** How much farther a spark's start reaches over its life. */
  readonly crackleNearGrows: number;
  /** How far from where it crackles a spark bends. */
  readonly crackleMid: number;
  /** How much farther a spark's bend reaches over its life. */
  readonly crackleMidGrows: number;
  /** How far from where it crackles a spark ends. */
  readonly crackleFar: number;
  /** How much farther a spark's end reaches over its life. */
  readonly crackleFarGrows: number;
  /** How far round a spark bends, in degrees. */
  readonly crackleBend: number;
  /** How far back round a spark ends, in degrees. */
  readonly crackleBendBack: number;
  /** How thick a spark is. */
  readonly crackleWidth: number;
  /** How often the sparks about Frizzy fur flicker as a charge plays. */
  readonly sparksFlickerMs: number;
  /** How often they flicker at rest. */
  readonly sparksRestFlickerMs: number;
  /** How far round they turn as they flicker, in degrees. */
  readonly sparksFlickerTurn: number;
  /** How long after Restart's or the album's look lands the eyes are happy until, as long as the sketch plays them. */
  readonly madeOverHappyUntilMs: number;
  /** How long after the tap the first clinger shaken off sounds. */
  readonly shakeOffCuesFromMs: number;
  /** How long after a clinger shaken off sounds the next does. */
  readonly shakeOffCuesGapMs: number;
  /** How many clingers shaken off sound at the most. */
  readonly shakeOffCuesMost: number;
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
  cheerCrouchMs: 40,
  cheerCrouch: 0.04,
  cheerLandSquash: 0.05,
  cheerLandMs: 260,
  cheerHappyMoreMs: 100,
  cheerGapMs: 240,
  perfectAfterMs: 200,
  ringFrom: 90,
  ringTo: 150,
  ringMs: 320,
  chargeLandsFor: 0.5,
  surpriseLandsMs: 420,
  mindAfterMs: 120,
  dislikeTurn: 7,
  dislikeSwingMs: 180,
  crouchSquash: 0.08,
  crouchTremble: 0.006,
  crouchTrembleRadianMs: 14,
  jumpStretch: 0.06,
  jumpLandSquash: 0.1,
  jumpLandMs: 320,
  doneFluffSeed: 77,
  doneFluffY: 40,
  doneFluff: 8,
  doneFluffPerStar: 5,
  doneFluffSpeed: 150,
  doneFluffMs: 900,
  doneFluffRise: 60,
  doneLateFluffAfterMs: 60,
  doneLateFluffSeed: 91,
  doneLateFluffY: 20,
  doneLateFluff: 6,
  doneLateFluffPerStar: 3,
  doneLateFluffSpeed: 110,
  doneLateFluffMs: 800,
  doneLateFluffRise: 90,
  starSoundAfterMs: 120,
  loomAfterMs: 260,
  giftAfterLoomMs: 620,
  doneHappyAfterStarsMs: 200,
  hopInFirstFar: 150,
  hopInSecondFar: 110,
  hopInThirdFar: 70,
  hopInFirstHigh: 40,
  hopInSecondHigh: 28,
  hopInThirdHigh: 16,
  hopInStretch: 0.04,
  hopInTurn: -5,
  hopInSway: 10,
  hopInLandSquash: 0.09,
  hopInLandMs: 280,
  hopInHappyMs: 400,
  cardAfterHopsMs: 200,
  helloAfterMs: 60,
  leaveMs: 440,
  leaveSpeed: 1.5,
  breathMs: 3200,
  blinkEveryMs: 4600,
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
  crackleMs: 180,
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
  chargeMost: 3.35,
  chargeSquash: 0.03,
  frizzTilt: 1.6,
  frizzTiltRadianMs: 20,
  frizzTiltFor: 1.4,
  frizzWideFor: 1.6,
  calmBlinkFor: 0.6,
  holdSquash: 0.965,
  holdTremble: 0.006,
  holdTrembleRadianMs: 17,
  holdTilt: 1.2,
  holdTiltRadianMs: 19,
  holdCrackleAbove: 1.2,
  holdCrackleEveryMs: 240,
  holdCrackleY: 14,
  chargeLasts: 2.2,
  holdWideAbove: 2.2,
  holdMostMs: 60_000,
  letGoSquash: 0.05,
  letGoWideFor: 1.4,
  cutPull: 1.6,
  cutSquash: 0.05,
  cutBlinkFor: 0.4,
  cutHappyFor: 2,
  trimmingsAtMs: 60,
  trimmingsY: -6,
  trimmingsSpeed: 118,
  trimmingsMs: 760,
  trimmingsSeed: 61,
  soakFromY: 175,
  soakToY: -205,
  soakGazeFrom: 6,
  soakGazeTo: -5,
  soakSwell: 0.02,
  soakedSquash: 0.03,
  soakedBlinkUntil: 1.5,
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
  hopLift: 56,
  refusalTurn: 5,
  refusalRadianMs: 28,
  refusalMs: 260,
  refusalBlinkMs: 300,
  pictureHappyMs: 520,
  tuftSpeedFrom: 0.55,
  tuftSpeedSpread: 0.6,
  tuftReachPower: 2.6,
  tuftFall: 26,
  tuftSpin: 140,
  tuftLength: 7,
  tuftLonger: 7,
  tuftWidth: 5,
  tuftWider: 2.5,
  tuftFadeFrom: 0.55,
  ringWidth: 4,
  ringWidthLeast: 1,
  ringOpacity: 0.7,
  crackleFirstAt: -70,
  crackleSecondAt: 30,
  crackleThirdAt: 150,
  crackleNear: 14,
  crackleNearGrows: 10,
  crackleMid: 20,
  crackleMidGrows: 12,
  crackleFar: 27,
  crackleFarGrows: 14,
  crackleBend: 14,
  crackleBendBack: 6,
  crackleWidth: 3,
  sparksFlickerMs: 60,
  sparksRestFlickerMs: 120,
  sparksFlickerTurn: 37,
  madeOverHappyUntilMs: 700,
  shakeOffCuesFromMs: 90,
  shakeOffCuesGapMs: 70,
  shakeOffCuesMost: 3,
};
