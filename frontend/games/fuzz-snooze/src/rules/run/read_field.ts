import { isCount, isFiniteNumber, isWhole } from "@fz/core/json";
import { isKeyOf, isOneOf } from "@fz/core/records";
import { FieldEventLog } from "../field/events";
import type { Field, Tally } from "../field/field";
import type { Moving } from "../field/moving";
import {
  NEAREST_WALL,
  RUG_HEIGHT,
  RUG_MIDDLE,
  SKY_HEIGHT,
  SKY_WIDTH,
} from "../field/sky";
import type { Flock, FlockPlace, Sleeper } from "../flock/flock";
import { SWAYS, type Sway } from "../flocks/flocks";
import { SLEEPER_KINDS, type SleeperKind } from "../flocks/kinds";
import type { Napper } from "../hazards/rug";
import type { Tumbler } from "../hazards/tumblers";
import type { Yawn } from "../hazards/yawns";
import { isSpeed, tuningAt } from "../speed";
import type { Tuning } from "../tuning";
import { STILL } from "../you/steer";
import type { Spark, You } from "../you/you";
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
  x: readAcross,
  y: readBetween(0, SKY_HEIGHT),
  fromX: readAcross,
  steps: readCount,
});

const readTumbler = recordReader<Tumbler>({
  ...LAST_PLACE,
  x: readClearOfWalls,
  y: readBetween(RUG_MIDDLE, SKY_HEIGHT),
  id: readFromOne,
  kind: readKind,
  fromX: readClearOfWalls,
  fromY: readBetween(RUG_MIDDLE, SKY_HEIGHT),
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

/**
 * Returns a field kept as `savedFieldOf()` keeps one, read back from JSON to
 * be played on, given the numbers for Normal, which its own are worked out
 * from at its speed.
 *
 * @param path Where it lies in what was kept, such as `game.field`.
 * @throws Error naming the first part that can't be trusted, by its path.
 */
export function readField(value: unknown, normal: Tuning, path: string): Field {
  const kept = readKept(value, path);
  return {
    ...kept,
    tuning: tuningAt(kept.speed, normal),
    steer: { ...STILL },
    joltAsked: false,
    events: new FieldEventLog(),
  };
}
