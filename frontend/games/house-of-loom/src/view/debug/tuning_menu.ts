// The debug menu's sliders over the feel, one for each of its numbers, and
// the words it shows them in: each number named in words and shown with a
// time's unit, and the lines of `FEEL` that the numbers moved off the
// design's would replace, which Copy the numbers copies, so what is settled
// on is pasted straight back in. Only the debug menu's chunk loads it.

import { keysOf } from "@fz/core/records";
import { FEEL, type FeelTuning } from "../moment/feel";
import { SLIDER_NAMES } from "./slider_names";

/**
 * Describes a slider of the debug menu: the number it tunes, its name and
 * its range.
 *
 * It is the shape of `@fz/game-ui/debug_menu`'s `TuningSlider`, which the
 * view can't import, as it takes no library of the shell.
 */
export interface TuningSlider {
  readonly id: keyof FeelTuning;
  readonly name: string;
  readonly least: number;
  readonly most: number;
  readonly step: number;
}

/** The feel's numbers that count whole things, or seed a scatter, whose sliders step a whole one at a time at the least. */
const COUNTED: ReadonlySet<keyof FeelTuning> = new Set([
  "trimmings",
  "doneFluff",
  "doneFluffPerStar",
  "doneLateFluff",
  "doneLateFluffPerStar",
  "bounces",
  "splashDrops",
  "steamPuffs",
  "hatFluff",
  "seatFluff",
  "poofTufts",
  "glanceEvery",
  "glanceIn",
  "shakeOffCuesMost",
  "doneFluffSeed",
  "doneLateFluffSeed",
  "hatFluffSeed",
  "seatFluffSeed",
  "trimmingsSeed",
  "poofSeed",
]);

/**
 * The feel's numbers that are a share of a whole, as how far through a
 * life or how strong, whose sliders stop at all of it: past it they mean
 * nothing.
 */
const SHARES: ReadonlySet<keyof FeelTuning> = new Set([
  "landLight",
  "washFrom",
  "tintBlinkFrom",
  "splashSpreadFrom",
  "steamOpacity",
  "holdSquash",
  "tuftSpeedFrom",
  "tuftFadeFrom",
  "ringOpacity",
]);

/** How many times the design's number a slider runs to. */
const MOST_TIMES = 3;

/** How many steps a slider takes over its range at the least, but where the design's number needs finer ones, or a count's, which steps whole things. */
const LEAST_STEPS = 100;

/** The finest power of ten a slider steps by, as finely as `FEEL` writes a number. */
const FINEST_PLACE = -6;

/** The comment that opens the lines Copy the numbers writes, naming their file and record. */
const LINES_FROM = "// src/view/moment/feel.ts, FEEL";

/**
 * The debug menu's sliders, one for each number of the feel, in `FEEL`'s
 * order, each named in words (`SLIDER_NAMES`). One whose design's number is
 * above 0 runs from a step, never 0, since some numbers divide, to three
 * times the design's number, or all of a share; one below 0, a turn or a
 * place to one side, runs as far the other way.
 */
export const TUNING_SLIDERS: readonly TuningSlider[] = keysOf(FEEL).map(
  (id) => {
    const step = stepOf(id);
    const [least, most] = rangeOf(id, step);
    return { id, name: SLIDER_NAMES[id], least, most, step };
  },
);

/** Returns a number of the feel as the debug menu writes it beside its slider: "120 ms" for a time, "0.07" for anything else. */
export function formatTuning(id: keyof FeelTuning, value: number): string {
  const written = writtenOf(id, value);
  return id.endsWith("Ms") ? `${written} ms` : written;
}

/**
 * Returns the lines of `FEEL` a tuning would replace, under a comment
 * naming the file: each number its slider writes otherwise than the
 * design's, by its id and as the file writes it, in its order, or a line
 * saying none has moved.
 */
export function tuningLines(tuned: FeelTuning): string {
  const moved = keysOf(FEEL).filter(
    (id) => writtenOf(id, tuned[id]) !== writtenOf(id, FEEL[id]),
  );
  return moved.length === 0
    ? `${LINES_FROM}: no number moved off the design's`
    : [
        LINES_FROM,
        ...moved.map((id) => `  ${id}: ${writtenOf(id, tuned[id])},`),
      ].join("\n");
}

/** Returns the ends of a number's slider: from a step to three times the design's number, or all of a share, or for a number below 0, from three times it to as far the other way. */
function rangeOf(
  id: keyof FeelTuning,
  step: number,
): readonly [least: number, most: number] {
  const most = roundedTo(MOST_TIMES * FEEL[id], step);
  if (most < 0) return [most, -most];
  return [step, SHARES.has(id) ? Math.min(1, most) : most];
}

/**
 * Returns the step of a number's slider: the power of ten that crosses its
 * range in a hundred steps or more, or a finer one the design's number
 * needs to lie on a step, and a whole one at the least for a count.
 */
function stepOf(id: keyof FeelTuning): number {
  const value = Math.abs(FEEL[id]);
  const crossing = Math.floor(Math.log10((MOST_TIMES * value) / LEAST_STEPS));
  const step = 10 ** Math.min(crossing, placeOf(value));
  return COUNTED.has(id) ? Math.max(1, step) : step;
}

/** Returns the power of ten of a number above 0's last figure, to `FINEST_PLACE` at the finest: 1 for 420, which is 42 tens, and -3 for 0.965. */
function placeOf(value: number): number {
  let place = Math.floor(Math.log10(value));
  while (place > FINEST_PLACE && !isWholeAt(value, place)) place--;
  return place;
}

/** Returns whether a number is a whole count of a power of ten, to within what floating point loses. */
function isWholeAt(value: number, place: number): boolean {
  const count = value / 10 ** place;
  return Math.abs(count - Math.round(count)) < 1e-6;
}

/** Returns a number of the feel as the debug menu writes it, to its slider's step. */
function writtenOf(id: keyof FeelTuning, value: number): string {
  return String(roundedTo(value, stepOf(id)));
}

/** Returns a number rounded to as many places as a step, a power of ten, has. */
function roundedTo(value: number, step: number): number {
  return Number(value.toFixed(Math.max(0, -Math.log10(step))));
}
