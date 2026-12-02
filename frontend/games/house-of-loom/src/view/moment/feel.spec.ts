import { keysOf } from "@fz/core/records";
import { designPart, designText } from "../../testing/design_files";
import { FLUFFY } from "./dressing/charge";
import { FEEL, type FeelTuning } from "./feel";

/** The design's words, each run of spaces and line breaks one space, as a table's row reads. */
const DESIGN = designText("design.md").replaceAll(/\s+/g, " ");

/** Returns each number the sketch's motion gives in a record, by its name, a list's as its numbers in turn. */
function sketchNumbers(from: string): ReadonlyMap<string, readonly number[]> {
  const part = designPart("sketch/room/motion.mjs", from, "};");
  return new Map(
    [...part.matchAll(/^ {2}(\w+): \[?([\d., ]+)\]?,$/gm)].map(
      ([, name, numbers]) => [
        name ?? "",
        (numbers ?? "").split(",").map((number) => Number(number)),
      ],
    ),
  );
}

/** The sketch's FEEL, each of its numbers by its name. */
const SKETCH_FEEL = sketchNumbers("export const FEEL");

/** How long each way a room thing answers a tap plays, in the sketch. */
const SKETCH_ANSWERS = sketchNumbers("export const ANSWERS_FOR");

/** The name in the sketch's FEEL of each number it gives, and the place in its list where it gives several. */
const FROM_FEEL = {
  pressMs: ["press", 0],
  flyMs: ["fly", 0],
  flyArc: ["flyArc", 0],
  landMs: ["land", 0],
  sink: ["sink", 0],
  squash: ["squash", 0],
  blinkMs: ["blink", 0],
  happyMs: ["happy", 0],
  liftMs: ["lift", 0],
  flyBackMs: ["flyBack", 0],
  clingFlyMs: ["clingFly", 0],
  clingWobbleMs: ["clingWobble", 0],
  chargeMs: ["charge", 0],
  holdALevelMs: ["holdALevel", 0],
  cutInMs: ["cutIn", 0],
  cutOutMs: ["cutOut", 0],
  dyeMs: ["dye", 0],
  hopMs: ["hop", 0],
  hopHeight: ["hopHeight", 0],
  crossMs: ["cross", 0],
  shakeMs: ["shake", 0],
  drumRollMs: ["drumRoll", 0],
  jumpMs: ["jump", 0],
  jumpHeight: ["jumpHeight", 0],
  cardAfterMs: ["cardAfter", 0],
  cardRiseMs: ["cardRise", 0],
  starEveryMs: ["starEvery", 0],
  poofMs: ["poof", 0],
  flashMs: ["flash", 0],
  printMs: ["print", 0],
  hopInFirstMs: ["hopIn", 0],
  hopInSecondMs: ["hopIn", 1],
  hopInThirdMs: ["hopIn", 2],
  breathMs: ["breath", 0],
  dropMs: ["drop", 0],
  roomSettleMs: ["roomSettle", 0],
  dropHeight: ["dropHeight", 0],
} as const satisfies Partial<
  Readonly<Record<keyof FeelTuning, readonly [string, number]>>
>;

/** The name in the sketch's ANSWERS_FOR of how long each way of answering a tap plays. */
const FROM_ANSWERS = {
  swingMs: "swing",
  rockMs: "rock",
  bounceMs: "bounce",
  flutterMs: "flutter",
  pulseMs: "pulse",
} as const satisfies Partial<Readonly<Record<keyof FeelTuning, string>>>;

/**
 * Each number of the feel that the design's "The feel in numbers" sets,
 * and the row that sets it, so a number moved in the design and not here,
 * or here and not there, fails.
 */
const WRITTEN = {
  pressMs: [90, "| A tile is pressed | Dips 7% over 90 |"],
  pressDip: [0.07, "| A tile is pressed | Dips 7% over 90 |"],
  flyMs: [240, "| A thing flies to the fuzzball | 240, on an arc"],
  flyArc: [46, "on an arc 46 units high"],
  flyFrom: [0.55, "growing from 55% of its size, the eyes following it |"],
  landMs: [300, "| It lands | The fur squashes 7% and settles over 300."],
  sink: [9, "A hat sinks 9 units."],
  squash: [0.07, "| It lands | The fur squashes 7% and settles over 300."],
  blinkMs: [140, "A blink of 140 |"],
  liftMs: [110, "| A thing comes off | Lifts over 110, flies home in 200"],
  flyBackMs: [200, "| A thing comes off | Lifts over 110, flies home in 200"],
  clingFlyMs: [210, "| A clinger | Flies 210, spinning."],
  clingWobbleMs: [320, "Sticks with a crackle, wobbles 320 |"],
  chargeMs: [280, "| Static steps a level | Springs over 280"],
  holdALevelMs: [420, "| Static by holding | A level every 420."],
  cutInMs: [
    120,
    "| A new cut | The fur pulls in over 120, springs out over 320.",
  ],
  cutOutMs: [
    320,
    "| A new cut | The fur pulls in over 120, springs out over 320.",
  ],
  trimmings: [12, "12 trimmings fall |"],
  dyeMs: [340, "| A new dye or pattern | Soaks up from the bottom over 340 |"],
  cheerAfterMs: [200, "| A wish is granted | 200 after the thing lands"],
  hopMs: [300, "a hop 20 units high over 300"],
  hopHeight: [20, "a hop 20 units high over 300"],
  happyMs: [560, "eyes happy for 560, a ring |"],
  crossMs: [700, "| A thing it won't wear | Eyes cross for 700"],
  shakeMs: [360, "a shake that dies away over 360 |"],
  drumRollMs: [300, "| Done | A crouch of 300"],
  jumpMs: [420, "a jump 48 units high over 420, fluff."],
  jumpHeight: [48, "a jump 48 units high over 420, fluff."],
  cardAfterMs: [900, "The card after 900, rising in 260 |"],
  cardRiseMs: [260, "The card after 900, rising in 260 |"],
  starEveryMs: [300, "| The stars | One every 300 |"],
  poofMs: [140, "| Surprise me | Everything puffs away in 140."],
  surpriseGapMs: [55, "The new look lands a thing every 55 |"],
  flashMs: [110, "| A picture | A flash of 110, the print rising over 320 |"],
  printMs: [320, "| A picture | A flash of 110, the print rising over 320 |"],
  hopInFirstMs: [260, "| A fuzzball arrives | 3 hops of 260, 220 and 180"],
  hopInSecondMs: [220, "| A fuzzball arrives | 3 hops of 260, 220 and 180"],
  hopInThirdMs: [180, "| A fuzzball arrives | 3 hops of 260, 220 and 180"],
  breathMs: [3200, "| At rest | Breathes every 3,200."],
  blinkEveryMs: [4600, "Blinks every 4,600."],
  dropMs: [190, "| Furniture lands in a room | Drops 34 units over 190"],
  dropHeight: [34, "| Furniture lands in a room | Drops 34 units over 190"],
  dropSquash: [0.07, "squashes 7% and settles over 380."],
  roomSettleMs: [380, "squashes 7% and settles over 380."],
  bumpUp: [7, "The fuzzball is bumped up 7 |"],
  hangSwing: [5, "then swings: 5 degrees on a wall, 9 from the ceiling |"],
  hangSwingAbove: [9, "then swings: 5 degrees on a wall, 9 from the ceiling |"],
  rugFrom: [0.55, "| A rug | Spreads from 55% of its size over 570"],
  rugMs: [570, "| A rug | Spreads from 55% of its size over 570"],
  washMs: [330, "| Walls or a floor | Wash in over 330 |"],
  tintSwell: [0.1, "| A room thing is dyed | Swells 10% and settles over 300."],
  tintMs: [300, "| A room thing is dyed | Swells 10% and settles over 300."],
  roomSurpriseGapMs: [70, "back to front, 70 apart |"],
  swingTurn: [9, "| A room thing swings | 9 degrees from its top"],
  swingMs: [1300, "dying away over 1,300 |"],
  rockTurn: [6, "| A room thing rocks | 6 degrees on its base"],
  rockMs: [1000, "dying away over 1,000 |"],
  bounceSquash: [0.16, "| A room thing bounces | Squashes 16% and widens 8%"],
  bounceWiden: [0.08, "| A room thing bounces | Squashes 16% and widens 8%"],
  bounces: [2, "Squashes 16% and widens 8%, twice, over 620 |"],
  bounceMs: [620, "Squashes 16% and widens 8%, twice, over 620 |"],
  flutterTurn: [
    3.5,
    "| A room thing flutters | Shivers 3.5 degrees over 560 |",
  ],
  flutterMs: [560, "| A room thing flutters | Shivers 3.5 degrees over 560 |"],
  pulseSwell: [0.08, "| A room thing swells | 8% and back over 460 |"],
  pulseMs: [460, "| A room thing swells | 8% and back over 460 |"],
} as const satisfies Partial<
  Readonly<Record<keyof FeelTuning, readonly [number, string]>>
