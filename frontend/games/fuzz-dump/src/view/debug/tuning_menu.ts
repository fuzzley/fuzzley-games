// The debug menu's sliders over the numbers the game plays by (C9), one
// for each, and the words it shows them in: each number named in words and
// shown in its unit, and the lines of the pinned records' files that the
// numbers moved off the design's would replace, which Copy the numbers
// copies, under a comment naming each file. A table or a record of numbers
// that a moved number makes is written whole, as its file writes it, so
// what is settled on is pasted straight back in. Only the debug menu's
// chunk loads it.

import { isKeyOf, keysOf, pick, recordOf } from "@fz/core/records";
import {
  type TuningSlider,
  feelWords,
  lastPlaceOf,
  roundedTo,
} from "@fz/core/tuning";
import { PINNED_TIMING, type Timing } from "../../rules/timing";
import { TOUCH_FEEL } from "../input/touch";
import { PINNED_LIFE_FEEL } from "../life/life_feel";
import { type Feel, PINNED_FEEL } from "../timeline/feel";
import { SLIDER_NAMES } from "./slider_names";
import {
  TIMING_DESIGN,
  TUNED_DESIGN,
  type TunedNumbers,
  feelOf,
  lifeOf,
  timingOf,
  touchOf,
} from "./tuned_numbers";

/** Names a number the debug menu tunes. */
type TunedId = keyof TunedNumbers;

/**
 * The endings of the names of the numbers that count whole things, whose
 * sliders step a whole one at a time at the least, as "hopTufts" counts
 * tufts. A count of a new kind of thing adds its plural here.
 */
const COUNT_ENDINGS = [
  "Restarts",
  "Rows",
  "Tufts",
  "Rungs",
  "Tumbles",
] as const;

/** The numbers that count whole things though their names don't end as a count's. */
const COUNTED: ReadonlySet<TunedId> = new Set([
  "quietTumbleEvery",
  "dozeUnder",
]);

/**
 * The numbers that are a share of a whole, as how far through a time, how
 * loud or how much of a size, whose sliders stop at all of it: past it they
 * mean nothing, or a fall would slow at each level.
 */
const SHARES: ReadonlySet<TunedId> = new Set([
  "fallEachLevel",
  "turnScale",
  "squeeze",
  "squashTurnAt",
  "dropWeight",
  "setDownWeight",
  "fallWeight",
  "hopFadeFrom",
  "hopGain",
  "scoreFadeFrom",
  "landGain",
  "tumbleGain",
  "quietTumbleGain",
  "lessMotionFluff",
  "glance",
  "worryLook",
]);

/** How many times the design's number a slider runs to. */
const MOST_TIMES = 3;

/** The finest place a slider steps by for the design's number to lie on a step, a thousandth. */
const FINEST_PLACE = -3;

/** The units of the numbers whose names don't say them, as the debug menu writes them, before those their names end in. */
const UNIT_OF: Readonly<Partial<Record<TunedId, string>>> = {
  boltPast: "squares",
  dropFluffBelow: "squares",
  hopRise: "squares",
  scoreAbove: "squares",
  scoreRise: "squares",
  chainAbove: "squares",
  tellBob: "squares",
  tumbleTurnPerRow: "rad",
  tuftSpeed: "squares/s",
  tuftSpeedSpread: "squares/s",
  tuftLift: "squares/s",
  tuftDrag: "/s",
  tuftFall: "squares/s²",
};

/** The units of the numbers, by the ending of their names, as the debug menu writes them. */
const UNITS = [
  ["Ms", "ms"],
  ["CssPx", "px"],
  ["Css", "px"],
  ["Squares", "squares"],
] as const;

/** The numbers a key of a pinned record is made by, where it is a table or a record of numbers rather than a number tuned by its own name. */
const MADE_BY = {
  fallMsByLevel: ["fallFirstMs", "fallEachLevel"],
  groupFallMsByRows: ["groupFallBaseMs", "groupFallPerRowMs", "groupFallPower"],
  blink: ["blinkMs", "blinkLeastMs", "blinkMostMs"],
  rowShakeCssPx: ["rowShake3CssPx", "rowShake4CssPx"],
} as const satisfies Readonly<
  Partial<Record<keyof Timing | keyof Feel, readonly TunedId[]>>
>;

/** Describes a file of a pinned record as the debug menu tunes it. */
interface PinnedFile {
  /** The numbers that make its record, in the record's order. */
  readonly ids: readonly TunedId[];
  /** Returns the lines of its record a tuning would replace, under a comment naming the file and the record, or null where none moved. */
  readonly linesOf: (tuned: TunedNumbers) => string | null;
}

/** The numbers the clock's tables are worked out by. */
const TABLE_POWERS = [
  "fallFirstMs",
  "fallEachLevel",
  "groupFallBaseMs",
  "groupFallPerRowMs",
  "groupFallPower",
] as const satisfies readonly TunedId[];

/**
 * The words the debug menu shows the numbers in, each to its slider's step:
 * the power of ten that crosses its range, or the finer one the design's
 * number needs to lie on a step, to a thousandth. Of its lines, only the
 * one saying no number moved is written, as two of the records hold tables
 * and records of numbers, which it writes no line for, so it is handed no
 * file.
 */
const WORDS = feelWords({
  design: TUNED_DESIGN,
  folder: "src/",
  files: [],
  mostTimes: MOST_TIMES,
  countsWhole,
  placeOf: (value) => lastPlaceOf(value, FINEST_PLACE),
});

