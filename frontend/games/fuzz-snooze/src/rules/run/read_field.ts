import { isCount, isFiniteNumber, isWhole, untrustedPart } from "@fz/core/json";
import { isKeyOf, isOneOf, pick } from "@fz/core/records";
import { FieldEventLog } from "../field/events";
import type { Field, Tally } from "../field/field";
import type { Moving } from "../field/moving";
import { NEAREST_WALL, RUG_HEIGHT, RUG_MIDDLE, SKY_WIDTH } from "../field/sky";
import type { Flock, FlockPlace, Sleeper } from "../flock/flock";
import { placeSleepers } from "../flock/motion";
import {
  type FlockPlan,
  SWAYS,
  type Sway,
  flockOfWave,
} from "../flocks/flocks";
import { SLEEPER_KINDS, type SleeperKind } from "../flocks/kinds";
import type { Napper } from "../hazards/rug";
import type { Tumbler } from "../hazards/tumblers";
import type { Yawn } from "../hazards/yawns";
import { isSpeed, tuningAt } from "../speed";
import { stepsIn } from "../stepper";
import type { Tuning } from "../tuning";
import { fullStatic } from "../you/static";
import { STILL } from "../you/steer";
import type { Spark, You } from "../you/you";
import { misfitIn } from "./misfit";
import {
  type Reader,
  type Readers,
  listReader,
  nullOr,
  readerBy,
  recordReader,
} from "./readers";
import type { SavedField } from "./saved_field";

const readNumber = readerBy(isFiniteNumber);
const readWhole = readerBy(isWhole);
const readCount = readerBy(isCount);
const readFromOne = readerBy(
  (value): value is number => isCount(value) && value > 0,
);
const readYesOrNo = readerBy(
  (value): value is boolean => typeof value === "boolean",
);
const readKind = readerBy((value): value is SleeperKind =>
  isOneOf(value, SLEEPER_KINDS),
);

/** Returns a reader of a number from a least to a most, both among them. */
function readBetween(least: number, most: number): Reader<number> {
  return readerBy(
    (value): value is number =>
      isFiniteNumber(value) && value >= least && value <= most,
  );
}

/** Reads where across the sky a fuzzball's middle may be, clear of the walls. */
const readClearOfWalls = readBetween(NEAREST_WALL, SKY_WIDTH - NEAREST_WALL);

/** Reads where across the sky something may be. */
const readAcross = readBetween(0, SKY_WIDTH);

/** Reads how high a sleeper may fall from, or be as it falls: over the sky's top too, as in a tuned game. */
const readOverRug = readBetween(RUG_MIDDLE, Infinity);

/** Reads a thing's last place, which only says where it is drawn from, so any number will do. */
const LAST_PLACE: Readers<Pick<Moving, "lastX" | "lastY">> = {
  lastX: readNumber,
  lastY: readNumber,
};

const readYou = recordReader<You>({
  x: readClearOfWalls,
  lastX: readClearOfWalls,
  drowsy: readCount,
  wide: readCount,
  static: readCount,
  sparkIn: readCount,
  pushing: readerBy((value) => isOneOf(value, [-1, 0, 1] as const)),
});

const readSleeper = recordReader<Sleeper>({
  ...LAST_PLACE,
  // Its flock puts it in its place again, once the whole is read.
  x: readClearOfWalls,
  y: readNumber,
  id: readFromOne,
  kind: readKind,
  column: readCount,
  row: readCount,
  sparks: readFromOne,
  stirring: readYesOrNo,
  yawnIn: readCount,
  stretching: readYesOrNo,
  rocking: readerBy((value): value is number => value === -1 || isCount(value)),
  // One that comes to 0 wakes the sleeper in the same step.
  staticIn: readerBy(
    (value): value is number => value === -1 || (isCount(value) && value > 0),
  ),
  staticFrom: nullOr(
    recordReader<FlockPlace>({ column: readCount, row: readCount }),
  ),
});

const readFlock = recordReader<Flock>({
  name: readerBy((value): value is string => typeof value === "string"),
  sway: readerBy((value): value is Sway => isKeyOf(value, SWAYS)),
  swayWidth: readNumber,
  swaySteps: readFromOne,
  columns: readFromOne,
  y: readNumber,
  steps: readCount,
  coming: readYesOrNo,
  low: readYesOrNo,
  sinkSpeed: readerBy(
    (value): value is number => isFiniteNumber(value) && value > 0,
  ),
  tumbleIn: readWhole,
  lastIn: readWhole,
  sleepers: listReader(readSleeper),
});

const readSpark = recordReader<Spark>({
  ...LAST_PLACE,
  x: readClearOfWalls,
  y: readBetween(RUG_HEIGHT, Infinity),
});

const readYawn = recordReader<Yawn>({
  ...LAST_PLACE,
  // Tuned numbers may sway it past a wall, or send it down from over the
  // sky's top.
  x: readNumber,
  y: readBetween(0, Infinity),
  fromX: readAcross,
  steps: readCount,
});

