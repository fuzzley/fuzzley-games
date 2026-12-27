// The rocks: laid in slots made once, as many as the field's cap, flown
// across the wrap at the field's pace, and hit, holding or breaking into
// pieces of the size after, with what each kind's traits add.

import { nextDraw } from "@fz/core/random";
import { RADIANS_PER_DEGREE, TURN } from "../angles";
import {
  type PieceKind,
  type RockKindId,
  type RockSize,
  type RockTrait,
  type RockTraitKind,
  rockKind,
  sizeAfter,
} from "../catalog/rocks";
import { drawIn } from "../draws";
import { type DropField, dropFrom } from "./drops";
import { type ScoreField, scoreBreak } from "../field/scoring";
import { multiplierOf } from "../sparks/charge";
import type { NearPass } from "../sparks/grazes";
import { type ShedField, shedSparks } from "../sparks/sparks";
import { stepsIn } from "../stepper";
import {
  type Place,
  type Torus,
  across,
  distanceSquared,
  wrap,
} from "../torus";
import {
  CHIP_SPREAD,
  FAIR_COURSE_MS,
  LAST_FEW_LEAN,
  LAST_FEW_NEAR,
  PIECE_PUSH,
  PIECE_TURN,
  ROCK_HIT_SHARE,
  ROCK_RADIUS,
  ROCK_SPEED,
  ROCK_SPIN,
  STEP_S,
} from "../tuning";

/**
 * How many outlines each kind and size of rock is drawn from, a rock's
 * being one of them; the view draws a set piece in fewer, taken round them.
 */
export const ROCK_OUTLINES = 6;

/** Describes a rock, laid in place in its slot. */
export interface Rock {
  /** Its place among the field's slots, which the scene draws it in. */
  readonly slot: number;
  /** Whether it is on the field, whole, to be hit. */
  live: boolean;
  kind: RockKindId;
  size: RockSize;
  x: number;
  y: number;
  /** Its velocity at a pace of 1, which the field's pace scales as it flies. */
  vx: number;
  vy: number;
  /** Where it was a step ago, for the scene to draw between, as the ship's is. */
  lastX: number;
  lastY: number;
  /** How far it has turned, which only its drawing shows. */
  angle: number;
  /** How fast it turns, in radians a second at a pace of 1, either way. */
  spin: number;
  /**
   * Which of its kind and size's outlines it is drawn in, from 0 to under
   * {@link ROCK_OUTLINES}.
   */
  outline: number;
  /** The hits left to break it. */
  hits: number;
  /**
   * The step it was laid at, by the field's count; a blast reaches only rocks
   * laid before its own step.
   */
  laidAt: number;
  /**
   * The step a broken rock that blasts goes off at, or 0 for none; its slot
   * stays taken until then, so its blast counts toward the cap.
   */
  goesOffAt: number;
  /** How its pass by the pod stands, which a near miss is counted from: spent as it is laid. */
  pass: NearPass;
}

/** Describes what the rocks' rules act on, which the field holds. */
export interface RockField extends DropField, ScoreField, ShedField {
  readonly torus: Torus;
  /**
   * A slot for each rock the field holds at most, its cap; a free slot holds
   * neither a whole rock nor a broken one waiting to go off.
   */
  readonly rocks: readonly Rock[];
  /** The kind of rock its wave names, which a boulder breaks into. */
  readonly waveKind: RockKindId;
  /**
   * How many whole rocks, or fewer, are its wave's last few, grown by the
   * area of the shape it was laid out at, as its counts are
   * (`lastFewOn()`), which a pause's stretch leaves as it is.
   */
  readonly lastFew: number;
  /**
   * Whether its wave has held more whole rocks than its last few, so that,
   * once no more are whole, they are the last of many and lean toward the
   * ship; a wave laid as no more than its last few doesn't lean until it
   * has held more.
   */
  hadMore: boolean;
  /** Where the ship is, which drawn rocks drift toward, or null while there is none. */
  readonly ship: Place | null;
  /**
   * How fast the rocks go against their own speed: the wave's pace, the
   * speed's and Slow's together, which scale their flight, their turn and a
   * drawn rock's pull alike, so a rock's course is the same at any pace.
   */
  readonly pace: number;
  /**
   * How fast its rocks fly against their size's speed in `tuning.ts`, a
   * drawn rock's most speed with it: 1 but where the debug menu tunes it.
   */
  readonly rockSpeed: number;
}

