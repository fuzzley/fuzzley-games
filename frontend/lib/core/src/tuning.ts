/** Describes a slider of a debug menu: the number it tunes, its name and its range. */
export interface TuningSlider<Id extends string = string> {
  readonly id: Id;
  readonly name: string;
  readonly least: number;
  readonly most: number;
  readonly step: number;
}

/**
 * Describes a file a game's feel is spread from, as a debug menu's lines
 * name it over the numbers they write for it: where it lies, the record its
 * numbers are written in, and its numbers, in its order.
 */
export interface FeelFile<Id extends string = string> {
  readonly path: string;
  readonly record: string;
  readonly ids: readonly Id[];
}

/**
 * Describes a game's feel as its debug menu tunes it: its numbers as
 * designed, the files they are spread from, and how its sliders are named,
 * run and step.
 */
export interface TunedFeel<Id extends string> {
  /** The feel's numbers as the design sets them, where each slider starts, none of them 0. */
  readonly design: Readonly<Record<Id, number>>;
  /** The folder of the feel's files, which the line saying no number has moved names. */
  readonly folder: string;
  /** The files the feel is spread from, in its order. */
  readonly files: readonly FeelFile<Id>[];
  /** The name each number's slider shows, in words. */
  readonly names: Readonly<Record<Id, string>>;
  /** How many times the design's number a slider runs to, the range its step crosses. */
  readonly mostTimes: number;
  /** Returns whether a number is a share of a whole, past all of which it means nothing, so its slider stops at 1. */
  readonly isShare: (id: Id) => boolean;
  /** Returns whether a number counts whole things, so its slider steps a whole one at a time at the least. */
  readonly countsWhole: (id: Id) => boolean;
  /**
   * Returns the power of ten of a design's number's last figure, the
   * coarsest step its slider takes for the number to lie on a step, as
   * `lastPlaceOf()` gives it to the finest place the feel writes. Left out,
   * a slider steps as its range alone gives, and a design's number may lie
   * between two of its steps.
   *
   * It is a function, not a place, so a debug menu that leaves it out
   * doesn't carry `lastPlaceOf()`'s search in its chunk.
   */
  readonly placeOf?: (value: number) => number;
}

/**
 * Gives a game's debug menu the slider of each number of its feel, and
 * writes the feel in the words the menu shows: each number to its slider's
 * step, and the lines of the feel's files a tuning would replace.
 */
export interface FeelWords<Id extends string> {
  /**
   * Returns the slider of a number. It runs from one step, never 0, since
   * some numbers divide, to `mostTimes` the design's number, or to 1 for a
   * share that would pass it. A number below 0, such as a turn to one side,
   * runs from `mostTimes` it to as far above 0.
   *
   * It steps by the power of ten that crosses its range in a hundred steps
   * or more, or a finer one the design's number needs to lie on a step,
   * where the feel says, and a whole one at the least for a count.
   */
  readonly sliderOf: (id: Id) => TuningSlider<Id>;
  /** Returns a number of the feel as the debug menu writes it, to its slider's step: "120", "0.07". */
  readonly writtenOf: (id: Id, value: number) => string;
  /**
   * Returns the lines of the feel's files a tuning would replace, which
   * Copy the numbers copies, so they are pasted straight back in: a block
   * for each file holding a number its slider writes otherwise than the
   * design's, a comment naming the file and its record, then each such
   * number by its id and as the file writes it, in the file's order. Where
   * no number has moved, it returns a line saying so, naming the folder.
   */
  readonly tuningLines: (tuned: Readonly<Record<Id, number>>) => string;
}

/** How many steps a slider takes over its range at the least, but where the design's number needs finer ones, or a count's, which steps whole things. */
const LEAST_STEPS = 100;

/** Returns the sliders and the words a game's debug menu shows its feel in. */
export function feelWords<Id extends string>(
  feel: TunedFeel<Id>,
): FeelWords<Id> {
  const { design, folder, files, names, mostTimes, isShare } = feel;
  const { countsWhole, placeOf } = feel;
  const stepOf = (id: Id): number => {
    const value = Math.abs(design[id]);
    const crossing = Math.floor(Math.log10((mostTimes * value) / LEAST_STEPS));
    const place =
      placeOf === undefined ? crossing : Math.min(crossing, placeOf(value));
    const step = 10 ** place;
    return countsWhole(id) ? Math.max(1, step) : step;
  };
  const sliderOf = (id: Id): TuningSlider<Id> => {
    const step = stepOf(id);
    const far = roundedTo(mostTimes * design[id], step);
    const [least, most] =
      far < 0 ? [far, -far] : [step, isShare(id) ? Math.min(1, far) : far];
    return { id, name: names[id], least, most, step };
  };
  const writtenOf = (id: Id, value: number): string =>
    String(roundedTo(value, stepOf(id)));
  const tuningLines = (tuned: Readonly<Record<Id, number>>): string => {
    const blocks = files.flatMap(({ path, record, ids }) => {
      const moved = ids.filter(
        (id) => writtenOf(id, tuned[id]) !== writtenOf(id, design[id]),
      );
      return moved.length === 0
        ? []
        : [
            [
              `// ${path}, ${record}`,
              ...moved.map((id) => `  ${id}: ${writtenOf(id, tuned[id])},`),
            ].join("\n"),
          ];
    });
    return blocks.length === 0
      ? `// ${folder}: no number moved off the design's`
      : blocks.join("\n\n");
  };
  return { sliderOf, writtenOf, tuningLines };
}

/**
 * Returns a number rounded to as many places as a step, a power of ten, has:
 * none for a step of 1 or more. It throws a `RangeError` for a step that is
 * no power of ten, such as 0.25, whose places don't round to it.
 */
export function roundedTo(value: number, step: number): number {
  const exact = -Math.log10(step);
  const places = Math.round(exact);
  // Within what floating point loses, since no engine promises a power of
  // ten's logarithm whole; asked this way round, so NaN is refused too.
  if (!(Math.abs(exact - places) < 1e-9)) {
    throw new RangeError(
      `A number is rounded to a step that is a power of ten, such as 0.01, not ${String(step)}.`,
    );
  }
  return Number(value.toFixed(Math.max(0, places)));
}

/** Returns the power of ten of a number above 0's last figure, to a place at the finest: 1 for 420, which is 42 tens, and -3 for 0.965. */
export function lastPlaceOf(value: number, finest: number): number {
  let place = Math.floor(Math.log10(value));
  while (place > finest && !isWholeAt(value, place)) place--;
  return place;
}

/** Returns whether a number is a whole count of a power of ten, to within what floating point loses. */
function isWholeAt(value: number, place: number): boolean {
  const count = value / 10 ** place;
  return Math.abs(count - Math.round(count)) < 1e-6;
}