const readTumbler = recordReader<Tumbler>({
  ...LAST_PLACE,
  x: readClearOfWalls,
  y: readOverRug,
  id: readFromOne,
  kind: readKind,
  fromX: readClearOfWalls,
  fromY: readOverRug,
  toX: readClearOfWalls,
  fallSteps: readFromOne,
  steps: readCount,
  side: readerBy((value) => isOneOf(value, [-1, 1] as const)),
});

const readNapper = recordReader<Napper>({
  id: readFromOne,
  kind: readKind,
  x: readClearOfWalls,
  pushed: readCount,
});

const readTally = recordReader<Tally>({
  drowsy: readCount,
  jolts: readCount,
  joltWakes: readCount,
  landed: readCount,
  pushed: readCount,
  woken: readCount,
  sparks: readCount,
  met: readCount,
  slid: readBetween(0, Infinity),
});

/** Reads the parts of a field that are kept, each on its own. */
const readKept = recordReader<Pick<Field, keyof SavedField>>({
  seed: readWhole,
  draws: readCount,
  speed: readerBy(isSpeed),
  nextId: readFromOne,
  steps: readCount,
  waiting: readYesOrNo,
  over: readYesOrNo,
  wave: readFromOne,
  score: readCount,
  you: readYou,
  flock: nullOr(readFlock),
  gap: readCount,
  sparks: listReader(readSpark),
  yawns: listReader(readYawn),
  tumblers: listReader(readTumbler),
  rug: listReader(readNapper),
  tally: readTally,
});

/** What a flock takes from its wave's plan as it is read, whatever was kept. */
const OF_ITS_WAVE = [
  "name",
  "sway",
  "swayWidth",
] as const satisfies readonly (keyof Flock & keyof FlockPlan)[];

/**
 * Returns a field kept as `savedFieldOf()` keeps one, read back from JSON to
 * be played on, given the numbers for Normal, which its own are worked out
 * from at its speed.
 *
 * A game the debug menu tuned, or an earlier build kept, may hold a wait
 * longer than those numbers ever set, which is cut to the longest they do.
 * How fast its flock sways and sinks, and how long a tumbler's fall takes,
 * stay as they were set. What its flock is called, and how it sways, are its
 * wave's in this build.
 *
 * @param path Where it lies in what was kept, such as `game.field`.
 * @throws Error naming the first part that can't be trusted, by its path:
 *   one that is no such part, or one no game comes to beside the rest.
 */
export function readField(value: unknown, normal: Tuning, path: string): Field {
  const kept = readKept(value, path);
  const { flock, wave } = kept;
  const field: Field = {
    ...kept,
    flock: flock && { ...flock, ...pick(flockOfWave(wave), OF_ITS_WAVE) },
    tuning: tuningAt(kept.speed, normal),
    steer: { ...STILL },
    sparksAsked: false,
    joltAsked: false,
    events: new FieldEventLog(),
  };
  const misfit = misfitIn(field);
  if (misfit !== null) throw untrustedPart(`${path}.${misfit}`);
  cutToTuning(field);
  return field;
}

/** Cuts what a field's numbers bound to the most they come to: your static, each time it counts down, and the height its flock is at. */
function cutToTuning(field: Field): void {
  const { you, flock, tuning } = field;
  you.static = Math.min(you.static, fullStatic(tuning));
  you.drowsy = Math.min(you.drowsy, stepsIn(tuning.drowsyMs));
  you.wide = Math.min(you.wide, stepsIn(tuning.wideMs));
  you.sparkIn = Math.min(you.sparkIn, stepsIn(tuning.sparkEveryMs));
  field.gap = Math.min(field.gap, stepsIn(tuning.waveGapMs));
  if (flock !== null) cutFlock(flock, tuning);
}

/** Cuts what the numbers bound of a flock to the most they come to, and puts its sleepers in their places. */
function cutFlock(flock: Flock, tuning: Tuning): void {
  const { sleepers } = flock;
  const { pace, firstYawnMs, yawnMostMs } = tuning;
  const mostTumbleIn = stepsIn(tuning.tumbleEveryMs / pace);
  const mostLastIn = stepsIn(tuning.lastGapMs / pace);
  const mostYawnIn = stepsIn((firstYawnMs + yawnMostMs) / pace);
  // It reaches each it is on its way to in turn, so those it has reached,
  // who are gone, take their steps off the wait of the rest.
  const mostStaticIn = 1 + sleepers.length * stepsIn(tuning.joltStepMs);
  flock.y = Math.min(flock.y, tuning.enterY);
  flock.tumbleIn = Math.min(flock.tumbleIn, mostTumbleIn);
  flock.lastIn = Math.min(flock.lastIn, mostLastIn);
  for (const sleeper of sleepers) {
    sleeper.yawnIn = Math.min(sleeper.yawnIn, mostYawnIn);
    sleeper.staticIn = Math.min(sleeper.staticIn, mostStaticIn);
  }
  placeSleepers(flock);
}
