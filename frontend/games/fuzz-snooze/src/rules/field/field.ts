import type { EventLogView } from "@fz/core/event_log";
import { isOneOf, keysOf } from "@fz/core/records";
import type { Flock, Sleeper } from "../flock/flock";
import { type FlockPlan, LETTERS, flockOfWave } from "../flocks/flocks";
import { KINDS } from "../flocks/kinds";
import type { Napper } from "../hazards/rug";
import type { Tumbler } from "../hazards/tumblers";
import type { Yawn } from "../hazards/yawns";
import { type Speed, tuningAt } from "../speed";
import { stepsIn } from "../stepper";
import type { Tuning } from "../tuning";
import {
  type MutableSteer,
  STILL,
  type Steer,
  asksForSomething,
} from "../you/steer";
import type { Spark, You } from "../you/you";
import { type FieldEvent, FieldEventLog } from "./events";
import { settle } from "./moving";
import { SKY_WIDTH } from "./sky";

/**
 * Counts what has happened since the game began, each a whole number but
 * how far you slid.
 */
export interface Tally {
  /** How often you turned drowsy. */
  drowsy: number;
  /** How many jolts you fired. */
  jolts: number;
  /** How many a jolt woke: of the flock, of the tumblers and on the rug. */
  joltWakes: number;
  /** How many tumblers came to rest on the rug. */
  landed: number;
  /** How many nappers you woke by pushing them. */
  pushed: number;
  /** How many woke for points, by a spark, a jolt or a push. */
  woken: number;
  /** How many sparks you sent up. */
  sparks: number;
  /** How many of those reached a sleeper of the flock or a tumbler. */
  met: number;
  /** How far you have slid, both ways added up, in widths. */
  slid: number;
}

/**
 * Describes a game in play, which each step changes in place: the rules
 * alone write it, but for {@link Field.tuning}, which the debug menu does.
 *
 * A saved game keeps all of it but `events`, `steer` and `joltAsked`, which
 * start again empty, and `tuning`, which is worked out again from `speed`.
 */
export interface Field {
  /** What everything random is drawn from, a whole number: the same seed, steered alike, plays the same. */
  readonly seed: number;
  /** How many numbers it has drawn, a whole number, one more before each draw, which with the seed gives the number. */
  draws: number;
  /** The speed it is played at, from its start to its end. */
  readonly speed: Speed;
  /** The numbers it plays by, its speed's pace among them, which each step reads as it begins. */
  tuning: Tuning;
  /** The last frame's steering, which each step until the next frame follows, but for its `jolt`, which {@link joltAsked} keeps. */
  readonly steer: MutableSteer;
  /** Whether a jolt was asked for that no step has taken yet: set by {@link steerField}, and cleared by the step that takes it, whether or not it fires, and by {@link holdField}. */
  joltAsked: boolean;
  /** The id the next sleeper to come takes, a whole number from 1. */
  nextId: number;
  /** How many steps it has taken since the game began, a whole number, none of them while it waited. */
  steps: number;
  /** Whether it holds still until the player asks for something: from its start, and from each {@link holdField}, to the first {@link steerField} that does. */
  waiting: boolean;
  /** Whether the flock has landed, which ends the game: a step after it moves nothing and counts nothing. */
  over: boolean;
  /** The wave in play, or the one just cleared, a whole number from 1. */
  wave: number;
  /** The points scored since the game began, a whole number. */
  score: number;
  readonly you: You;
  /** The wave's flock, which is kept, with no one in it, until its last tumbler is gone too, and is null from then to the next wave. */
  flock: Flock | null;
  /** The steps until the next flock comes, while there is none, or 0. */
  gap: number;
  /** Your sparks in the air, the first sent up first. */
  readonly sparks: Spark[];
  /** The yawns in the air, the first to set out first. */
  readonly yawns: Yawn[];
  /** The sleepers falling, the first to roll out first. */
  readonly tumblers: Tumbler[];
  /** The sleepers on the rug, the first to land first. */
  readonly rug: Napper[];
  readonly tally: Tally;
  /** What has happened, each event numbered, for its readers to read on from the last they saw. */
  readonly events: FieldEventLog;
}

/** Describes a flock as its readers see it. */
export interface FlockView extends Readonly<Omit<Flock, "sleepers">> {
  readonly sleepers: readonly Readonly<Sleeper>[];
}

/** Describes the field as the view, the scene and the shell see it, which none of them changes: the rules' {@link Field} is one. */
export interface FieldView extends Readonly<
  Omit<
    Field,
    | "steer"
    | "joltAsked"
    | "you"
    | "flock"
    | "sparks"
    | "yawns"
    | "tumblers"
    | "rug"
    | "tally"
    | "events"
  >
> {
  readonly you: Readonly<You>;
  readonly flock: FlockView | null;
  readonly sparks: readonly Readonly<Spark>[];
  readonly yawns: readonly Readonly<Yawn>[];
  readonly tumblers: readonly Readonly<Tumbler>[];
  readonly rug: readonly Readonly<Napper>[];
  readonly tally: Readonly<Tally>;
  readonly events: EventLogView<FieldEvent>;
}