/** The file of the clock's pinned record. */
const TIMING_FILE = pinnedFile(
  "src/rules/timing.ts",
  "PINNED_TIMING",
  PINNED_TIMING,
  timingOf,
);

/**
 * The file that writes the numbers the clock's tables are worked out by,
 * where the clock's own writes the tables, so a tuning that moves a table
 * moves the numbers the menu starts it from too.
 */
const TABLE_POWERS_FILE = pinnedFile(
  "src/view/debug/tuned_numbers.ts",
  "TIMING_DESIGN",
  pick(TIMING_DESIGN, TABLE_POWERS),
  (tuned) => pick(tuned, TABLE_POWERS),
);

/** The files of the view's, a finger's and the life's pinned records. */
const VIEW_FILES: readonly PinnedFile[] = [
  pinnedFile("src/view/timeline/feel.ts", "PINNED_FEEL", PINNED_FEEL, feelOf),
  pinnedFile("src/view/input/touch.ts", "TOUCH_FEEL", TOUCH_FEEL, touchOf),
  pinnedFile(
    "src/view/life/life_feel.ts",
    "PINNED_LIFE_FEEL",
    PINNED_LIFE_FEEL,
    lifeOf,
  ),
];

/**
 * The debug menu's sliders, one for each number, file by file and in each
 * record's order, as Copy the numbers writes them, each named in words
 * (`SLIDER_NAMES`). Each runs from one step, never 0, since some numbers
 * divide, to three times the design's number, or all of a share.
 */
export const TUNING_SLIDERS: readonly TuningSlider<TunedId>[] = [
  TIMING_FILE,
  ...VIEW_FILES,
]
  .flatMap(({ ids }) => ids)
  .map((id) => {
    const step = WORDS.stepOf(id);
    return {
      id,
      name: SLIDER_NAMES[id],
      least: step,
      most: mostOf(id, step),
      step,
    };
  });

/** Returns a number in its unit, as the debug menu writes it beside its slider: "150 ms", "2.5 px", "1.5 squares", "0.88". */
export function formatTuning(id: TunedId, value: number): string {
  const written = WORDS.writtenOf(id, value);
  const unit =
    UNIT_OF[id] ?? UNITS.find(([ending]) => id.endsWith(ending))?.[1];
  return unit === undefined ? written : `${written} ${unit}`;
}

/**
 * Returns the lines of the pinned records' files a tuning would replace,
 * which Copy the numbers copies: a block for each file with a key whose
 * value moved, a comment naming the file and its record, then each such
 * key and its value as the file writes it, in the record's order, a moved
 * table's numbers after it. Where no number moved, it returns
 * `feelWords()`'s line saying so.
 */
export function tuningLines(tuned: TunedNumbers): string {
  const blocks = [TIMING_FILE, TABLE_POWERS_FILE, ...VIEW_FILES].flatMap(
    ({ linesOf }) => linesOf(tuned) ?? [],
  );
  return blocks.length === 0 ? WORDS.tuningLines(tuned) : blocks.join("\n\n");
}

/** Returns a file of a pinned record as the debug menu tunes it, its record made from the numbers tuned. */
function pinnedFile<K extends string>(
  path: string,
  record: string,
  pinned: Readonly<Record<K, unknown>>,
  make: (tuned: TunedNumbers) => Readonly<Record<K, unknown>>,
): PinnedFile {
  const keys = keysOf(pinned);
  const designed = make(onSteps(TUNED_DESIGN));
  return {
    ids: keys.flatMap((key): readonly TunedId[] => {
      if (isKeyOf(key, MADE_BY)) return MADE_BY[key];
      return isKeyOf(key, TUNED_DESIGN) ? [key] : [];
    }),
    linesOf: (tuned) => {
      const made = make(onSteps(tuned));
      const moved = keys.filter(
        (key) => writtenValue(made[key]) !== writtenValue(designed[key]),
      );
      return moved.length === 0
        ? null
        : [
            `// ${path}, ${record}`,
            ...moved.map((key) => `  ${key}: ${writtenValue(made[key])},`),
          ].join("\n");
    },
  };
}

/** Returns the numbers as their sliders write them, so a record made from them holds what the lines write. */
function onSteps(tuned: TunedNumbers): TunedNumbers {
  return recordOf(keysOf(TUNED_DESIGN), (id) =>
    Number(WORDS.writtenOf(id, tuned[id])),
  );
}

/** Returns a value of a pinned record as its file writes it: a number, a table of them in brackets, or a record of them in braces. */
function writtenValue(value: unknown): string {
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) return `[${value.map(writtenValue).join(", ")}]`;
  const entries = Object.entries(value ?? {}).map(
    ([key, item]) => `${key}: ${writtenValue(item)}`,
  );
  return `{ ${entries.join(", ")} }`;
}

/** Returns the top of a number's slider: three times the design's number, but all of a share at the most. */
function mostOf(id: TunedId, step: number): number {
  const most = roundedTo(MOST_TIMES * TUNED_DESIGN[id], step);
  return SHARES.has(id) ? Math.min(1, most) : most;
}

/** Returns whether a number counts whole things. */
function countsWhole(id: TunedId): boolean {
  return COUNTED.has(id) || COUNT_ENDINGS.some((ending) => id.endsWith(ending));
}