>;

/** A number of the feel that the design's table leaves to its sketch, such as "tintBlinkMs", each held to the sketch's motion in PLAYED. */
type SketchAlone = Exclude<keyof FeelTuning, keyof typeof WRITTEN>;

/** The sketch's tint(), which plays a room thing dyed. */
const TINT = designPart("sketch/room/motion.mjs", "export function tint(", "}");

/** The sketch's answer(), which plays a room thing answering a tap. */
const ANSWER = designPart(
  "sketch/room/motion.mjs",
  "export function answer(",
  "}",
);

/** The sketch's flying(), which draws what flies from a room thing as it answers a tap. */
const FLYING = designPart("sketch/room/motion.mjs", "function flying(", "}");

/** What the sketch's flying() writes of when each star, drop or puff of steam starts and how long it lasts. */
const FLIES_FOR = `(ms - i * (fx === "drops" ? ${FEEL.splashGapMs} : ${FEEL.steamGapMs})) / (fx === "drops" ? ${FEEL.splashMs} : ${FEEL.steamMs});`;

/** What the sketch's flying() writes of how many drops and puffs of steam fly. */
const HOW_MANY_FLY = `for (let i = 0; i < (fx === "drops" ? ${FEEL.splashDrops} : ${FEEL.steamPuffs}); i++) {`;

/** What the sketch's answer() writes of where the eyes look across toward a thing that answers. */
const ANSWER_GAZE_ACROSS = `dx: Math.max(-${FEEL.answerGazeAcrossMost}, Math.min(${FEEL.answerGazeAcrossMost}, view[0] / ${FEEL.answerGazeAcross})),`;

/** What the sketch's answer() writes of where the eyes look down toward a thing that answers. */
const ANSWER_GAZE_DOWN = `dy: Math.max(-${FEEL.answerGazeUpMost}, Math.min(${FEEL.answerGazeDownMost}, (view[1] - ${FEEL.answerGazeLevel}) / ${FEEL.answerGazeDown})),`;

/** What the sketch's flying() writes of how a drop spreads from the bath. */
const SPLASH_ACROSS = `cx + (i - ${(FEEL.splashDrops - 1) / 2}) * half * ${FEEL.splashSpread} * (${FEEL.splashSpreadFrom} + t),`;

/** What the sketch's flying() writes of how a drop arcs up from the bath. */
const SPLASH_UP = `cy - half * (${FEEL.splashFrom} + ${FEEL.splashArc} * t * (1 - t)),`;

/** What the sketch's flying() writes of how a puff of steam sways as it rises. */
const STEAM_SWAY = `cx + half * (${FEEL.steamAcross} + ${FEEL.steamSway} * Math.sin(i * ${FEEL.steamSwayEach} + t * ${FEEL.steamSwayRadians})),`;

/** The sketch's landing(), which plays a thing on its way into its spot of a room. */
const LANDING = designPart("sketch/room/motion.mjs", "function landing(", "}");

/** The sketch's furnish(), which plays a thing landing in its spot of a room. */
const FURNISH = designPart(
  "sketch/room/motion.mjs",
  "export function furnish(",
  "}",
);

/** The sketch's furnishAll(), which plays a whole room made over at once. */
const FURNISH_ALL = designPart(
  "sketch/room/motion.mjs",
  "export function furnishAll(",
  "}",
);

/** The sketch's denTile(), which plays a tap on one of a room's tiles. */
const DEN_TILE = designPart("sketch/room/game.mjs", "function denTile(", "}");

/** The sketch's crackle(), which draws the bolts where something touches the fur. */
const CRACKLE = designPart(
  "sketch/room/motion.mjs",
  "export function crackle(",
  "}",
);

/** The sketch's idle(), which plays a fuzzball at rest. */
const IDLE = designPart("sketch/room/motion.mjs", "export function idle(", "}");

/** What the sketch's idle() writes of when a fuzzball at rest glances aside. */
const GLANCE = `Math.floor(ms / ${FEEL.blinkEveryMs}) % ${FEEL.glanceEvery} === ${FEEL.glanceIn} && since > ${FEEL.glanceFromMs} && since < ${FEEL.glanceUntilMs};`;

/** The sketch's wear(), which plays a thing put on. */
const WEAR = designPart("sketch/room/motion.mjs", "export function wear(", "}");

/** The sketch's takeOff(), which plays a thing coming off. */
const TAKE_OFF = designPart(
  "sketch/room/motion.mjs",
  "export function takeOff(",
  "}",
);

/** The sketch's gazeAt(), which turns the eyes toward a place. */
const GAZE_AT = designPart("sketch/room/motion.mjs", "function gazeAt(", "}");

/** The sketch's fluff(), which draws tufts flung and falling. */
const FLUFF = designPart(
  "sketch/room/motion.mjs",
  "export function fluff(",
  "}",
);

/** The sketch's cling(), which plays a clinger tossed into the fur. */
const CLING = designPart(
  "sketch/room/motion.mjs",
  "export function cling(",
  "}",
);

/** The sketch's act() for Shake off. */
const SHAKE = designPart(
  "sketch/room/game.mjs",
  '    case "shake": {',
  "    }",
);

/** What the sketch's act() writes of how the fuzzball shakes its clingers off. */
const SHAKE_OFF = `tilt: ${FEEL.shakeOffTurn} * Math.sin(ms / ${FEEL.shakeOffRadianMs}) * Math.max(0, 1 - ms / ${FEEL.shakeOffMs}),`;

/** What the sketch's act() writes of when the clingers shaken off sound. */
const SHAKE_OFF_CUES = `at: now + ${FEEL.shakeOffCuesFromMs} + i * ${FEEL.shakeOffCuesGapMs},`;

/** What the sketch's cling() writes of how a clinger wobbles once it sticks. */
const CLING_WOBBLE = `i === clingers.length - 1 ? { turn: ${FEEL.clingWobbleTurn} * w, scale: 1 + ${FEEL.clingWobbleSwell} * w } : {},`;

/** What the sketch's wear() writes of a hat's fluff. */
const HAT_FLUFF = `fluff(worn.id.length * ${FEEL.hatFluffSeed}, since, [0, ${FEEL.hatFluffY}], [furColor(after)], {
          count: ${FEEL.hatFluff},
          speed: ${FEEL.hatFluffSpeed},
          spread: [-${FEEL.hatFluffSpread}, ${FEEL.hatFluffSpread}],
          up: ${FEEL.hatFluffRise},`;

