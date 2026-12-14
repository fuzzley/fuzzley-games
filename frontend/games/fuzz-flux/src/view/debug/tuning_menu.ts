// The debug menu's sliders over the feel, one for each of its numbers, and
// the words it shows them in: each number named in words and shown in its
// unit, and the lines of `FEEL`'s files that the numbers moved off the
// design's would replace, which Copy the numbers copies, under a comment
// naming each file, so what is settled on at the feel gate is pasted
// straight back in, file by file. Only the debug menu's chunk loads it.

import { keysOf } from "@fz/core/records";
import {
  type FeelFile,
  type TuningSlider,
  feelWords,
  roundedTo,
} from "@fz/core/tuning";
import { FEEL, type FeelTuning } from "../timeline/config/feel";
import { AFTER_AND_AUDIO_FEEL } from "../timeline/config/feel/after_and_audio";
import { DESIGN_MOTION_FEEL } from "../timeline/config/feel/design_motion";
import { ELEMENTS_FEEL } from "../timeline/config/feel/elements";
import { IDLE_AND_CHORDS_FEEL } from "../timeline/config/feel/idle_and_chords";
import { LIMITS_AND_PACE_FEEL } from "../timeline/config/feel/limits_and_pace";
import { SPECIALS_FEEL } from "../timeline/config/feel/specials";
import { WAVE_DETAILS_FEEL } from "../timeline/config/feel/wave_details";
import { SLIDER_NAMES } from "./slider_names";

/**
 * The endings of the names of the feel's numbers that count whole things,
 * whose sliders step a whole one at a time at the least, as "madeTufts"
 * counts tufts. A count of a new kind of thing adds its plural here.
 */
const COUNT_ENDINGS = [
  "Tufts",
  "Rings",
  "Bits",
  "Lines",
  "Hops",
  "Flights",
  "Rungs",
  "Bubbles",
  "Zaps",
  "Steps",
] as const;

/** The feel's numbers that count whole things though their names don't end as a count's. */
const COUNTED: ReadonlySet<keyof FeelTuning> = new Set([
  "lowMovesLeft",
  "chordSecondFrom",
  "chordThirdFrom",
  "flightsInTurn",
]);

/**
 * The feel's numbers that are a share of a whole, as how far through a time
 * or how loud, whose sliders stop at all of it: past it they mean nothing,
 * and a fade would take less than no time. The hand's four moments through
 * its loop can still be set out of their order.
 */
const SHARES: ReadonlySet<keyof FeelTuning> = new Set([
  "refusedReach",
  "hopFadeFrom",
  "runInFadeFrom",
  "cushionShrink",
  "lessMotionFluff",
  "quickest",
  "frizzballMadeDim",
  "frizzballDim",
  "twoFrizzballsDim",
  "encoreGlow",
  "encoreSpareShare",
  "encoreQuickest",
  "laterBunchVolume",
  "bubbleVolume",
  "struckBubbleVolume",
  "landVolume",
  "dashVolume",
  "twoFrizzballsBoomVolume",
  "handShowsFrom",
  "handSlidesFrom",
  "handSlidesTo",
  "handGoesFrom",
  "handOpacity",
  "chordSecondVolume",
  "chordThirdVolume",
  "gustLift",
]);

/** How many times the design's number a slider runs to. */
const MOST_TIMES = 3;

/** The units of the feel's numbers, by the ending of their names, as the debug menu writes them. */
const UNITS = [
  ["Ms", "ms"],
  ["Px", "px"],
  ["Squares", "squares"],
] as const;

/** The folder of `FEEL`'s files, which each file's path starts with and the line saying no number has moved names. */
const FEEL_FOLDER = "src/view/timeline/config/feel/";

/** The files `FEEL` is spread from, in its order. */
const FEEL_FILES: readonly FeelFile<keyof FeelTuning>[] = [
  {
    path: `${FEEL_FOLDER}design_motion.ts`,
    record: "DESIGN_MOTION_FEEL",
    ids: keysOf(DESIGN_MOTION_FEEL),
  },
  {
    path: `${FEEL_FOLDER}limits_and_pace.ts`,
    record: "LIMITS_AND_PACE_FEEL",
    ids: keysOf(LIMITS_AND_PACE_FEEL),
  },
  {
    path: `${FEEL_FOLDER}wave_details.ts`,
    record: "WAVE_DETAILS_FEEL",
    ids: keysOf(WAVE_DETAILS_FEEL),
  },
  {
    path: `${FEEL_FOLDER}specials.ts`,
    record: "SPECIALS_FEEL",
    ids: keysOf(SPECIALS_FEEL),
  },
  {
    path: `${FEEL_FOLDER}elements.ts`,
    record: "ELEMENTS_FEEL",
    ids: keysOf(ELEMENTS_FEEL),
  },
  {
    path: `${FEEL_FOLDER}after_and_audio.ts`,
    record: "AFTER_AND_AUDIO_FEEL",
    ids: keysOf(AFTER_AND_AUDIO_FEEL),
  },
  {
    path: `${FEEL_FOLDER}idle_and_chords.ts`,
    record: "IDLE_AND_CHORDS_FEEL",
    ids: keysOf(IDLE_AND_CHORDS_FEEL),
  },
];

/**
 * The words the debug menu shows the feel in, each number to its slider's
 * step: the power of ten that crosses its range, though a design's number
 * may then lie between two steps, as the refused swap's reach, a third,
 * does.
 */
const WORDS = feelWords({
  design: FEEL,
  folder: FEEL_FOLDER,
  files: FEEL_FILES,
  mostTimes: MOST_TIMES,
  countsWhole,
});

/**
 * The debug menu's sliders, one for each number of the feel, file by file
 * in `FEEL`'s order, as Copy the numbers writes them, each named in words
 * (`SLIDER_NAMES`). Each runs from one step, never 0, since some numbers
 * divide, to three times the design's number, or all of a share.
 */
export const TUNING_SLIDERS: readonly TuningSlider<keyof FeelTuning>[] =
  FEEL_FILES.flatMap(({ ids }) => ids).map((id) => {
    const step = WORDS.stepOf(id);
    return {
      id,
      name: SLIDER_NAMES[id],
      least: step,
      most: mostOf(id, step),
      step,
    };
  });

/** Returns a number of the feel in its unit, as the debug menu writes it beside its slider: "120 ms", "2.5 px", "0.4 squares", "1.14". */
export function formatTuning(id: keyof FeelTuning, value: number): string {
  const written = WORDS.writtenOf(id, value);
  const unit = UNITS.find(([ending]) => id.endsWith(ending));
  return unit === undefined ? written : `${written} ${unit[1]}`;
}

/** Returns the lines of `FEEL`'s files a tuning would replace, under a comment naming each file, or a line saying no number has moved. */
export const tuningLines: (tuned: FeelTuning) => string = WORDS.tuningLines;

/** Returns the top of a number's slider: three times the design's number, but all of a share at the most. */
function mostOf(id: keyof FeelTuning, step: number): number {
  const most = roundedTo(MOST_TIMES * FEEL[id], step);
  return SHARES.has(id) ? Math.min(1, most) : most;
}

/** Returns whether a number of the feel counts whole things. */
function countsWhole(id: keyof FeelTuning): boolean {
  return COUNTED.has(id) || COUNT_ENDINGS.some((ending) => id.endsWith(ending));
}