/**
 * Describes what a rock's course is flown by, and all a trait's step rule
 * sees of the field: the ship a drawn rock drifts toward, the field's size,
 * its pace and its rocks' speed, none of which a step may change.
 */
export type CourseField = Readonly<
  Pick<RockField, "ship" | "torus" | "pace" | "rockSpeed">
>;

/**
 * Names how hard something hits a rock: a hit takes one of its hits off, as
 * a shot and a blast do; a blow that breaks takes all it has
 * left, as the Shield's does; and one that smashes breaks it as well, but
 * for nothing, letting no pickup go, as a comet's does.
 */
export type Blow = "hit" | "breaks" | "smashes";

/** A rock trait of each kind, by its kind. */
type TraitOf = { readonly [T in RockTrait as T["kind"]]: T };

/** Says what the rocks' rules do for one trait, at each moment a rock with it meets. */
interface TraitRule<T extends RockTrait> {
  /** Runs as the rock takes a hit and holds. */
  readonly held?: (field: RockField, rock: Rock, trait: T) => void;
  /** Runs as it breaks, before its pieces fly. */
  readonly broken?: (field: RockField, rock: Rock, trait: T) => void;
  /**
   * Runs at each step it flies, before it moves, acting on the rock alone,
   * as the placement flies a copy of it ahead by it too: it sees only the
   * course the rock flies by.
   */
  readonly step?: (field: CourseField, rock: Rock, trait: T) => void;
  /** Runs as a broken rock's beat is up, before its slot is freed. */
  readonly goesOff?: (field: RockField, rock: Rock, trait: T) => void;
}

/** A moment in play a trait's rule may run at with the rocks' field, every one but a step. */
type Moment = Exclude<keyof TraitRule<RockTrait>, "step">;

/** What each trait does, so a trait without its rule fails to compile. */
const TRAIT_RULES: {
  readonly [K in RockTraitKind]: TraitRule<TraitOf[K]>;
} = {
  blasts: {
    broken: (field, rock, { delayMs }) => {
      rock.goesOffAt = field.steps + stepsIn(delayMs);
    },
    goesOff: (field, rock, { reach }) => {
      goOff(field, rock, reach[rock.size] ?? 0);
    },
  },
  // Nothing of the rocks': the pickup it lets go is the pickups' to drop.
  gives: {},
  // Nothing of the rocks': the sparks it sheds are the sparks' to shed.
  sheds: {},
  drawn: {
    step: (field, rock, { pull }) => {
      pullTowardShip(field, rock, pull);
    },
  },
  rings: {
    held: (field, rock) => {
      field.events.addRock("rung", rock);
    },
  },
  chips: {
    held: (field, rock, chips) => {
      chipOff(field, rock, chips);
    },
  },
  vents: {
    held: (field, rock, { reach }) => {
      field.events.addRock("vented", rock, reach);
      hitWithin(field, rock.x, rock.y, reach, isBoulder);
    },
  },
};

/** Returns the field's rock slots, as many as its cap, each free. */
export function createRocks(cap: number): Rock[] {
  return Array.from({ length: cap }, (_, slot) => ({
    slot,
    live: false,
    kind: "stone",
    size: "small",
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    lastX: 0,
    lastY: 0,
    angle: 0,
    spin: 0,
    outline: 0,
    hits: 0,
    laidAt: 0,
    goesOffAt: 0,
    pass: "spent",
  }));
}

/** Returns how far from its middle a rock of a size is hit, a share of its radius. */
export function rockHitRadius(size: RockSize): number {
  return ROCK_RADIUS[size] * ROCK_HIT_SHARE;
}

/**
 * Lays a whole rock of a kind and size in the field's first free slot, at a
 * place, flying a heading at a speed drawn from its size's, times its
 * kind's and the field's rocks' speed, and returns it, or null when every
 * slot is taken.
 *
 * @throws {RangeError} When its kind doesn't come in the size.
 */
export function addRock(
  field: RockField,
  kind: RockKindId,
  size: RockSize,
  x: number,
  y: number,
  heading: number,
): Rock | null {
  const { hits, speed } = rockKind(kind);
  const whole = hits[size];
  if (whole === undefined) {
    throw new RangeError(`A ${kind} rock doesn't come ${size}.`);
  }
  const rock = field.rocks.find(isFree);
  if (rock === undefined) return null;
  const flies = drawIn(field, ROCK_SPEED[size]) * speed * field.rockSpeed;
  const spinsBack = nextDraw(field) < 0.5;
  rock.live = true;
  rock.kind = kind;
  rock.size = size;
  rock.x = x;
  rock.y = y;
  rock.vx = Math.cos(heading) * flies;
  rock.vy = Math.sin(heading) * flies;
  rock.lastX = x;
  rock.lastY = y;
  rock.angle = nextDraw(field) * TURN;
  rock.spin =
    (spinsBack ? -1 : 1) * drawIn(field, ROCK_SPIN) * RADIANS_PER_DEGREE;
  rock.outline = Math.floor(nextDraw(field) * ROCK_OUTLINES);
  rock.hits = whole;
  rock.laidAt = field.steps;
  rock.pass = "spent";
  return rock;
}