/**
 * Returns the field of a new game from a seed, played at a speed by the
 * numbers handed in for Normal: you in the middle of the rug, the first
 * wave's flock on its way in, its `wave` event logged, and all of it waiting
 * for the player.
 *
 * Stand-in: the flock stands where it would start to sink, and no event is
 * logged.
 */
export function layOut(seed: number, speed: Speed, normal: Tuning): Field {
  const tuning = tuningAt(speed, normal);
  const flock = standingFlock(flockOfWave(1), tuning);
  return {
    seed,
    draws: 0,
    speed,
    tuning,
    steer: { ...STILL },
    joltAsked: false,
    nextId: flock.sleepers.length + 1,
    steps: 0,
    waiting: true,
    over: false,
    wave: 1,
    score: 0,
    you: {
      x: SKY_WIDTH / 2,
      lastX: SKY_WIDTH / 2,
      drowsy: 0,
      wide: 0,
      static: 0,
      sparkIn: 0,
      pushing: 0,
    },
    flock,
    gap: 0,
    sparks: [],
    yawns: [],
    tumblers: [],
    rug: [],
    tally: {
      drowsy: 0,
      jolts: 0,
      joltWakes: 0,
      landed: 0,
      pushed: 0,
      woken: 0,
      sparks: 0,
      met: 0,
      slid: 0,
    },
    events: new FieldEventLog(),
  };
}

/**
 * Takes a frame's steering in, which each step until the next frame follows.
 *
 * A jolt pressed is kept for the next step, so a frame of no step doesn't
 * lose it. Steering that asks for anything ends the field's wait.
 */
export function steerField(field: Field, steer: Readonly<Steer>): void {
  Object.assign(field.steer, steer);
  if (steer.jolt) field.joltAsked = true;
  if (asksForSomething(steer)) field.waiting = false;
}

/**
 * Moves the field on by a step, unless it waits, or is over, when it only
 * leaves nothing between any thing's last place and its place.
 *
 * Each thing's last place becomes its place, and then in turn: you slide,
 * build static, push, jolt and send up a spark; the flock sways and sinks;
 * static runs on through it; its yawners yawn; its tumblers rock and roll
 * out; it lands; its wave is cleared, or the next one comes; tumblers fall;
 * yawns drift; and sparks climb. The order settles what a step comes to, so
 * a game played again plays the same.
 *
 * Stand-in: nothing moves, and the step is only counted.
 */
export function stepField(field: Field): void {
  if (field.waiting) return;
  settleAll(field);
  if (field.over) return;
  field.steps += 1;
  field.joltAsked = false;
}

/**
 * Holds the field still until the player asks for something, as it goes on
 * after a pause or is taken up: each thing's last place becomes its place,
 * so nothing is drawn on its way, and a jolt asked for before no longer
 * counts.
 *
 * Any steering that asks for something ends the wait, so whoever reads the
 * keys and the fingers hands on nothing for one already down until it is let
 * go and pressed again.
 */
export function holdField(field: Field): void {
  field.waiting = true;
  field.joltAsked = false;
  settleAll(field);
}

/** Has each thing's last place be its place now, as a step begins and as nothing is to be drawn on its way. */
function settleAll(field: Field): void {
  field.you.lastX = field.you.x;
  field.flock?.sleepers.forEach(settle);
  field.sparks.forEach(settle);
  field.yawns.forEach(settle);
  field.tumblers.forEach(settle);
}

/** Returns a flock as its plan writes it, standing where it would start to sink. */
function standingFlock(plan: FlockPlan, tuning: Tuning): Flock {
  const columns = plan.rows[0]?.length ?? 0;
  const sleepers: Sleeper[] = [];
  plan.rows.forEach((letters, fromTop) => {
    const row = plan.rows.length - 1 - fromTop;
    Array.from(letters).forEach((letter, column) => {
      if (!isOneOf(letter, keysOf(LETTERS))) return;
      const kind = LETTERS[letter];
      const x = SKY_WIDTH / 2 + column - (columns - 1) / 2;
      const y = tuning.startY + row;
      sleepers.push({
        id: sleepers.length + 1,
        column,
        row,
        kind,
        sparks: KINDS[kind].sparks,
        stirring: false,
        yawnIn: stepsIn(tuning.firstYawnMs),
        stretching: false,
        rocking: -1,
        staticIn: -1,
        staticFrom: null,
        x,
        y,
        lastX: x,
        lastY: y,
      });
    });
  });
  return {
    name: plan.name,
    sway: plan.sway,
    swayWidth: plan.swayWidth,
    swaySteps: stepsIn(plan.swayMs),
    columns,
    y: tuning.startY,
    steps: 0,
    coming: false,
    low: false,
    sinkSpeed: 0,
    tumbleIn: 0,
    lastIn: 0,
    sleepers,
  };
}
