// The debug menu's sliders over the numbers the game plays by, one for each,
// and the words it shows them in: each number named in words and shown in its
// unit, and the lines of the rules' and the feel's files that the numbers
// moved off the design's would replace, which Copy the numbers copies, under
// a comment naming each file, so what is settled on is pasted straight back
// in. Only the debug menu's chunk loads it.

import { keysOf } from "@fz/core/records";
import {
  type FeelFile,
  type TuningSlider,
  feelWords,
  lastPlaceOf,
  roundedTo,
} from "@fz/core/tuning";
import { PINNED_TUNING } from "../../rules/tuning";
import { PINNED_FEEL } from "../feel";
import { SLIDER_NAMES } from "./slider_names";
import { TUNED_DESIGN, type TunedNumbers } from "./tuned_numbers";

/** Names a number the debug menu tunes. */
type TunedId = keyof TunedNumbers;

/**
 * The numbers that count whole things, waves, points or sparks among them,
 * whose sliders step a whole one at a time at the least.
 */
const COUNTED: ReadonlySet<TunedId> = new Set([
  "sparksUp",
  "landSpareSparks",
  "landLastWave",
  "hurryLastWave",
  "yawnFromWave",
  "yawnsUp",
  "yawnsUpEveryWaves",
  "yawnsUpMost",
  "yawnSpeedLastWave",
  "tumbleFromWave",
  "tumbleSpeedLastWave",
  "lastFew",
  "bandPoints",
  "bands",
  "joltTimes",
  "tumblerPoints",
  "napperPoints",
  "wavePoints",
  "tufts",
]);

/**
 * The numbers that are a share of a whole, as how opaque a puff is or how
 * much of the wave before's time is left, whose sliders stop at all of it:
 * past it they mean nothing, or each wave would come slower than the last.
 */
const SHARES: ReadonlySet<TunedId> = new Set([
  "staticSlideShare",
  "drowsySlide",
  "drowsyLoss",
  "landShrink",
  "hurryShrink",
  "hurryLeast",
  "firstTumbleShare",
  "puffAlpha",
  "boltJagLeast",
]);

/** How many times the design's number a slider runs to. */
const MOST_TIMES = 3;

/** The finest place a slider steps by for the design's number to lie on a step, a thousandth. */
const FINEST_PLACE = -3;

/** Where a slider starts whose first step would stop the page: a bolt with a corner every thousandth of a width takes seconds a frame to fill. */
const LEAST_OF: Readonly<Partial<Record<TunedId, number>>> = {
  boltCornerEvery: 0.05,
};

/** What follows a length, in the sky's own measure. */
const WIDTHS = " widths";

/** What follows a number whose name doesn't say its unit, as the debug menu writes it, before what the ending of a name says. */
const UNIT_OF: Readonly<Partial<Record<TunedId, string>>> = {
  landMsPerSpark: " ms",
  yawnStartsBelow: WIDTHS,
  tumbleSwing: WIDTHS,
  landingPlaceEvery: WIDTHS,
  bandHeight: WIDTHS,
  floatGather: " widths/s²",
  floatFade: WIDTHS,
  floatGoneAbove: WIDTHS,
  tuftFly: WIDTHS,
  tuftFall: " widths/s²",
  puffGrowth: "/s",
  boltCornerEvery: WIDTHS,
  boltJag: WIDTHS,
  boltWidth: WIDTHS,
  boltMissHeight: WIDTHS,
  boltRugShort: WIDTHS,
  shake: WIDTHS,
  sinkerHangs: WIDTHS,
  lookUp: WIDTHS,
  lookAside: WIDTHS,
  lookDrowsy: WIDTHS,
  nudge: WIDTHS,
  napperHangs: WIDTHS,
  settleDrop: WIDTHS,
};

/** What follows each number, by the ending of its name, as the debug menu writes it. */
const UNITS = [
  ["Ms", " ms"],
  ["Degrees", "°"],
  ["Speed", " widths/s"],
  ["Reach", WIDTHS],
  ["Within", WIDTHS],
  ["From", WIDTHS],
  ["Sway", WIDTHS],
  ["Y", WIDTHS],
] as const;

/** The files the numbers are written in, the rules' and then the feel's. */
const FILES: readonly FeelFile<TunedId>[] = [
  {
    path: "src/rules/tuning.ts",
    record: "PINNED_TUNING",
    ids: keysOf(PINNED_TUNING),
  },
  { path: "src/view/feel.ts", record: "PINNED_FEEL", ids: keysOf(PINNED_FEEL) },
];

/**
 * The words the debug menu shows the numbers in, each to its slider's step:
 * the power of ten that crosses its range, or the finer one the design's
 * number needs to lie on a step.
 */
const WORDS = feelWords({
  design: TUNED_DESIGN,
  folder: "src/",
  files: FILES,
  mostTimes: MOST_TIMES,
  countsWhole: (id) => COUNTED.has(id),
  placeOf: (value) => lastPlaceOf(value, FINEST_PLACE),
});

/**
 * The debug menu's sliders, one for each number, the rules' and then the
 * feel's, in their files' order, as Copy the numbers writes them. Each runs
 * from one step, never 0, since some numbers divide, to three times the
 * design's number, or all of a share.
 *
 * None keeps to where another stands, so one may be moved past a number it
 * should stay under, as where a flock starts to sink past where it comes in.
 */
export const TUNING_SLIDERS: readonly TuningSlider<TunedId>[] = FILES.flatMap(
  ({ ids }) => ids,
).map((id) => {
  const step = WORDS.stepOf(id);
  return {
    id,
    name: SLIDER_NAMES[id],
    least: LEAST_OF[id] ?? step,
    most: mostOf(id, step),
    step,
  };
});

/** Returns a number in its unit, as the debug menu writes it beside its slider: "800 ms", "1.45 widths", "16°", "0.94". */
export function formatTuning(id: TunedId, value: number): string {
  const unit =
    UNIT_OF[id] ?? UNITS.find(([ending]) => id.endsWith(ending))?.[1] ?? "";
  return WORDS.writtenOf(id, value) + unit;
}

/** Returns the lines of the rules' and the feel's files a tuning would replace, under a comment naming each file, or a line saying no number has moved. */
export const tuningLines: (tuned: TunedNumbers) => string = WORDS.tuningLines;

/** Returns the top of a number's slider: three times the design's number, but all of a share at the most. */
function mostOf(id: TunedId, step: number): number {
  const most = roundedTo(MOST_TIMES * TUNED_DESIGN[id], step);
  return SHARES.has(id) ? Math.min(1, most) : most;
}
