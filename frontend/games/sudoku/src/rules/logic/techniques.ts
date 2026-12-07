import { CELLS, UNITS, type Unit, type UnitKind, at } from "../cells";
import { DIGITS, bit, firstDigit, has, size } from "../digits";

/** The techniques logic knows, easiest first, the order it tries them in. */
export const TECHNIQUES = [
  "hidden-single",
  "naked-single",
  "pointing",
  "claiming",
  "naked-pair",
  "hidden-pair",
  "naked-triple",
  "hidden-triple",
  "x-wing",
  "swordfish",
  "xy-wing",
] as const;

/** Names a technique. */
export type Technique = (typeof TECHNIQUES)[number];

/** Names a technique that fills a square. */
export type Single = "hidden-single" | "naked-single";

/** Describes a step that fills a square. */
export interface Placement {
  readonly kind: "place";
  readonly technique: Single;
  readonly index: number;
  readonly digit: number;
  /** For a hidden single, the unit where the digit has one place left. */
  readonly unit: Unit | null;
}

/** Says which digits a step rules out of one square. */
export interface Removal {
  readonly index: number;
  /** A set of digits. */
  readonly digits: number;
}

/** Describes a step that rules digits out of squares, filling none. */
export interface Elimination {
  readonly kind: "eliminate";
  readonly technique: Exclude<Technique, Single>;
  /**
   * The digits the pattern is made of, smallest first; for an XY-Wing, the
   * pivot's two, then the one it rules out.
   */
  readonly digits: readonly number[];
  /** The squares the pattern is made of. */
  readonly cells: readonly number[];
  /**
   * The units the pattern lies in, in the order its words name them: for
   * pointing, the box then the line; for a fish, its lines then the lines
   * it clears.
   */
  readonly units: readonly Unit[];
  readonly removed: readonly Removal[];
}

/** Holds a board being solved: its digits and each blank square's candidates. */
export interface State {
  readonly digits: number[];
  readonly candidates: number[];
}

/** The units in the order a person scans them for a hidden single. */
const SCAN_ORDER: readonly Unit[] = [
  ...UNITS.filter((unit) => unit.kind === "box"),
  ...UNITS.filter((unit) => unit.kind !== "box"),
];

/** Finds each digit with one place left in a unit. */
export function* hiddenSingles(state: State): Generator<Placement> {
  for (const unit of SCAN_ORDER) {
    for (const digit of DIGITS) {
      const places = placesFor(state, unit.cells, digit);
      if (places.length === 1) {
        const index = at(places, 0);
        yield { kind: "place", technique: "hidden-single", index, digit, unit };
      }
    }
  }
}

/** Finds each square with one digit left. */
export function* nakedSingles(state: State): Generator<Placement> {
  for (let index = 0; index < CELLS; index++) {
    const set = candidatesAt(state, index);
    if (size(set) === 1) {
      yield {
        kind: "place",
        technique: "naked-single",
        index,
        digit: firstDigit(set),
        unit: null,
      };
    }
  }
}

/**
 * Finds each digit whose places in a box all lie in one row or column, which
 * rules it out of the rest of that line.
 */
export function* pointing(state: State): Generator<Elimination> {
  for (const box of UNITS.filter((unit) => unit.kind === "box")) {
    for (const digit of DIGITS) {
      const places = placesFor(state, box.cells, digit);
      if (places.length < 2) continue;
      for (const line of linesThrough(places)) {
        const removed = removals(
          state,
          line.cells.filter((i) => !box.cells.includes(i)),
          bit(digit),
        );
        if (removed.length > 0) {
          yield eliminationStep(
            "pointing",
            [digit],
            places,
            [box, line],
            removed,
          );
        }
      }
    }
  }
}

/**
 * Finds each digit whose places in a row or column all lie in one box, which
 * rules it out of the rest of that box.
 */
export function* claiming(state: State): Generator<Elimination> {
  for (const line of UNITS.filter((unit) => unit.kind !== "box")) {
    for (const digit of DIGITS) {
      const places = placesFor(state, line.cells, digit);
      if (places.length < 2) continue;
      const box = unitHolding("box", places);
      if (!box) continue;
      const removed = removals(
        state,
        box.cells.filter((i) => !line.cells.includes(i)),
        bit(digit),
      );
      if (removed.length > 0) {
        yield eliminationStep(
          "claiming",
          [digit],
          places,
          [line, box],
          removed,
        );
      }
    }
  }
}

/** Builds an elimination step from its pattern and removals. */
export function eliminationStep(
  technique: Elimination["technique"],
  digits: readonly number[],
  cells: readonly number[],
  units: readonly Unit[],
  removed: readonly Removal[],
): Elimination {
  return { kind: "eliminate", technique, digits, cells, units, removed };
}

/** Returns what ruling a set of digits out of some squares would remove. */
export function removals(
  state: State,
  cells: readonly number[],
  digits: number,
): Removal[] {
  const removed: Removal[] = [];
  for (const index of cells) {
    const hit = candidatesAt(state, index) & digits;
    if (hit !== 0) removed.push({ index, digits: hit });
  }
  return removed;
}

/** Returns the squares among some where a digit could still go. */
export function placesFor(
  state: State,
  cells: readonly number[],
  digit: number,
): number[] {
  return cells.filter((i) => has(candidatesAt(state, i), digit));
}

/** Returns the candidate bitmask for a square in the current board state. */
export function candidatesAt(state: State, index: number): number {
  return at(state.candidates, index);
}

/** Returns every way to choose `n` items from a list, in the list's order. */
export function* combinations<T>(
  items: readonly T[],
  n: number,
): Generator<T[]> {
  if (n === 0) {
    yield [];
    return;
  }
  for (const [i, head] of items.entries()) {
    if (items.length - i < n) return;
    for (const rest of combinations(items.slice(i + 1), n - 1)) {
      yield [head, ...rest];
    }
  }
}

/** Returns the row and the column that every square given lies in, if any. */
function linesThrough(cells: readonly number[]): Unit[] {
  return UNITS.filter(
    (unit) => unit.kind !== "box" && cells.every((i) => unit.cells.includes(i)),
  );
}

/** Returns the unit of a kind that holds every square given, if one does. */
function unitHolding(
  kind: UnitKind,
  cells: readonly number[],
): Unit | undefined {
  return UNITS.find(
    (unit) => unit.kind === kind && cells.every((i) => unit.cells.includes(i)),
  );
}
