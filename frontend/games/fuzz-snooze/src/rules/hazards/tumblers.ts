import { clamp } from "@fz/core/math";
import { nextDraw } from "@fz/core/random";
import { sineOf } from "../exact";
import type { Field } from "../field/field";
import type { Moving } from "../field/moving";
import { NEAREST_WALL, RUG_MIDDLE, SKY_WIDTH } from "../field/sky";
import { takeOut } from "../field/take_out";
import { tumbleSpeedAt, tumbleWaitAt } from "../field/waves";
import type { Flock, Sleeper } from "../flock/flock";
import type { SleeperKind } from "../flocks/kinds";
import { stepsIn } from "../stepper";
import type { Tuning } from "../tuning";
import { landOnRug } from "./rug";

/**
 * Describes a sleeper that has rolled out of the flock and falls to the rug,
 * along a way settled as it rolled out.
 *
 * It falls in the step it rolls out in too, its last place then the one it
 * had in the flock before that step, so it is drawn on without a jump.
 */
export interface Tumbler extends Moving {
  /** The id it had as a sleeper of the flock. */
  readonly id: number;
  /** Its kind, which is any of them, as a flock's last few all roll out. */
  readonly kind: SleeperKind;
  /** Where it left the flock across, in widths. */
  readonly fromX: number;
  /** The height it left the flock at. */
  readonly fromY: number;
  /** Where on the rug it comes down, in widths, which is where you were as it rolled out. */
  readonly toX: number;
  /** How many steps its fall takes, a whole number from 1, set as it rolls out from its height, its wave and the pace. */
  readonly fallSteps: number;
  /** How many steps it has fallen, up to {@link fallSteps}. */
  steps: number;
  /** The side its fall swings to: left (-1) or right (1). */
  readonly side: -1 | 1;
}

/** Returns how many steps a sleeper rocks for before it rolls out, at the pace. */
export function tumbleTellSteps({ tumbleTellMs, pace }: Tuning): number {
  return stepsIn(tumbleTellMs / pace);
}

/** Counts the flock a step on to its next tumbler, and has one of those it has left start to rock as the time comes. */
export function takeTumblersTurn(field: Field, flock: Flock): void {
  const { wave, tuning } = field;
  flock.tumbleIn -= 1;
  const tumblers = flock.sleepers.filter(({ kind }) => kind === "tumbler");
  if (flock.tumbleIn > 0 || tumblers.length === 0) return;
  flock.tumbleIn = stepsIn(tumbleWaitAt(wave, tuning) / tuning.pace);
  const still = tumblers.filter(
    ({ rocking, staticIn }) => rocking < 0 && staticIn < 0,
  );
  const next = still[Math.floor(nextDraw(field) * still.length)];
  if (next !== undefined) startRocking(field, next);
}

/**
 * Counts a flock that is down to its last few a step on to the next of them,
 * and has it start to rock, whatever its kind, as the time comes.
 *
 * It waits for as long as static is on its way to any of them.
 */
export function takeLastFewsTurn(field: Field, flock: Flock): void {
  const { lastFew, lastGapMs, pace } = field.tuning;
  const { sleepers } = flock;
  if (sleepers.length > lastFew) return;
  if (sleepers.some(({ staticIn }) => staticIn >= 0)) return;
  flock.lastIn -= 1;
  const next = sleepers.find(({ rocking }) => rocking < 0);
  if (next === undefined || flock.lastIn > 0) return;
  flock.lastIn = stepsIn(lastGapMs / pace);
  startRocking(field, next);
}

/** Has each sleeper that rocks do so for a step more, and roll out once it has rocked for long enough, but for one that static is on its way to. */
export function rockSleepers(field: Field, flock: Flock): void {
  const tellSteps = tumbleTellSteps(field.tuning);
  for (const sleeper of [...flock.sleepers]) {
    if (sleeper.rocking < 0 || sleeper.staticIn >= 0) continue;
    sleeper.rocking += 1;
    if (sleeper.rocking >= tellSteps) rollOut(field, flock, sleeper);
  }
}

/** Has each tumbler fall by a step, easing over to where it comes down with a swing to its side, and lie down on the rug as it lands. */
export function dropTumblers(field: Field): void {
  const { tumblers, tuning } = field;
  for (const tumbler of [...tumblers]) {
    tumbler.steps += 1;
    const { fromX, fromY, toX, side, steps, fallSteps } = tumbler;
    const fallen = Math.min(1, steps / fallSteps);
    const eased = fallen * fallen * (3 - 2 * fallen);
    const swing = side * tuning.tumbleSwing * sineOf(fallen / 2);
    const across = fromX + (toX - fromX) * eased + swing;
    tumbler.x = clamp(across, NEAREST_WALL, SKY_WIDTH - NEAREST_WALL);
    tumbler.y = fromY + (RUG_MIDDLE - fromY) * fallen;
    if (fallen < 1) continue;
    takeOut(tumblers, tumbler);
    landOnRug(field, tumbler);
  }
}

/** Has a sleeper of the flock start to rock. */
function startRocking(field: Field, sleeper: Sleeper): void {
  sleeper.rocking = 0;
  field.events.addSleeper("rock", sleeper, sleeper.kind);
}

/** Has a sleeper roll out of the flock, to fall to where you are now. */
function rollOut(field: Field, flock: Flock, sleeper: Sleeper): void {
  const { you, wave, tuning } = field;
  const { id, kind, x, y, lastX, lastY } = sleeper;
  takeOut(flock.sleepers, sleeper);
  const fallMs = ((y - RUG_MIDDLE) / tumbleSpeedAt(wave, tuning)) * 1000;
  field.tumblers.push({
    id,
    kind,
    x,
    y,
    lastX,
    lastY,
    fromX: x,
    fromY: y,
    toX: you.x,
    fallSteps: stepsIn(fallMs),
    steps: 0,
    side: nextDraw(field) < 0.5 ? -1 : 1,
  });
  field.events.addSleeper("roll", sleeper, kind);
}