/** What the sketch's wear() writes of a seat's fluff. */
const SEAT_FLUFF = `fluff(worn.id.length * ${FEEL.seatFluffSeed}, since, [0, ${FEEL.seatFluffY}], [furColor(after)], {
            count: ${FEEL.seatFluff},
            speed: ${FEEL.seatFluffSpeed},
            spread: [${FEEL.seatFluffFrom}, ${FEEL.seatFluffTo}],`;

/** What the sketch's wear() writes of how far the fur squashes as a thing lands. */
const LANDING_SQUASH = `FEEL.squash * (slot === "hat" || slot === "seat" ? 1 : ${FEEL.landLight}) * ${FEEL.landWobble} * w,`;

/** The sketch's charge(), which plays the fur's static stepped. */
const CHARGE = designPart(
  "sketch/room/motion.mjs",
  "export function charge(",
  "}",
);

/** What the sketch's charge() writes of how the fuzzball leans as its fur goes Frizzy. */
const FRIZZ_TILT = `tilt: frizz ? ${FEEL.frizzTilt} * Math.sin(ms / ${FEEL.frizzTiltRadianMs}) * Math.max(0, 1 - t / ${FEEL.frizzTiltFor}) : 0,`;

/** What the sketch's charge() writes of the eyes as the fur's static steps. */
const CHARGE_FACE = `face: frizz && t < ${FEEL.frizzWideFor} ? "wide" : !up && t < ${FEEL.calmBlinkFor} ? "blink" : "rest",`;

/** The sketch's hold(), which plays a finger held on the fuzzball and lifting. */
const HOLD = designPart("sketch/room/motion.mjs", "export function hold(", "}");

/** What the sketch's hold() writes of the fur trembling under a held finger. */
const HOLD_TREMBLE = `squash: ${FEEL.holdSquash} + ${FEEL.holdTremble} * Math.sin(ms / ${FEEL.holdTrembleRadianMs}),`;

/** What the sketch's hold() writes of the fuzzball leaning as a hold charges it past Fluffy. */
const HOLD_TILT = `tilt: raw > ${FLUFFY} ? ${FEEL.holdTilt} * Math.sin(ms / ${FEEL.holdTiltRadianMs}) : 0,`;

/** The sketch's act() for a charge's tile, which steps the fur's static. */
const CHARGE_PLAYS = designPart(
  "sketch/room/game.mjs",
  '    case "charge": {',
  "    }",
);

/** The sketch's act() for a tap on the fuzzball, which starts a hold. */
const HOLD_STARTS = designPart(
  "sketch/room/game.mjs",
  '    case "doll":',
  '    case "picture":',
);

/** The sketch's cut(), which plays a new cut. */
const CUT = designPart("sketch/room/motion.mjs", "export function cut(", "}");

/** What the sketch's cut() writes of where its trimmings fly from. */
const TRIMMINGS = `fluff(after.cut.length * ${FEEL.trimmingsSeed}, ms - ${FEEL.trimmingsAtMs}, [0, ${FEEL.trimmingsY}], [FUR], {`;

/** What the sketch's cut() writes of the eyes as a new cut springs out. */
const CUT_FACE = `face: t < ${FEEL.cutBlinkFor} ? "blink" : t < ${FEEL.cutHappyFor} ? "happy" : "rest",`;

/** The sketch's dye(), which plays a new dye or pattern soaking up the fur. */
const DYE = designPart("sketch/room/motion.mjs", "export function dye(", "}");

/** What the sketch's dye() writes of the eyes and the fur as a dye soaks up. */
const SOAKING = `pose: { gaze: { dx: 0, dy: lerp(${FEEL.soakGazeFrom}, ${FEEL.soakGazeTo}, t) }, squash: 1 + ${FEEL.soakSwell} * bump(t) },`;

/** What the sketch's dye() writes of how far up the fur a dye has soaked. */
const SOAKED_UP = `wipe: { look: after, fromY: lerp(${FEEL.soakFromY}, ${FEEL.soakToY}, easeInOut(t)) },`;

/** The sketch's pulse(), which plays a thing worn or a clinger dyed. */
const PULSE = designPart("sketch/room/game.mjs", "function pulse(", "}");

/** What the sketch's pulse() writes of how a thing dyed swells. */
const DYED_SWELL = `const swell = { scale: 1 + ${FEEL.dyedSwell} * motion.wobble(ms / ${FEEL.dyedMs}) };`;

/** The sketch's surprise(), which plays a whole look changed at once. */
const SURPRISE = designPart(
  "sketch/room/motion.mjs",
  "export function surprise(",
  "}",
);

/** What the sketch's surprise() writes of its cloud of fluff. */
const POOF_CLOUD = `fluff(${FEEL.poofSeed}, ms - ${FEEL.poofCloudAtMs}, [0, 0], [FUR], {
    count: ${FEEL.poofTufts},
    speed: ${FEEL.poofSpeed},
    life: ${FEEL.poofCloudMs},`;

/** What the sketch's surprise() writes of how a thing of the new look springs on. */
const ARRIVING = `: { scale: ${FEEL.arriveFrom} + ${1 - FEEL.arriveFrom} * settle(t), alpha: clamp01(t * ${FEEL.arriveFadeIn}) };`;

/** What the sketch's surprise() writes of the eyes as a new look lands. */
const SURPRISE_FACE = `face: since < ${FEEL.surpriseBlinkMs} ? "blink" : since < ${FEEL.surpriseHappyUntilMs} ? "happy" : "rest",`;

/** The sketch's act() for Restart, which plays it as surprise() for a while. */
const RESTART = designPart(
  "sketch/room/game.mjs",
  '    case "restart": {',
  "    }",
);

/** The sketch's hop(), which plays a hop at a tap. */
const HOP = designPart("sketch/room/game.mjs", "function hop(", "}");

/** The sketch's refusal(), which plays a shake of the head at a tap that does nothing. */
const REFUSAL = designPart("sketch/room/game.mjs", "function refusal(", "}");

/** What the sketch's refusal() writes of the head shaking. */
const HEAD_SHAKE = `tilt: ${FEEL.refusalTurn} * Math.sin(ms / ${FEEL.refusalRadianMs}) * Math.max(0, 1 - ms / ${FEEL.refusalMs}),`;

/** The sketch's picture(), which plays a picture taken. */
const PICTURE = designPart(
  "sketch/room/motion.mjs",
  "export function picture(",
  "}",
);

/** The sketch's ring(), which draws a ring widening. */
const RING = designPart("sketch/room/motion.mjs", "export function ring(", "}");

/** The sketch's dislike(), which plays a thing a visitor won't have. */
const DISLIKE = designPart(
  "sketch/room/motion.mjs",
  "export function dislike(",
  "}",
);

/** What the sketch's dislike() writes of the fuzzball's shake. */
const DISLIKE_SHAKE = `tilt: ${FEEL.dislikeTurn} * Math.sin((2 * Math.PI * ms) / ${FEEL.dislikeSwingMs}) * fade,`;

/** The sketch's taDa(), which plays a visit done. */
const TA_DA = designPart(
  "sketch/room/motion.mjs",
  "export function taDa(",
  "}",
);

/** What the sketch's taDa() writes of the fuzzball crouching. */
const CROUCH = `? 1 - ${FEEL.crouchSquash} * easeOut(ms / FEEL.drumRoll) + ${FEEL.crouchTremble} * Math.sin(ms / ${FEEL.crouchTrembleRadianMs})`;