/**
 * Hits a whole rock once, as a shot, a blast, a comet or the Shield does,
 * and returns whether it broke; a rock not whole takes nothing.
 *
 * One broken leaves the field, scores and may let a pickup go unless it was
 * smashed, sheds its sparks only if it was hit, as one broken against the
 * ship or smashed sheds none, its traits run, and it splits into pieces of
 * the size after its own, pushed along the way the hit came: `alongX` and
 * `alongY`, of any length, or both 0 for no push. Its slot is free as it breaks, and one of its
 * pieces may lie there by the time this returns, so a caller takes what it
 * broke from before the hit, or from the break's event.
 */
export function hitRock(
  field: RockField,
  rock: Rock,
  alongX: number,
  alongY: number,
  blow: Blow = "hit",
): boolean {
  if (!rock.live) return false;
  rock.hits = blow === "hit" ? rock.hits - 1 : 0;
  if (rock.hits > 0) {
    field.events.addRock("hit", rock);
    runTraits("held", field, rock);
    return false;
  }
  rock.live = false;
  const times = blow === "smashes" ? 0 : multiplierOf(field.charge.level);
  field.events.addBreak(rock, times, alongX, alongY);
  if (blow !== "smashes") {
    scoreBreak(field, rock);
    dropFrom(field, rock);
  }
  if (blow === "hit") shedSparks(field, rock);
  runTraits("broken", field, rock);
  split(field, rock, alongX, alongY);
  return true;
}

/**
 * Flies each whole rock a step on, as {@link flyRock} does, each of a
 * wave's last few, once it has held more ({@link RockField.hadMore}), first
 * leaning toward the ship, a drawn rock's own pull on top.
 *
 * None leans until the wave's first {@link FAIR_COURSE_MS} are flown,
 * through which its rocks fly as they were laid, as its layout judged
 * their courses fair.
 */
export function stepRocks(field: RockField): void {
  const few = isLastFew(field);
  if (!few) field.hadMore = true;
  const leaning = few && field.hadMore && field.steps > stepsIn(FAIR_COURSE_MS);
  for (const rock of field.rocks) {
    if (!rock.live) continue;
    if (leaning) leanTowardShip(field, rock);
    flyRock(field, rock);
  }
}

/**
 * Flies a rock a step on at the field's pace, its traits' rules first, and
 * wraps it: as play does, and as the placement follows a course ahead.
 */
export function flyRock(field: CourseField, rock: Rock): void {
  const time = field.pace * STEP_S;
  runSteps(field, rock);
  rock.lastX = rock.x;
  rock.lastY = rock.y;
  rock.x = wrap(rock.x + rock.vx * time, field.torus.width);
  rock.y = wrap(rock.y + rock.vy * time, field.torus.height);
  rock.angle = wrap(rock.angle + rock.spin * time, TURN);
}

/**
 * Sets off each broken rock whose beat is up, then frees their slots, so
 * each blast going off with others holds its slot through theirs.
 *
 * Call it first in a step, once the step is counted: a blast reaches only
 * rocks laid before its step, so pieces a shot's hit laid earlier in the
 * step would be out of its reach.
 */
export function setOffBlasts(field: RockField): void {
  for (const rock of field.rocks) {
    if (isDue(field, rock)) runTraits("goesOff", field, rock);
  }
  for (const rock of field.rocks) {
    if (isDue(field, rock)) rock.goesOffAt = 0;
  }
}

/** Returns whether a broken rock that blasts is due to go off. */
function isDue(field: RockField, rock: Readonly<Rock>): boolean {
  return rock.goesOffAt !== 0 && rock.goesOffAt <= field.steps;
}

/**
 * Sets how fast a field's rocks fly against their size's speed, speeding or
 * slowing those in flight to it at once, as the debug menu tunes it.
 */
