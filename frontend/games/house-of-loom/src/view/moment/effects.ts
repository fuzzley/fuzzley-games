// The design's Effects at a time, as the sketch's fluff(), ring() and
// crackle() draw them, and the flash and the flicker of the sparks about
// Frizzy fur: each piece written into a record of a pool the scene keeps,
// so a frame makes no records, and the pools sized from the busiest moment.
// The stars, drops and steam a room thing answers with are written as
// room/answer_effects.ts places them; a lamp switched shows in the room's
// decor, with nothing to sample.

import { lerp } from "@fz/core/math";
import { itemAt } from "@fz/core/records";
import type { DyeId } from "../../rules/catalog/dyes";
import { BARE } from "../../rules/look/look";
import { radians } from "./dressing/places";
import { eased } from "./easing";
import type { FeelTuning } from "./feel";
import type { At, Effect, Moment } from "./moment";
import {
  type AnswerEffectsFrame,
  dropRecord,
  puffRecord,
  sampleFlying,
  starRecord,
} from "./room/answer_effects";

/** How many pieces of each effect the scene draws at once at the most: tufts of fluff, rings and a crackle's sparks, as the busiest moment shows them, and the stars, drops and puffs of steam a room thing answers with. */
export const POOLS = {
  tufts: 120,
  rings: 6,
  bolts: 24,
  stars: 24,
  drops: 10,
  puffs: 6,
} as const satisfies Readonly<Record<string, number>>;

/** Describes a tuft of fluff at a frame: a stroke, its middle, its turn in degrees clockwise from straight up, its length, its thickness, how far it has faded and its dye. */
export interface TuftFrame {
  x: number;
  y: number;
  turn: number;
  length: number;
  width: number;
  fade: number;
  dye: DyeId;
}

/** Describes a ring at a frame: its middle, its radius, its thickness and how far it has faded. */
export interface RingFrame {
  x: number;
  y: number;
  radius: number;
  width: number;
  fade: number;
}

/** Describes one of a crackle's sparks at a frame: a jagged stroke through 3 points, its thickness and how far it has faded. */
export interface BoltFrame {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  x3: number;
  y3: number;
  width: number;
  fade: number;
}

/** Describes the effects at a frame, records the scene keeps and sampling writes into: the pools' pieces, how many of each are drawn, how strong the flash is and how far the sparks about Frizzy fur are turned. */
export interface EffectsFrame extends AnswerEffectsFrame {
  readonly tufts: readonly TuftFrame[];
  tuftsDrawn: number;
  readonly rings: readonly RingFrame[];
  ringsDrawn: number;
  readonly bolts: readonly BoltFrame[];
  boltsDrawn: number;
  /** How strong the flash is, from 0, none, to 1. */
  flash: number;
  /** How far round the sparks about Frizzy fur are turned, in degrees, to flicker. */
  sparksTurn: number;
}

/** Divides the sketch's random state to a share from 0 up to 1. */
const RANDOM_RANGE = 2 ** 32;

/** Returns records a scene can sample effects into, made once, with nothing drawn. */
export function effectsFor(): EffectsFrame {
  return {
    tufts: Array.from({ length: POOLS.tufts }, tuftRecord),
    tuftsDrawn: 0,
    rings: Array.from({ length: POOLS.rings }, ringRecord),
    ringsDrawn: 0,
    bolts: Array.from({ length: POOLS.bolts }, boltRecord),
    boltsDrawn: 0,
    stars: Array.from({ length: POOLS.stars }, starRecord),
    starsDrawn: 0,
    drops: Array.from({ length: POOLS.drops }, dropRecord),
    dropsDrawn: 0,
    puffs: Array.from({ length: POOLS.puffs }, puffRecord),
    puffsDrawn: 0,
    flash: 0,
    sparksTurn: 0,
  };
}

/**
 * Writes the effects a moment has spawned at a time, in milliseconds from
 * the tap, into the pools' records, and returns them: each piece of each
 * effect still playing, as many as the pools hold, the earliest first; the
 * flash; and the sparks about Frizzy fur flickering at a charge's pace
 * while the moment flickers them, and still otherwise.
 */