/** What the sketch's taDa() writes of the fuzzball landing from its jump. */
const JUMP_LANDS = `? 1 - ${FEEL.jumpLandSquash} * ${FEEL.landWobble} * wobble(landed / ${FEEL.jumpLandMs})`;

/** What the sketch's taDa() writes of the fluff flung as the fuzzball jumps. */
const DONE_FLUFF = `fluff(${FEEL.doneFluffSeed}, ms - FEEL.drumRoll, [0, ${FEEL.doneFluffY}], colors, {
            count: ${FEEL.doneFluff} + stars * ${FEEL.doneFluffPerStar},
            speed: ${FEEL.doneFluffSpeed},
            life: ${FEEL.doneFluffMs},
            up: ${FEEL.doneFluffRise},`;

/** What the sketch's taDa() writes of the second burst of fluff. */
const DONE_LATE_FLUFF = `fluff(${FEEL.doneLateFluffSeed}, ms - FEEL.drumRoll - ${FEEL.doneLateFluffAfterMs}, [0, ${FEEL.doneLateFluffY}], colors, {
            count: ${FEEL.doneLateFluff} + stars * ${FEEL.doneLateFluffPerStar},
            speed: ${FEEL.doneLateFluffSpeed},
            life: ${FEEL.doneLateFluffMs},
            up: ${FEEL.doneLateFluffRise},`;

/** The sketch's count(), which counts a visit's stars and weaves its gift. */
const COUNT = designPart("sketch/room/game.mjs", "function count(", "}");

/** The sketch's arrive(), which plays a visitor hopping in. */
const ARRIVE = designPart(
  "sketch/room/motion.mjs",
  "export function arrive(",
  "}",
);

/** What the sketch's arrive() writes of how far across each hop carries a visitor. */
const HOPS_FAR = `const far = [${FEEL.hopInFirstFar}, ${FEEL.hopInSecondFar}, ${FEEL.hopInThirdFar}];`;

/** What the sketch's arrive() writes of how high each hop lifts it. */
const HOPS_HIGH = `const high = [${FEEL.hopInFirstHigh}, ${FEEL.hopInSecondHigh}, ${FEEL.hopInThirdHigh}];`;

/** What the sketch's arrive() writes of a visitor stretching as it hops and landing. */
const HOP_IN_SQUASH = `squash: landed >= 0 ? 1 - ${FEEL.hopInLandSquash} * ${FEEL.landWobble} * wobble(landed / ${FEEL.hopInLandMs}) : 1 + ${FEEL.hopInStretch},`;

/** The sketch's hopIn(), which begins a visit with the fuzzball before it hopping off. */
const HOP_IN = designPart("sketch/room/game.mjs", "function hopIn(", "}");

/** The sketch's leave(), which plays the fuzzball before a visitor hopping off, and how long it takes. */
const LEAVE = designPart(
  "sketch/room/game.mjs",
  "function leave(",
  "const LEAVING",
);

/** The sketch's wish(), which plays a wish granted. */
const WISH = designPart("sketch/room/motion.mjs", "export function wish(", "}");

/** What the sketch's wish() writes of the fuzzball landing from the hop a wish granted gives. */
const CHEER_LANDS = `: 1 + ${FEEL.cheerLandSquash} * wobble((ms - ${FEEL.cheerCrouchMs} - FEEL.hop) / ${FEEL.cheerLandMs}),`;

/** The sketch's cheer(), which plays the wishes a change grants, and minds one it breaks. */
const CHEER = designPart("sketch/room/game.mjs", "function cheer(", "}");

/** What the sketch's ring() writes of how a ring widens and how long it takes. */
const RING_SIZES = `const { from = ${FEEL.ringFrom}, to = ${FEEL.ringTo}, life = ${FEEL.ringMs} } = options;`;

/** The sketch's act() for Surprise me, which lands a new look or room. */
const SURPRISE_PLAYS = designPart(
  "sketch/room/game.mjs",
  '    case "surprise": {',
  "    }",
);

/** What the sketch's ring() writes of how thick and strong a ring is. */
const RING_STROKE = `stroke-width="\${r1(${FEEL.ringWidth} * (1 - t) + ${FEEL.ringWidthLeast})}" opacity="\${r1((1 - t) * ${Math.round(FEEL.ringOpacity * 100)}) / 100}"`;

/** What the sketch's crackle() writes of a crackle's sparks' angles. */
const CRACKLE_ANGLES = `for (const a of [${FEEL.crackleFirstAt}, ${FEEL.crackleSecondAt}, ${FEEL.crackleThirdAt}]) {`;

/** What the sketch's crackle() writes of a spark's start. */
const CRACKLE_NEAR = `polar(${FEEL.crackleNear} + ${FEEL.crackleNearGrows} * t, a);`;

/** What the sketch's crackle() writes of a spark's bend. */
const CRACKLE_MID = `polar(${FEEL.crackleMid} + ${FEEL.crackleMidGrows} * t, a + ${FEEL.crackleBend});`;

/** What the sketch's crackle() writes of a spark's end. */
const CRACKLE_FAR = `polar(${FEEL.crackleFar} + ${FEEL.crackleFarGrows} * t, a - ${FEEL.crackleBendBack});`;