export function tuneRockSpeed(
  field: Pick<RockField, "rocks"> & { rockSpeed: number },
  rockSpeed: number,
): void {
  const change = rockSpeed / field.rockSpeed;
  for (const rock of field.rocks) {
    rock.vx *= change;
    rock.vy *= change;
  }
  field.rockSpeed = rockSpeed;
}

/** Returns how many rocks a field holds, whole or broken and waiting to go off. */
export function rocksLeft(field: Readonly<RockField>): number {
  let left = 0;
  for (const rock of field.rocks) if (!isFree(rock)) left += 1;
  return left;
}

/**
 * Returns whether a field's whole rocks are its wave's last few, as many as
 * its {@link RockField.lastFew} or fewer, no broken rock waiting to go off
 * among them.
 */
export function isLastFew(
  field: Readonly<Pick<RockField, "rocks" | "lastFew">>,
): boolean {
  let whole = 0;
  for (const rock of field.rocks) if (rock.live) whole += 1;
  return whole <= field.lastFew;
}

/** Returns whether a slot holds neither a whole rock nor a broken one waiting to go off. */
export function isFree(rock: Readonly<Rock>): boolean {
  return !rock.live && rock.goesOffAt === 0;
}

/**
 * Splits a broken rock into pieces of the size after its own, as many as
 * its kind says and the free slots hold, its own among them, so at the cap
 * it splits into fewer; each leaves from its place, turned off its travel
 * to one side, then the other, and pushed along the hit.
 */
function split(
  field: RockField,
  rock: Readonly<Rock>,
  alongX: number,
  alongY: number,
): void {
  const { splits } = rockKind(rock.kind);
  const size = sizeAfter(rock.size);
  if (splits === null || size === null) return;
  // The first piece may take the rock's own slot, so what the rest need of
  // it is kept first.
  const { x, y } = rock;
  const kind = kindOfPieces(field, rock.kind, splits.into);
  const travel = Math.atan2(rock.vy, rock.vx);
  const along = Math.hypot(alongX, alongY);
  const push = along > 0 ? PIECE_PUSH / along : 0;
  const firstSide = nextDraw(field) < 0.5 ? -1 : 1;
  for (let piece = 0; piece < splits.count; piece++) {
    const side = piece % 2 === 0 ? firstSide : -firstSide;
    const turn = side * drawIn(field, PIECE_TURN) * RADIANS_PER_DEGREE;
    const placed = addRock(field, kind, size, x, y, travel + turn);
    if (placed === null) return;
    placed.vx += alongX * push;
    placed.vy += alongY * push;
  }
}

/** Returns the kind a rock's pieces are, by what its kind splits into. */
function kindOfPieces(
  field: RockField,
  kind: RockKindId,
  into: PieceKind,
): RockKindId {
  switch (into) {
    case "self":
      return kind;
    case "stone":
      return "stone";
    case "iron":
      return "iron";
    case "wave":
      return field.waveKind;
  }
}

/**
 * Knocks a piece off a rock that holds a hit, if the hit is among the
 * first its trait says, ringing first where it rings: the piece is laid at
 * the rock's rim, flying out from its middle a way drawn within
 * {@link CHIP_SPREAD} of straight away from the ship, or any way with no
 * ship, and logged, by its kind and size, as shed.
 */
function chipOff(
  field: RockField,
  rock: Readonly<Rock>,
  { into, size, upTo, rings }: TraitOf["chips"],
): void {
  const taken = (rockKind(rock.kind).hits[rock.size] ?? 0) - rock.hits;
  if (taken > upTo) return;
  if (rings) field.events.addRock("rung", rock);
  const draw = nextDraw(field);
  const way = wayToShip(field, rock);
  const heading =
    way === null
      ? draw * TURN
      : Math.atan2(-way.y, -way.x) +
        (draw - 0.5) * CHIP_SPREAD * RADIANS_PER_DEGREE;
  const rim = ROCK_RADIUS[rock.size];
  const piece = addRock(
    field,
    kindOfPieces(field, rock.kind, into),
    size,
    wrap(rock.x + Math.cos(heading) * rim, field.torus.width),
    wrap(rock.y + Math.sin(heading) * rim, field.torus.height),
    heading,
  );
  if (piece !== null) field.events.addRock("shed", piece);
}

/** Returns whether a rock is a boulder, which a vented blast spares. */
function isBoulder(rock: Readonly<Rock>): boolean {
  return rock.size === "boulder";
}

/**
 * Hits every whole rock within a reach of a place, the reach touching the
 * rock's own, each pushed away from the place, as a blast does, but those
 * it spares.
 *
 * It reaches only rocks laid before the step under way, so it never hits
 * the pieces it breaks rocks into, and blasts going off in a step hit the
 * same rocks whatever their slots' order.
 */
