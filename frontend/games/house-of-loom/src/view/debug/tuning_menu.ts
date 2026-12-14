// The debug menu's sliders over the feel, one for each of its numbers, and
// the words it shows them in: each number named in words and shown with a
// time's unit, and the lines of `FEEL`'s files that the numbers moved off
// the design's would replace, which Copy the numbers copies, under a
// comment naming each file, so what is settled on is pasted straight back
// in, file by file. Only the debug menu's chunk loads it.

import { keysOf } from "@fz/core/records";
import {
  type FeelFile,
  type TuningSlider,
  feelWords,
  lastPlaceOf,
  roundedTo,
} from "@fz/core/tuning";
import { FEEL, type FeelTuning } from "../moment/feel";
import { DRESSING_FEEL } from "../moment/feel/dressing";
import { EFFECTS_FEEL } from "../moment/feel/effects";
import { FUR_FEEL } from "../moment/feel/fur";
import { ROOM_FEEL } from "../moment/feel/room";
import { VISITS_FEEL } from "../moment/feel/visits";
import { SLIDER_NAMES } from "./slider_names";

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

/** The finest power of ten a slider steps by, as finely as `FEEL` writes a number. */
const FINEST_PLACE = -6;

/** The folder of `FEEL`'s files, which each file's path starts with and the line saying no number has moved names. */
const FEEL_FOLDER = "src/view/moment/feel/";

/** The files `FEEL` is spread from, in its order. */
const FEEL_FILES: readonly FeelFile<keyof FeelTuning>[] = [
  {
    path: `${FEEL_FOLDER}dressing.ts`,
    record: "DRESSING_FEEL",
    ids: keysOf(DRESSING_FEEL),
  },
  {
    path: `${FEEL_FOLDER}fur.ts`,
    record: "FUR_FEEL",
    ids: keysOf(FUR_FEEL),
  },
  {
    path: `${FEEL_FOLDER}visits.ts`,
    record: "VISITS_FEEL",
    ids: keysOf(VISITS_FEEL),
  },
  {
    path: `${FEEL_FOLDER}room.ts`,
    record: "ROOM_FEEL",
    ids: keysOf(ROOM_FEEL),
  },
  {
    path: `${FEEL_FOLDER}effects.ts`,
    record: "EFFECTS_FEEL",
    ids: keysOf(EFFECTS_FEEL),
  },
];

/**
 * The words the debug menu shows the feel in, each number to its slider's
 * step: the power of ten that crosses its range, or a finer one the
 * design's number needs to lie on a step.
 */
const WORDS = feelWords({
  design: FEEL,
  folder: FEEL_FOLDER,
  files: FEEL_FILES,
  mostTimes: MOST_TIMES,
  countsWhole: (id) => COUNTED.has(id),
  placeOf: (value) => lastPlaceOf(value, FINEST_PLACE),
});

/**
 * The debug menu's sliders, one for each number of the feel, file by file
 * in `FEEL`'s order, as Copy the numbers writes them, each named in words
 * (`SLIDER_NAMES`). One whose design's number is above 0 runs from a step,
 * never 0, since some numbers divide, to three times the design's number,
 * or all of a share; one below 0, a turn or a place to one side, runs as
 * far the other way.
 */
export const TUNING_SLIDERS: readonly TuningSlider<keyof FeelTuning>[] =
  FEEL_FILES.flatMap(({ ids }) => ids).map((id) => {
    const step = WORDS.stepOf(id);
    const [least, most] = rangeOf(id, step);
    return { id, name: SLIDER_NAMES[id], least, most, step };
  });

/** Returns a number of the feel as the debug menu writes it beside its slider: "120 ms" for a time, "0.07" for anything else. */
export function formatTuning(id: keyof FeelTuning, value: number): string {
  const written = WORDS.writtenOf(id, value);
  return id.endsWith("Ms") ? `${written} ms` : written;
}

/** Returns the lines of `FEEL`'s files a tuning would replace, under a comment naming each file, or a line saying no number has moved. */
export const tuningLines: (tuned: FeelTuning) => string = WORDS.tuningLines;

/** Returns the ends of a number's slider: from a step to three times the design's number, or all of a share, or for a number below 0, from three times it to as far the other way. */
function rangeOf(
  id: keyof FeelTuning,
  step: number,
): readonly [least: number, most: number] {
  const most = roundedTo(MOST_TIMES * FEEL[id], step);
  if (most < 0) return [most, -most];
  return [step, SHARES.has(id) ? Math.min(1, most) : most];
}