/** What the sketch's tint(), answer() or another of its motion's functions writes with each number of the feel it plays, among them every number the design's table leaves to it. */
const PLAYED = {
  tintSwell: [
    TINT,
    `{ scale: 1 + ${FEEL.tintSwell} * wobble(ms / ${FEEL.tintMs}) }`,
  ],
  tintMs: [
    TINT,
    `{ scale: 1 + ${FEEL.tintSwell} * wobble(ms / ${FEEL.tintMs}) }`,
  ],
  tintBlinkFrom: [TINT, `{ alpha: ${FEEL.tintBlinkFrom} + `],
  tintBlinkMs: [TINT, `easeOut(ms / ${FEEL.tintBlinkMs})`],
  swingTurn: [
    ANSWER,
    `turn: ${FEEL.swingTurn} * Math.sin(ms / ${FEEL.swingRadianMs}) * fade ** ${FEEL.answerDieAway}`,
  ],
  swingRadianMs: [
    ANSWER,
    `turn: ${FEEL.swingTurn} * Math.sin(ms / ${FEEL.swingRadianMs}) * fade ** ${FEEL.answerDieAway}`,
  ],
  rockTurn: [
    ANSWER,
    `turn: ${FEEL.rockTurn} * Math.sin(ms / ${FEEL.rockRadianMs}) * fade ** ${FEEL.answerDieAway}`,
  ],
  rockRadianMs: [
    ANSWER,
    `turn: ${FEEL.rockTurn} * Math.sin(ms / ${FEEL.rockRadianMs}) * fade ** ${FEEL.answerDieAway}`,
  ],
  answerDieAway: [
    ANSWER,
    `turn: ${FEEL.rockTurn} * Math.sin(ms / ${FEEL.rockRadianMs}) * fade ** ${FEEL.answerDieAway}`,
  ],
  bounceSquash: [
    ANSWER,
    `sy: 1 - ${FEEL.bounceSquash} * give, sx: 1 + ${FEEL.bounceWiden} * give`,
  ],
  bounceWiden: [
    ANSWER,
    `sy: 1 - ${FEEL.bounceSquash} * give, sx: 1 + ${FEEL.bounceWiden} * give`,
  ],
  bounces: [ANSWER, `wobble(ms / length, ${FEEL.bounces})`],
  flutterTurn: [
    ANSWER,
    `turn: ${FEEL.flutterTurn} * Math.sin(ms / ${FEEL.flutterRadianMs}) * fade,`,
  ],
  flutterRadianMs: [
    ANSWER,
    `turn: ${FEEL.flutterTurn} * Math.sin(ms / ${FEEL.flutterRadianMs}) * fade,`,
  ],
  flutterWiden: [
    ANSWER,
    `sx: 1 + ${FEEL.flutterWiden} * Math.sin(ms / ${FEEL.flutterWidenRadianMs}) * fade,`,
  ],
  flutterWidenRadianMs: [
    ANSWER,
    `sx: 1 + ${FEEL.flutterWiden} * Math.sin(ms / ${FEEL.flutterWidenRadianMs}) * fade,`,
  ],
  pulseSwell: [
    ANSWER,
    `{ scale: 1 + ${FEEL.pulseSwell} * wobble(ms / length) }`,
  ],
  starsGapMs: [
    FLYING,
    `const t = (ms - i * ${FEEL.starsGapMs}) / ${FEEL.starMs};`,
  ],
  starMs: [FLYING, `const t = (ms - i * ${FEEL.starsGapMs}) / ${FEEL.starMs};`],
  starSize: [
    FLYING,
    `Math.max(${FEEL.starLeast}, half * ${FEEL.starSize} * bump(t)),`,
  ],
  starLeast: [
    FLYING,
    `Math.max(${FEEL.starLeast}, half * ${FEEL.starSize} * bump(t)),`,
  ],
  starTurnEach: [FLYING, `${FEEL.starTurnEach} * i + ${FEEL.starSpin} * t,`],
  starSpin: [FLYING, `${FEEL.starTurnEach} * i + ${FEEL.starSpin} * t,`],
  starFirstX: [FLYING, `[${FEEL.starFirstX}, ${FEEL.starFirstY}],`],
  starFirstY: [FLYING, `[${FEEL.starFirstX}, ${FEEL.starFirstY}],`],
  starSecondX: [FLYING, `[${FEEL.starSecondX}, ${FEEL.starSecondY}],`],
  starSecondY: [FLYING, `[${FEEL.starSecondX}, ${FEEL.starSecondY}],`],
  starThirdX: [FLYING, `[${FEEL.starThirdX}, ${FEEL.starThirdY}],`],
  starThirdY: [FLYING, `[${FEEL.starThirdX}, ${FEEL.starThirdY}],`],
  starFourthX: [FLYING, `[${FEEL.starFourthX}, ${FEEL.starFourthY}],`],
  starFourthY: [FLYING, `[${FEEL.starFourthX}, ${FEEL.starFourthY}],`],
  splashDrops: [FLYING, HOW_MANY_FLY],
  splashGapMs: [FLYING, FLIES_FOR],
  splashMs: [FLYING, FLIES_FOR],
  splashSpread: [FLYING, SPLASH_ACROSS],
  splashSpreadFrom: [FLYING, SPLASH_ACROSS],
  splashFrom: [FLYING, SPLASH_UP],
  splashArc: [FLYING, SPLASH_UP],
  splashDropSize: [FLYING, `half * ${FEEL.splashDropSize},`],
  steamPuffs: [FLYING, HOW_MANY_FLY],
  steamGapMs: [FLYING, FLIES_FOR],
  steamMs: [FLYING, FLIES_FOR],
  steamAcross: [FLYING, STEAM_SWAY],
  steamSway: [FLYING, STEAM_SWAY],
  steamSwayEach: [FLYING, STEAM_SWAY],
  steamSwayRadians: [FLYING, STEAM_SWAY],
  steamFrom: [
    FLYING,
    `cy - half * (${FEEL.steamFrom} + ${FEEL.steamRise} * t),`,
  ],
  steamRise: [
    FLYING,
    `cy - half * (${FEEL.steamFrom} + ${FEEL.steamRise} * t),`,
  ],
  steamSize: [FLYING, `half * (${FEEL.steamSize} + ${FEEL.steamGrows} * t),`],
  steamGrows: [FLYING, `half * (${FEEL.steamSize} + ${FEEL.steamGrows} * t),`],
  steamOpacity: [
    FLYING,
    `opacity="\${r1((1 - t) * ${Math.round(FEEL.steamOpacity * 100)}) / 100}"`,
  ],
  answerGazeAcross: [ANSWER, ANSWER_GAZE_ACROSS],
  answerGazeAcrossMost: [ANSWER, ANSWER_GAZE_ACROSS],
  answerGazeLevel: [ANSWER, ANSWER_GAZE_DOWN],
  answerGazeDown: [ANSWER, ANSWER_GAZE_DOWN],
  answerGazeUpMost: [ANSWER, ANSWER_GAZE_DOWN],
  answerGazeDownMost: [ANSWER, ANSWER_GAZE_DOWN],
  washFrom: [
    LANDING,
    `return { alpha: ${FEEL.washFrom} + ${1 - FEEL.washFrom} * easeOut(ms / (FEEL.drop + 140)) };`,
  ],
  landFadeInMs: [LANDING, `alpha: clamp01(ms / ${FEEL.landFadeInMs}),`],
  hangFadeInMs: [LANDING, `alpha: clamp01(ms / ${FEEL.hangFadeInMs}),`],
  bumpMs: [
    FURNISH,
    `...(heavy ? { lift: ${FEEL.bumpUp} * bump((ms - FEEL.drop) / ${FEEL.bumpMs}) } : {}),`,
  ],
  roomSurpriseBlinkMs: [
    FURNISH_ALL,
    `pose: { face: ms < ${FEEL.roomSurpriseBlinkMs} ? "blink" : "happy" },`,
  ],
  furnishRestMs: [
    DEN_TILE,
    `length: FEEL.press + FEEL.drop + FEEL.roomSettle + ${FEEL.furnishRestMs},`,
  ],
  crackleMs: [CRACKLE, `if (ms < 0 || ms > ${FEEL.crackleMs}) return "";`],
  breathSquash: [
    IDLE,
    `squash: 1 + ${FEEL.breathSquash} * Math.sin((2 * Math.PI * ms) / FEEL.breath),`,
  ],
  blinkAfterMs: [
    IDLE,
    `face: since > ${FEEL.blinkAfterMs} && since < ${FEEL.blinkAfterMs} + FEEL.blink ? "blink" : "rest",`,
  ],
  glanceEvery: [IDLE, GLANCE],
  glanceIn: [IDLE, GLANCE],
  glanceFromMs: [IDLE, GLANCE],
  glanceUntilMs: [IDLE, GLANCE],
  glanceX: [
    IDLE,
    `gaze: glance ? { dx: ${FEEL.glanceX}, dy: ${FEEL.glanceY} } : { dx: 0, dy: 0 },`,
  ],
  glanceY: [
    IDLE,
    `gaze: glance ? { dx: ${FEEL.glanceX}, dy: ${FEEL.glanceY} } : { dx: 0, dy: 0 },`,
  ],
  flyTurn: [WEAR, `turn: lerp(${FEEL.flyTurn}, 0, f),`],
  seatLift: [
    WEAR,
    `...(slot === "seat" ? { lift: ${FEEL.seatLift} * bump(f) } : {}),`,
  ],
  landWobble: [WEAR, LANDING_SQUASH],
  landLight: [WEAR, LANDING_SQUASH],
  hatLandShrink: [
    WEAR,
    `hat: { dy: FEEL.sink * ${FEEL.landWobble} * w, scale: 1 - ${FEEL.hatLandShrink} * w },`,
  ],
  glassesLandSwell: [
    WEAR,
    `glasses: { scale: 1 + ${FEEL.glassesLandSwell} * w, dy: ${FEEL.glassesLandDrop} * w },`,
  ],
  glassesLandDrop: [
    WEAR,
    `glasses: { scale: 1 + ${FEEL.glassesLandSwell} * w, dy: ${FEEL.glassesLandDrop} * w },`,
  ],
  neckLandTurn: [
    WEAR,
    `neck: { turn: ${FEEL.neckLandTurn} * w, scale: 1 + ${FEEL.neckLandSwell} * w },`,
  ],
  neckLandSwell: [
    WEAR,
    `neck: { turn: ${FEEL.neckLandTurn} * w, scale: 1 + ${FEEL.neckLandSwell} * w },`,
  ],
  faceLandSwell: [WEAR, `face: { scale: 1 + ${FEEL.faceLandSwell} * w },`],
  seatLandDrop: [
    WEAR,
    `seat: { dy: ${FEEL.seatLandDrop} * w, scale: 1 + ${FEEL.seatLandSwell} * w },`,
  ],
  seatLandSwell: [
    WEAR,
    `seat: { dy: ${FEEL.seatLandDrop} * w, scale: 1 + ${FEEL.seatLandSwell} * w },`,
  ],
  hatGlanceUp: [
    WEAR,
    `slot === "hat" && since < ${FEEL.hatGlanceMs} ? { dx: 0, dy: -${FEEL.hatGlanceUp} } : { dx: 0, dy: 0 },`,
  ],
  hatGlanceMs: [
    WEAR,
    `slot === "hat" && since < ${FEEL.hatGlanceMs} ? { dx: 0, dy: -${FEEL.hatGlanceUp} } : { dx: 0, dy: 0 },`,
  ],
  fluffMs: [FLUFF, `life = ${FEEL.fluffMs},`],
  hatFluff: [WEAR, HAT_FLUFF],
  hatFluffSpeed: [WEAR, HAT_FLUFF],
  hatFluffSpread: [WEAR, HAT_FLUFF],
  hatFluffRise: [WEAR, HAT_FLUFF],
  hatFluffY: [WEAR, HAT_FLUFF],
  hatFluffSeed: [WEAR, HAT_FLUFF],
  seatFluff: [WEAR, SEAT_FLUFF],
  seatFluffSpeed: [WEAR, SEAT_FLUFF],
  seatFluffFrom: [WEAR, SEAT_FLUFF],
  seatFluffTo: [WEAR, SEAT_FLUFF],
  seatFluffY: [WEAR, SEAT_FLUFF],
  seatFluffSeed: [WEAR, SEAT_FLUFF],
  gazeMost: [
    GAZE_AT,
    `const reach = Math.min(${FEEL.gazeMost}, far / ${FEEL.gazeNear});`,
  ],
  gazeNear: [
    GAZE_AT,
    `const reach = Math.min(${FEEL.gazeMost}, far / ${FEEL.gazeNear});`,
  ],
  eyesBelow: [
    GAZE_AT,
    `const far = Math.hypot(x, y + ${FEEL.eyesBelow}) || 1;`,
  ],
  liftHeight: [
    TAKE_OFF,
    `worn: { [slot]: { dy: -${FEEL.liftHeight} * f, scale: 1 + ${FEEL.liftSwell} * f } },`,
  ],
  liftSwell: [
    TAKE_OFF,
    `worn: { [slot]: { dy: -${FEEL.liftHeight} * f, scale: 1 + ${FEEL.liftSwell} * f } },`,
  ],
  liftGlanceAbove: [
    TAKE_OFF,
    `gaze: gazeAt(item.view[0], item.view[1] - ${FEEL.liftGlanceAbove}),`,
  ],
  offSquash: [
    TAKE_OFF,
    `squash: 1 + ${FEEL.offSquash} * wobble(since / ${FEEL.offSettleMs}),`,
  ],
  offSettleMs: [
    TAKE_OFF,
    `squash: 1 + ${FEEL.offSquash} * wobble(since / ${FEEL.offSettleMs}),`,
  ],
  flyHomeTurn: [TAKE_OFF, `turn: lerp(0, ${FEEL.flyHomeTurn}, f),`],
  clingArc: [
    CLING,
    `const y = lerp(from[1], to[1], f) - ${FEEL.clingArc} * bump(f);`,
  ],
  clingFlyFrom: [
    CLING,
    `scale: lerp(${FEEL.clingFlyFrom}, ${FEEL.clingerSize}, f),`,
  ],
  clingerSize: [
    CLING,
    `scale: lerp(${FEEL.clingFlyFrom}, ${FEEL.clingerSize}, f),`,
  ],
  clingSpin: [CLING, `turn: lerp(${FEEL.clingSpin}, last.turn ?? 0, f),`],
  clingGlanceMs: [
    CLING,
    `gaze: since < ${FEEL.clingGlanceMs} ? gazeAt(...to) : { dx: 0, dy: 0 },`,
  ],
  clingSway: [CLING, `sway: ${FEEL.clingSway} * w,`],
  clingWobbleTurn: [CLING, CLING_WOBBLE],
  clingWobbleSwell: [CLING, CLING_WOBBLE],
  shakeOffAtMs: [SHAKE, `look: ms < ${FEEL.shakeOffAtMs} ? before : after,`],
  shakeOffTurn: [SHAKE, SHAKE_OFF],
  shakeOffRadianMs: [SHAKE, SHAKE_OFF],
  shakeOffMs: [SHAKE, SHAKE_OFF],
  shakeOffBlinkMs: [SHAKE, `length: ${FEEL.shakeOffBlinkMs},`],
  chargeMost: [
    CHARGE,
    `charge: Math.max(0, Math.min(${FEEL.chargeMost}, level)),`,
  ],
  chargeSquash: [
    CHARGE,
    `squash: 1 + (up ? ${FEEL.chargeSquash} : -${FEEL.chargeSquash}) * wobble(t),`,
  ],
  frizzTilt: [CHARGE, FRIZZ_TILT],
  frizzTiltRadianMs: [CHARGE, FRIZZ_TILT],
  frizzTiltFor: [CHARGE, FRIZZ_TILT],
  frizzWideFor: [CHARGE, CHARGE_FACE],
  calmBlinkFor: [CHARGE, CHARGE_FACE],
  holdSquash: [HOLD, HOLD_TREMBLE],
  holdTremble: [HOLD, HOLD_TREMBLE],
  holdTrembleRadianMs: [HOLD, HOLD_TREMBLE],
  holdTilt: [HOLD, HOLD_TILT],
  holdTiltRadianMs: [HOLD, HOLD_TILT],
  holdCrackleAbove: [HOLD, `(raw > ${FEEL.holdCrackleAbove} ? crackle(`],
  holdCrackleEveryMs: [
    HOLD,
    `crackle((ms % ${FEEL.holdCrackleEveryMs}) * 0.75,`,
  ],
  holdCrackleY: [HOLD, `[0, ${FEEL.holdCrackleY}], palette.spark)`],
  chargeLasts: [CHARGE_PLAYS, `length: FEEL.charge * ${FEEL.chargeLasts},`],
  holdWideAbove: [HOLD, `face: raw > ${FEEL.holdWideAbove} ? "wide" : "rest",`],
  holdMostMs: [
    HOLD_STARTS,
    `play(game, now, ${FEEL.holdMostMs.toLocaleString("en-US").replaceAll(",", "_")}, (ms) =>`,
  ],
  letGoSquash: [HOLD, `squash: 1 + ${FEEL.letGoSquash} * wobble(t),`],
  letGoWideFor: [
    HOLD,
    `face: reached === 3 && t < ${FEEL.letGoWideFor} ? "wide" : "rest",`,
  ],
  cutPull: [CUT, `charge: Math.max(0, before.charge - ${FEEL.cutPull} * f),`],
  cutSquash: [CUT, `squash: 1 - ${FEEL.cutSquash} * f,`],
  cutBlinkFor: [CUT, CUT_FACE],
  cutHappyFor: [CUT, CUT_FACE],
  trimmingsAtMs: [CUT, TRIMMINGS],
  trimmingsY: [CUT, TRIMMINGS],
  trimmingsSeed: [CUT, TRIMMINGS],
  trimmingsSpeed: [CUT, `speed: ${FEEL.trimmingsSpeed},`],
  trimmingsMs: [CUT, `life: ${FEEL.trimmingsMs},`],
  soakFromY: [DYE, SOAKED_UP],
  soakToY: [DYE, SOAKED_UP],
  soakGazeFrom: [DYE, SOAKING],
  soakGazeTo: [DYE, SOAKING],
  soakSwell: [DYE, SOAKING],
  soakedSquash: [DYE, `squash: 1 + ${FEEL.soakedSquash} * wobble(t - 1),`],
  soakedBlinkUntil: [
    DYE,
    `face: t < ${FEEL.soakedBlinkUntil} ? "blink" : "rest",`,
  ],
  dyedSwell: [PULSE, DYED_SWELL],
  dyedMs: [PULSE, DYED_SWELL],
  poofSquash: [SURPRISE, `squash: 1 - ${FEEL.poofSquash} * f,`],
  poofShrink: [
    SURPRISE,
    `const away = { scale: 1 - ${FEEL.poofShrink} * f, alpha: 1 - f };`,
  ],
  poofCloudAtMs: [SURPRISE, POOF_CLOUD],
  poofTufts: [SURPRISE, POOF_CLOUD],
  poofSpeed: [SURPRISE, POOF_CLOUD],
  poofCloudMs: [SURPRISE, POOF_CLOUD],
  poofSeed: [SURPRISE, POOF_CLOUD],
  arriveMs: [
    SURPRISE,
    `const t = (since - order * ${FEEL.surpriseGapMs}) / ${FEEL.arriveMs};`,
  ],
  arriveFrom: [SURPRISE, ARRIVING],
  arriveFadeIn: [SURPRISE, ARRIVING],
  surpriseChargeDrop: [
    SURPRISE,
    `Math.max(0, after.charge - ${FEEL.surpriseChargeDrop}),`,
  ],
  surpriseSquash: [
    SURPRISE,
    `squash: 1 + ${FEEL.surpriseSquash} * wobble(since / ${FEEL.surpriseWobbleMs}),`,
  ],
  surpriseWobbleMs: [
    SURPRISE,
    `squash: 1 + ${FEEL.surpriseSquash} * wobble(since / ${FEEL.surpriseWobbleMs}),`,
  ],
  surpriseBlinkMs: [SURPRISE, SURPRISE_FACE],
  surpriseHappyUntilMs: [SURPRISE, SURPRISE_FACE],
  hopLift: [
    HOP,
    `pose: { lift: ${FEEL.hopLift} * t * (1 - t), face: t < 1 ? "happy" : "rest" },`,
  ],
  refusalTurn: [REFUSAL, HEAD_SHAKE],
  refusalRadianMs: [REFUSAL, HEAD_SHAKE],
  refusalMs: [REFUSAL, HEAD_SHAKE],
  refusalBlinkMs: [
    HOLD_STARTS,
    `play(game, now, ${FEEL.refusalBlinkMs}, refusal(before));`,
  ],
  pictureHappyMs: [
    PICTURE,
    `pose: { face: ms < ${FEEL.pictureHappyMs} ? "happy" : "rest" },`,
  ],
  cheerCrouchMs: [
    WISH,
    `const t = clamp01((ms - ${FEEL.cheerCrouchMs}) / FEEL.hop);`,
  ],
  cheerCrouch: [
    WISH,
    `? 1 - ${FEEL.cheerCrouch} * (ms / ${FEEL.cheerCrouchMs})`,
  ],
  cheerLandSquash: [WISH, CHEER_LANDS],
  cheerLandMs: [WISH, CHEER_LANDS],
  cheerHappyMoreMs: [
    WISH,
    `face: ms < FEEL.happy + ${FEEL.cheerHappyMoreMs} ? "happy" : "rest",`,
  ],
  cheerGapMs: [
    CHEER,
    `const at = landed + CHEER_AFTER + k * ${FEEL.cheerGapMs};`,
  ],
  perfectAfterMs: [
    CHEER,
    `at: landed + CHEER_AFTER + won.length * ${FEEL.cheerGapMs} + ${FEEL.perfectAfterMs},`,
  ],
  ringFrom: [RING, RING_SIZES],
  ringTo: [RING, RING_SIZES],
  ringMs: [RING, RING_SIZES],
  chargeLandsFor: [
    CHARGE_PLAYS,
    `lands: FEEL.charge * ${FEEL.chargeLandsFor},`,
  ],
  surpriseLandsMs: [
    SURPRISE_PLAYS,
    `lands: FEEL.poof + ${FEEL.surpriseLandsMs},`,
  ],
  mindAfterMs: [CHEER, `at: landed + ${FEEL.mindAfterMs},`],
  dislikeTurn: [DISLIKE, DISLIKE_SHAKE],
  dislikeSwingMs: [DISLIKE, DISLIKE_SHAKE],
  crouchSquash: [TA_DA, CROUCH],
  crouchTremble: [TA_DA, CROUCH],
  crouchTrembleRadianMs: [TA_DA, CROUCH],
  jumpStretch: [TA_DA, `: 1 + ${FEEL.jumpStretch} * bump(jumping),`],
  jumpLandSquash: [TA_DA, JUMP_LANDS],
  jumpLandMs: [TA_DA, JUMP_LANDS],
  doneFluffSeed: [TA_DA, DONE_FLUFF],
  doneFluffY: [TA_DA, DONE_FLUFF],
  doneFluff: [TA_DA, DONE_FLUFF],
  doneFluffPerStar: [TA_DA, DONE_FLUFF],
  doneFluffSpeed: [TA_DA, DONE_FLUFF],
  doneFluffMs: [TA_DA, DONE_FLUFF],
  doneFluffRise: [TA_DA, DONE_FLUFF],
  doneLateFluffAfterMs: [TA_DA, DONE_LATE_FLUFF],
  doneLateFluffSeed: [TA_DA, DONE_LATE_FLUFF],
  doneLateFluffY: [TA_DA, DONE_LATE_FLUFF],
  doneLateFluff: [TA_DA, DONE_LATE_FLUFF],
  doneLateFluffPerStar: [TA_DA, DONE_LATE_FLUFF],
  doneLateFluffSpeed: [TA_DA, DONE_LATE_FLUFF],
  doneLateFluffMs: [TA_DA, DONE_LATE_FLUFF],
  doneLateFluffRise: [TA_DA, DONE_LATE_FLUFF],
  starSoundAfterMs: [
    COUNT,
    `at: now + counted + FEEL.starEvery * (star - 1) + ${FEEL.starSoundAfterMs},`,
  ],
  loomAfterMs: [
    COUNT,
    `const woven = now + counted + FEEL.starEvery * 3 + ${FEEL.loomAfterMs};`,
  ],
  giftAfterLoomMs: [
    COUNT,
    `{ name: "gift", at: woven + ${FEEL.giftAfterLoomMs} },`,
  ],
  doneHappyAfterStarsMs: [
    COUNT,
    `play(game, now, counted + FEEL.starEvery * 3 + ${FEEL.doneHappyAfterStarsMs}, (ms) =>`,
  ],
  hopInFirstFar: [ARRIVE, HOPS_FAR],
  hopInSecondFar: [ARRIVE, HOPS_FAR],
  hopInThirdFar: [ARRIVE, HOPS_FAR],
  hopInFirstHigh: [ARRIVE, HOPS_HIGH],
  hopInSecondHigh: [ARRIVE, HOPS_HIGH],
  hopInThirdHigh: [ARRIVE, HOPS_HIGH],
  hopInStretch: [ARRIVE, HOP_IN_SQUASH],
  hopInLandSquash: [ARRIVE, HOP_IN_SQUASH],
  hopInLandMs: [ARRIVE, HOP_IN_SQUASH],
  hopInTurn: [ARRIVE, `tilt: lift > 0 ? ${FEEL.hopInTurn} : 0,`],
  hopInSway: [ARRIVE, `sway: lift > 0 ? ${FEEL.hopInSway} : 0,`],
  hopInHappyMs: [
    ARRIVE,
    `face: ms > start && ms < start + ${FEEL.hopInHappyMs} ? "happy" : "rest",`,
  ],
  cardAfterHopsMs: [
    ARRIVE,
    `card: easeOut((ms - start - ${FEEL.cardAfterHopsMs}) / FEEL.cardRise),`,
  ],
  helloAfterMs: [HOP_IN, `{ name: "hello", at: at + ${FEEL.helloAfterMs} },`],
  leaveMs: [LEAVE, `const LEAVING = ${FEEL.leaveMs};`],
  leaveSpeed: [
    LEAVE,
    `motion.arrive({ look }, ${FEEL.hopInFirstMs + FEEL.hopInSecondMs + FEEL.hopInThirdMs} - ms * ${FEEL.leaveSpeed});`,
  ],
  tuftSpeedFrom: [
    FLUFF,
    `speed * (${FEEL.tuftSpeedFrom} + rand() * ${FEEL.tuftSpeedSpread}),`,
  ],
  tuftSpeedSpread: [
    FLUFF,
    `speed * (${FEEL.tuftSpeedFrom} + rand() * ${FEEL.tuftSpeedSpread}),`,
  ],
  tuftReachPower: [
    FLUFF,
    `const reach = 1 - (1 - t) ** ${FEEL.tuftReachPower};`,
  ],
  tuftFall: [
    FLUFF,
    `const y = from[1] + vy * reach - up * reach + ${FEEL.tuftFall} * t * t;`,
  ],
  tuftSpin: [
    FLUFF,
    `const turn = rand() * 360 + t * ${FEEL.tuftSpin} * (rand() - 0.5);`,
  ],
  tuftLength: [
    FLUFF,
    `const length = ${FEEL.tuftLength} + rand() * ${FEEL.tuftLonger};`,
  ],
  tuftLonger: [
    FLUFF,
    `const length = ${FEEL.tuftLength} + rand() * ${FEEL.tuftLonger};`,
  ],
  tuftWidth: [FLUFF, `${FEEL.tuftWidth} + rand() * ${FEEL.tuftWider},`],
  tuftWider: [FLUFF, `${FEEL.tuftWidth} + rand() * ${FEEL.tuftWider},`],
  tuftFadeFrom: [
    FLUFF,
    `const alpha = t < ${FEEL.tuftFadeFrom} ? 1 : 1 - (t - ${FEEL.tuftFadeFrom}) / ${(1 - FEEL.tuftFadeFrom).toFixed(2)};`,
  ],
  ringWidth: [RING, RING_STROKE],
  ringWidthLeast: [RING, RING_STROKE],
  ringOpacity: [RING, RING_STROKE],
  crackleFirstAt: [CRACKLE, CRACKLE_ANGLES],
  crackleSecondAt: [CRACKLE, CRACKLE_ANGLES],
  crackleThirdAt: [CRACKLE, CRACKLE_ANGLES],
  crackleNear: [CRACKLE, CRACKLE_NEAR],
  crackleNearGrows: [CRACKLE, CRACKLE_NEAR],
  crackleMid: [CRACKLE, CRACKLE_MID],
  crackleMidGrows: [CRACKLE, CRACKLE_MID],
  crackleBend: [CRACKLE, CRACKLE_MID],
  crackleFar: [CRACKLE, CRACKLE_FAR],
  crackleFarGrows: [CRACKLE, CRACKLE_FAR],
  crackleBendBack: [CRACKLE, CRACKLE_FAR],
  crackleWidth: [
    CRACKLE,
    `return stroke(d.trim(), color, ${FEEL.crackleWidth}, `,
  ],
  sparksFlickerMs: [
    CHARGE,
    `sparkTurn: Math.floor(ms / ${FEEL.sparksFlickerMs}) * ${FEEL.sparksFlickerTurn},`,
  ],
  sparksRestFlickerMs: [
    IDLE,
    `sparkTurn: Math.floor(ms / ${FEEL.sparksRestFlickerMs}) * ${FEEL.sparksFlickerTurn},`,
  ],
  madeOverHappyUntilMs: [
    RESTART,
    `length: FEEL.poof + ${FEEL.madeOverHappyUntilMs},`,
  ],
  shakeOffCuesFromMs: [SHAKE, SHAKE_OFF_CUES],
  shakeOffCuesGapMs: [SHAKE, SHAKE_OFF_CUES],
  shakeOffCuesMost: [
    SHAKE,
    `cues: Array.from({ length: Math.min(${FEEL.shakeOffCuesMost}, count) }, (_, i) => ({`,
  ],
  sparksFlickerTurn: [
    CHARGE,
    `sparkTurn: Math.floor(ms / ${FEEL.sparksFlickerMs}) * ${FEEL.sparksFlickerTurn},`,
  ],
} as const satisfies Readonly<Record<SketchAlone, readonly [string, string]>> &
  Partial<Readonly<Record<keyof FeelTuning, readonly [string, string]>>>;