export function sampleEffects(
  moment: Moment,
  ms: number,
  feel: FeelTuning,
  into: EffectsFrame,
): EffectsFrame {
  into.tuftsDrawn = 0;
  into.ringsDrawn = 0;
  into.boltsDrawn = 0;
  into.starsDrawn = 0;
  into.dropsDrawn = 0;
  into.puffsDrawn = 0;
  into.flash = 0;
  into.sparksTurn = 0;
  for (const effect of moment.effects) {
    if (effect.atMs > ms) {
      break;
    }
    sampleEffect(effect, ms - effect.atMs, feel, into);
  }
  return into;
}

/** Writes the effects at rest at a time on the room's clock into the pools' records, and returns them: none drawn, and the sparks about Frizzy fur flickering at rest's pace. */
export function effectsAtRest(
  ms: number,
  feel: FeelTuning,
  into: EffectsFrame,
): EffectsFrame {
  into.tuftsDrawn = 0;
  into.ringsDrawn = 0;
  into.boltsDrawn = 0;
  into.starsDrawn = 0;
  into.dropsDrawn = 0;
  into.puffsDrawn = 0;
  into.flash = 0;
  into.sparksTurn =
    Math.floor(ms / feel.sparksRestFlickerMs) * feel.sparksFlickerTurn;
  return into;
}

/** Writes one effect a while after it started into the records. */
function sampleEffect(
  effect: Effect,
  since: number,
  feel: FeelTuning,
  into: EffectsFrame,
): void {
  switch (effect.kind) {
    case "fluff":
      sampleFluff(effect, since, feel, into);
      return;
    case "ring":
      sampleRing(effect, since, feel, into);
      return;
    case "crackle":
      sampleCrackle(effect, since, feel, into);
      return;
    case "flash":
      if (since < effect.lifeMs) {
        into.flash = Math.max(into.flash, 1 - since / effect.lifeMs);
      }
      return;
    case "sparks":
      if (since < effect.untilMs - effect.atMs) {
        into.sparksTurn =
          Math.floor(since / feel.sparksFlickerMs) * feel.sparksFlickerTurn;
      }
      return;
    case "stars":
    case "drops":
    case "steam":
      sampleFlying(effect, since, feel, into);
      return;
    case "light":
      return;
  }
}

/** Returns the next state of the sketch's seeded random numbers, its kit's xorshift; the state over `RANDOM_RANGE` is a share from 0 up to 1. */
function nextRandom(state: number): number {
  let next = (state ^ (state << 13)) >>> 0;
  next ^= next >>> 17;
  return (next ^ (next << 5)) >>> 0;
}

/**
 * Writes a fluff's tufts a while after it flew into the records, as the
 * sketch's fluff() scatters them from its seed: each flung out, slowing,
 * falling and spinning, fading late in its life.
 *
 * The sketch's own random numbers scatter them, rather than `@fz/core`'s,
 * so a moment's fluff lands where the design's storyboards draw it, and
 * walking them takes no records.
 */
function sampleFluff(
  effect: Extract<Effect, { kind: "fluff" }>,
  since: number,
  feel: FeelTuning,
  into: EffectsFrame,
): void {
  if (since > effect.lifeMs) {
    return;
  }
  const t = since / effect.lifeMs;
  const reach = 1 - (1 - t) ** feel.tuftReachPower;
  const fade =
    t < feel.tuftFadeFrom
      ? 0
      : (t - feel.tuftFadeFrom) / (1 - feel.tuftFadeFrom);
  const from = effect.spread[0];
  const to = effect.spread[1];
  let state = effect.seed >>> 0 || 1;
  for (let index = 0; index < effect.count; index++) {
    if (into.tuftsDrawn === into.tufts.length) {
      return;
    }
    state = nextRandom(state);
    const speed =
      effect.speed *
      (feel.tuftSpeedFrom + (state / RANDOM_RANGE) * feel.tuftSpeedSpread);
    state = nextRandom(state);
    const angle = radians(from + (state / RANDOM_RANGE) * (to - from));
    state = nextRandom(state);
    const turned = (state / RANDOM_RANGE) * 360;
    state = nextRandom(state);
    const turn = turned + t * feel.tuftSpin * (state / RANDOM_RANGE - 0.5);
    state = nextRandom(state);
    const length = feel.tuftLength + (state / RANDOM_RANGE) * feel.tuftLonger;
    state = nextRandom(state);
    const width = feel.tuftWidth + (state / RANDOM_RANGE) * feel.tuftWider;
    const tuft = itemAt(into.tufts, into.tuftsDrawn);
    tuft.x = effect.at[0] + speed * Math.sin(angle) * reach;
    tuft.y =
      effect.at[1] -
      speed * Math.cos(angle) * reach -
      effect.rise * reach +
      feel.tuftFall * t * t;
    tuft.turn = turn;
    tuft.length = length;
    tuft.width = width;
    tuft.fade = fade;
    tuft.dye = itemAt(effect.dyes, index % effect.dyes.length);
    into.tuftsDrawn++;
  }
}

