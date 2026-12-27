import { nextDraw } from "@fz/core/random";
import { sineOf } from "../exact";
import type { Field } from "../field/field";
import { type Moving, standingAt } from "../field/moving";
import { takeOut } from "../field/take_out";
import { mostYawnsAt, waitShareAt, yawnSpeedAt } from "../field/waves";
import type { Flock, Sleeper } from "../flock/flock";
import { STEP_S, stepsIn } from "../stepper";
import type { Tuning } from "../tuning";
import { turnDrowsy } from "../you/drowsiness";

/**
 * Describes a yawn drifting down, swaying about where it set out.
 *
 * It drifts in the step it sets out in too, its last place then where it set
 * out.
 */
export interface Yawn extends Moving {
  /** Where it set out across, in widths, which it sways about. */
  readonly fromX: number;
  /** How many steps it has drifted, which its sway is told by. */
  steps: number;
}

/** Returns how many steps a yawner stretches for before its yawn goes, at the pace. */
export function yawnTellSteps({ yawnTellMs, pace }: Tuning): number {
  return stepsIn(yawnTellMs / pace);
}

/**
 * Counts each yawner of the flock a step on to its next yawn, which it
 * stretches before and then lets go.
 *
 * One that static is on its way to stays as it is.
 */
export function takeYawnersTurn(
  field: Field,
  flock: Flock,
  isDrowsy: boolean,
): void {
  const tellSteps = yawnTellSteps(field.tuning);
  for (const sleeper of flock.sleepers) {
    if (sleeper.kind !== "yawner" || sleeper.staticIn >= 0) continue;
    sleeper.yawnIn -= 1;
    if (!sleeper.stretching && sleeper.yawnIn <= tellSteps) {
      // A stretch is a promise, so one starts only where its yawn may go.
      if (isDrowsy || !hasRoomForYawn(field, flock)) {
        sleeper.yawnIn = drawYawnWait(field);
      } else {
        sleeper.stretching = true;
      }
    }
    if (sleeper.stretching && sleeper.yawnIn <= 0) {
      sleeper.stretching = false;
      sleeper.yawnIn = drawYawnWait(field);
      sendYawn(field, sleeper);
    }
  }
}

/** Has each yawn drift down by a step, swaying, and takes out one that reaches you, which may turn you drowsy, or that has sunk past you. */
export function driftYawns(field: Field): void {
  const { yawns, you, wave, tuning } = field;
  const drift = yawnSpeedAt(wave, tuning) * STEP_S;
  const swaySteps = stepsIn(tuning.yawnSwayMs);
  for (const yawn of [...yawns]) {
    yawn.steps += 1;
    yawn.y -= drift;
    yawn.x = yawn.fromX + tuning.yawnSway * sineOf(yawn.steps / swaySteps);
    const isLow = yawn.y < tuning.yawnReachY;
    if (yawn.y < tuning.yawnGoneY) {
      takeOut(yawns, yawn);
    } else if (isLow && Math.abs(yawn.x - you.x) < tuning.yawnReach) {
      takeOut(yawns, yawn);
      turnDrowsy(field, "yawn");
    }
  }
}

/** Returns whether one more yawn may be promised, with those in the air and those promised already. */
function hasRoomForYawn({ yawns, wave, tuning }: Field, flock: Flock): boolean {
  const promised = flock.sleepers.filter(({ stretching }) => stretching).length;
  return yawns.length + promised < mostYawnsAt(wave, tuning);
}

/** Draws how many steps a yawner waits for its next yawn. */
function drawYawnWait(field: Field): number {
  const { yawnLeastMs, yawnMostMs, yawnFromWave, pace } = field.tuning;
  const waitMs = yawnLeastMs + nextDraw(field) * (yawnMostMs - yawnLeastMs);
  const share = waitShareAt(field.wave, yawnFromWave, field.tuning);
  return stepsIn(waitMs * (share / pace));
}

/** Sends a yawner's yawn out from just under it. */
function sendYawn(field: Field, yawner: Readonly<Sleeper>): void {
  const { x, y, kind } = yawner;
  const from = standingAt({ x, y: y - field.tuning.yawnStartsBelow });
  field.yawns.push({ ...from, fromX: x, steps: 0 });
  field.events.addSleeper("yawn", yawner, kind);
}