describe("FEEL", () => {
  it.each(keysOf(WRITTEN))(
    "sets %s as the design's feel in numbers does",
    (name) => {
      const [number, words] = WRITTEN[name];

      expect(DESIGN).toContain(words);
      expect(FEEL[name]).toBe(number);
    },
  );

  it.each(keysOf(FROM_FEEL))("sets %s as the sketch's FEEL does", (name) => {
    const [sketchName, place] = FROM_FEEL[name];

    expect(FEEL[name]).toBe(SKETCH_FEEL.get(sketchName)?.[place]);
  });

  it("takes every number of the sketch's FEEL", () => {
    expect(new Set(Object.values(FROM_FEEL).map(([name]) => name))).toEqual(
      new Set(SKETCH_FEEL.keys()),
    );
  });

  it.each(keysOf(FROM_ANSWERS))(
    "sets %s as the sketch's ANSWERS_FOR does",
    (name) => {
      expect(FEEL[name]).toBe(SKETCH_ANSWERS.get(FROM_ANSWERS[name])?.[0]);
    },
  );

  it("takes every way of answering a tap of the sketch's ANSWERS_FOR", () => {
    expect(new Set(Object.values(FROM_ANSWERS))).toEqual(
      new Set(SKETCH_ANSWERS.keys()),
    );
  });

  it.each(keysOf(PLAYED))(
    "sets %s as the sketch's tint(), answer() or another of its motion's functions plays it",
    (name) => {
      const [part, written] = PLAYED[name];

      expect(part).toContain(written);
    },
  );

  it("spreads a rug and washes walls in as long as the sketch does, which works them out from its drop", () => {
    expect([FEEL.rugMs, FEEL.washMs]).toEqual([
      FEEL.dropMs + FEEL.roomSettleMs,
      FEEL.dropMs + 140,
    ]);
  });
});
