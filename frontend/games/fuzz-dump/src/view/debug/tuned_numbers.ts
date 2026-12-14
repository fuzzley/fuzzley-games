// The numbers the debug menu tunes (C9), one flat record of them, as
// `createTuning()` holds them, and the records the game reads, made from
// it: the clock's (`PINNED_TIMING`), the view's feel (`PINNED_FEEL`), a
// finger's (`TOUCH_FEEL`) and the fuzzballs' life (`PINNED_LIFE_FEEL`).
// Where a record holds a table or a record of numbers, the flat record
// holds the numbers it is made by.

import type { BlinkTiming } from "@fz/core/motion";
import { keysOf, pick } from "@fz/core/records";
import { PINNED_TIMING, type Timing } from "../../rules/timing";
import { TOUCH_FEEL, type TouchFeel } from "../input/touch";
import { type LifeFeel, PINNED_LIFE_FEEL } from "../life/life_feel";
import { type Feel, PINNED_FEEL } from "../timeline/feel";

/**
 * Describes the clock's numbers as the debug menu tunes them: each of
 * `Timing`'s, but the most steps a frame takes, which is no feel, and the
 * two tables, tuned as the powers they are worked out by.
 */
export interface TimingTuning extends Omit<
  Timing,
  "maxStepsPerFrame" | "fallMsByLevel" | "groupFallMsByRows"
> {
  /** How long the clump takes to fall a row by itself at level 1. */
  readonly fallFirstMs: number;
  /** The share of the level before's time that a row's fall takes at each level. */
  readonly fallEachLevel: number;
  /** How long a group takes to fall, with no row: what the rows' time adds to. */
  readonly groupFallBaseMs: number;
  /** How long a group's fall of a row takes, before the power. */
  readonly groupFallPerRowMs: number;
  /** The power of the rows a group falls, which slows a long fall less than a short one. */
  readonly groupFallPower: number;
}

/**
 * Describes the view's feel as the debug menu tunes it: each of `Feel`'s
 * numbers, the blink's among them, and the board's shake for 3 and 4 rows
 * at once, as fewer rows shake it none.
 */
export interface FeelTuning
  extends Omit<Feel, "blink" | "rowShakeCssPx">, BlinkTiming {
  readonly rowShake3CssPx: number;
  readonly rowShake4CssPx: number;
}

/** Describes every number the debug menu tunes, each by a name of its own. */
export type TunedNumbers = TimingTuning & FeelTuning & TouchFeel & LifeFeel;

/** How many levels' fall times the clock's table holds, as the pinned one does. */
const FALL_LEVELS = PINNED_TIMING.fallMsByLevel.length;

/** How many rows' fall times the groups' table holds, as the pinned one does. */
const FALL_ROWS = PINNED_TIMING.groupFallMsByRows.length;

/**
 * The clock's numbers as the design works them out: a row's fall time by
 * level, `1000 × 0.84^(level - 1)`, and a group's by rows fallen,
 * `70 + 55 × rows^0.7`, which make the pinned tables.
 */
export const TIMING_DESIGN: TimingTuning = timingTuningOf(PINNED_TIMING, {
  fallFirstMs: 1000,
  fallEachLevel: 0.84,
  groupFallBaseMs: 70,
  groupFallPerRowMs: 55,
  groupFallPower: 0.7,
});

/** The view's feel as the debug menu tunes it, at the pinned numbers. */
export const FEEL_DESIGN: FeelTuning = feelTuningOf(PINNED_FEEL);

/** Every number the debug menu tunes, at the pinned numbers, group by group: the clock's, the feel's, a finger's and the life's. */
export const TUNED_DESIGN: TunedNumbers = {
  ...TIMING_DESIGN,
  ...FEEL_DESIGN,
  ...TOUCH_FEEL,
  ...PINNED_LIFE_FEEL,
};

/**
 * Returns the clock's numbers as tuned: each the debug menu tunes, the
 * tables worked out from their powers and rounded, as the rules keep to
 * whole steps, and the most steps a frame takes as pinned.
 */
export function timingOf(tuned: TimingTuning): Timing {
  const {
    fallFirstMs,
    fallEachLevel,
    groupFallBaseMs,
    groupFallPerRowMs,
    groupFallPower,
    ...numbers
  } = pick(tuned, keysOf(TIMING_DESIGN));
  return {
    ...numbers,
    maxStepsPerFrame: PINNED_TIMING.maxStepsPerFrame,
    fallMsByLevel: Array.from({ length: FALL_LEVELS }, (_, level) =>
      Math.round(fallFirstMs * fallEachLevel ** level),
    ),
    groupFallMsByRows: Array.from({ length: FALL_ROWS }, (_, index) =>
      Math.round(
        groupFallBaseMs + groupFallPerRowMs * (index + 1) ** groupFallPower,
      ),
    ),
  };
}

/** Returns the view's feel as tuned, the board's shake for 1 and 2 rows at once as pinned. */
export function feelOf(tuned: FeelTuning): Feel {
  const {
    blinkMs,
    blinkLeastMs,
    blinkMostMs,
    rowShake3CssPx,
    rowShake4CssPx,
    ...numbers
  } = pick(tuned, keysOf(FEEL_DESIGN));
  const [oneRow = 0, twoRows = 0] = PINNED_FEEL.rowShakeCssPx;
  return {
    ...numbers,
    blink: { blinkMs, blinkLeastMs, blinkMostMs },
    rowShakeCssPx: [oneRow, twoRows, rowShake3CssPx, rowShake4CssPx],
  };
}

/** Returns a finger's numbers as tuned, and none of another group's. */
export function touchOf(tuned: TouchFeel): TouchFeel {
  return pick(tuned, keysOf(TOUCH_FEEL));
}

/** Returns the fuzzballs' life as tuned, and none of another group's numbers. */
export function lifeOf(tuned: LifeFeel): LifeFeel {
  return pick(tuned, keysOf(PINNED_LIFE_FEEL));
}

/** Returns the clock's numbers as the debug menu tunes them, the tables as the powers given. */
function timingTuningOf(
  timing: Timing,
  powers: Pick<
    TimingTuning,
    | "fallFirstMs"
    | "fallEachLevel"
    | "groupFallBaseMs"
    | "groupFallPerRowMs"
    | "groupFallPower"
  >,
): TimingTuning {
  const { maxStepsPerFrame, fallMsByLevel, groupFallMsByRows, ...numbers } =
    timing;
  return { ...numbers, ...powers };
}

/** Returns a feel as the debug menu tunes it, its blink's numbers and the board's shake for 3 and 4 rows its own. */
function feelTuningOf(feel: Feel): FeelTuning {
  const { blink, rowShakeCssPx, ...numbers } = feel;
  const [, , threeRows = 0, fourRows = 0] = rowShakeCssPx;
  return {
    ...numbers,
    ...blink,
    rowShake3CssPx: threeRows,
    rowShake4CssPx: fourRows,
  };
}