export function hitWithin(
  field: RockField,
  x: number,
  y: number,
  reach: number,
  spares: (rock: Readonly<Rock>) => boolean = () => false,
): void {
  const { torus } = field;
  for (const other of field.rocks) {
    if (!other.live || other.laidAt === field.steps || spares(other)) continue;
    const within = reach + rockHitRadius(other.size);
    if (distanceSquared(torus, x, y, other.x, other.y) > within * within) {
      continue;
    }
    hitRock(
      field,
      other,
      across(x, other.x, torus.width),
      across(y, other.y, torus.height),
    );
  }
}

/** Sets a broken rock's blast off, which hits every whole rock within its reach. */
function goOff(field: RockField, rock: Readonly<Rock>, reach: number): void {
  field.events.addRock("blast", rock, reach);
  hitWithin(field, rock.x, rock.y, reach);
}

/**
 * Speeds a drawn rock toward the ship the shortest way, by its pull each
 * second at the field's pace, never past its size's most speed, times its
 * kind's and the field's rocks' speed; the cap never brakes a rock already
 * past that, as a pushed piece may be.
 */
function pullTowardShip(field: CourseField, rock: Rock, pull: number): void {
  const way = wayToShip(field, rock);
  if (way === null || way.length === 0) return;
  const most = Math.max(mostSpeedOf(field, rock), Math.hypot(rock.vx, rock.vy));
  const gain = pull * field.pace * STEP_S;
  rock.vx += (way.x / way.length) * gain;
  rock.vy += (way.y / way.length) * gain;
  const speed = Math.hypot(rock.vx, rock.vy);
  if (speed > most) {
    rock.vx *= most / speed;
    rock.vy *= most / speed;
  }
}

/**
 * Leans one of a wave's last few rocks toward the ship the shortest way,
 * from beyond {@link LAST_FEW_NEAR}: its velocity closes
 * {@link LAST_FEW_LEAN}'s share of the gap to its most speed straight at
 * the ship each second, at the field's pace, so its drift across the way
 * dies away and it comes in, never faster than its size flies.
 */
function leanTowardShip(field: CourseField, rock: Rock): void {
  const way = wayToShip(field, rock);
  if (way === null || way.length <= LAST_FEW_NEAR) return;
  const most = mostSpeedOf(field, rock);
  const closes = Math.min(1, LAST_FEW_LEAN * field.pace * STEP_S);
  rock.vx += ((way.x / way.length) * most - rock.vx) * closes;
  rock.vy += ((way.y / way.length) * most - rock.vy) * closes;
}

/** Returns the shortest way from a rock to the ship, across the wrap, or null with no ship on the field. */
function wayToShip(
  field: CourseField,
  rock: Readonly<Rock>,
): { readonly x: number; readonly y: number; readonly length: number } | null {
  const { ship, torus } = field;
  if (ship === null) return null;
  const x = across(rock.x, ship.x, torus.width);
  const y = across(rock.y, ship.y, torus.height);
  return { x, y, length: Math.hypot(x, y) };
}

/** Returns the most speed a rock flies at: its size's, times its kind's and the field's rocks' speed. */
function mostSpeedOf(field: CourseField, rock: Readonly<Rock>): number {
  return (
    ROCK_SPEED[rock.size].most * rockKind(rock.kind).speed * field.rockSpeed
  );
}

/** Runs the rules of a rock's traits for a moment in play. */
function runTraits(moment: Moment, field: RockField, rock: Rock): void {
  for (const trait of rockKind(rock.kind).traits) {
    runRule(moment, field, rock, trait.kind, trait);
  }
}

/** Runs one trait's rule for a moment in play, if it has one. */
function runRule<K extends RockTraitKind>(
  moment: Moment,
  field: RockField,
  rock: Rock,
  kind: K,
  trait: TraitOf[K],
): void {
  TRAIT_RULES[kind][moment]?.(field, rock, trait);
}

/** Runs the step rules of a rock's traits, as it flies a step. */
function runSteps(field: CourseField, rock: Rock): void {
  for (const trait of rockKind(rock.kind).traits) {
    runStep(field, rock, trait.kind, trait);
  }
}

/** Runs one trait's step rule, if it has one. */
function runStep<K extends RockTraitKind>(
  field: CourseField,
  rock: Rock,
  kind: K,
  trait: TraitOf[K],
): void {
  TRAIT_RULES[kind].step?.(field, rock, trait);
}