/** Writes a ring a while after it started into the records, as the sketch's ring() draws it: widening, easing out, thinning and fading. */
function sampleRing(
  effect: Extract<Effect, { kind: "ring" }>,
  since: number,
  feel: FeelTuning,
  into: EffectsFrame,
): void {
  if (since > effect.lifeMs || into.ringsDrawn === into.rings.length) {
    return;
  }
  const t = since / effect.lifeMs;
  const ring = itemAt(into.rings, into.ringsDrawn);
  ring.x = effect.at[0];
  ring.y = effect.at[1];
  ring.radius = lerp(effect.from, effect.to, eased("out", t));
  ring.width = feel.ringWidth * (1 - t) + feel.ringWidthLeast;
  ring.fade = 1 - (1 - t) * feel.ringOpacity;
  into.ringsDrawn++;
}

/** Writes a crackle's 3 sparks a while after it started into the records, as the sketch's crackle() draws them: each jagged, reaching out and fading. */
function sampleCrackle(
  effect: Extract<Effect, { kind: "crackle" }>,
  since: number,
  feel: FeelTuning,
  into: EffectsFrame,
): void {
  if (since > feel.crackleMs) {
    return;
  }
  const t = since / feel.crackleMs;
  sampleBolt(effect.at, feel.crackleFirstAt, t, feel, into);
  sampleBolt(effect.at, feel.crackleSecondAt, t, feel, into);
  sampleBolt(effect.at, feel.crackleThirdAt, t, feel, into);
}

/** Writes one of a crackle's sparks at an angle from where it crackles, a share through its life, into the records, where the pool has room. */
function sampleBolt(
  at: At,
  angle: number,
  t: number,
  feel: FeelTuning,
  into: EffectsFrame,
): void {
  if (into.boltsDrawn === into.bolts.length) {
    return;
  }
  const near = feel.crackleNear + feel.crackleNearGrows * t;
  const mid = feel.crackleMid + feel.crackleMidGrows * t;
  const far = feel.crackleFar + feel.crackleFarGrows * t;
  const start = radians(angle);
  const bend = radians(angle + feel.crackleBend);
  const end = radians(angle - feel.crackleBendBack);
  const x = at[0];
  const y = at[1];
  const bolt = itemAt(into.bolts, into.boltsDrawn);
  bolt.x1 = x + near * Math.sin(start);
  bolt.y1 = y - near * Math.cos(start);
  bolt.x2 = x + mid * Math.sin(bend);
  bolt.y2 = y - mid * Math.cos(bend);
  bolt.x3 = x + far * Math.sin(end);
  bolt.y3 = y - far * Math.cos(end);
  bolt.width = feel.crackleWidth;
  bolt.fade = t;
  into.boltsDrawn++;
}

/** Returns a record for a tuft, none drawn. */
function tuftRecord(): TuftFrame {
  return { x: 0, y: 0, turn: 0, length: 0, width: 0, fade: 1, dye: BARE.dye };
}

/** Returns a record for a ring, none drawn. */
function ringRecord(): RingFrame {
  return { x: 0, y: 0, radius: 0, width: 0, fade: 1 };
}

/** Returns a record for a crackle's spark, none drawn. */
function boltRecord(): BoltFrame {
  return { x1: 0, y1: 0, x2: 0, y2: 0, x3: 0, y3: 0, width: 0, fade: 1 };
}
