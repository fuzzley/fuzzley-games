import { CELLS, at, peersOf } from "../cells";
import { ALL_DIGITS, bit, has } from "../digits";
import { fish, xyWings } from "./fish";
import { hiddenSubsets, nakedSubsets } from "./subsets";
import {
  type Elimination,
  type Placement,
  type State,
  TECHNIQUES,
  type Technique,
  candidatesAt,
  claiming,
  hiddenSingles,
  nakedSingles,
  pointing,
} from "./techniques";

export {
  type Elimination,
  type Placement,
  type Removal,
  type Single,
  TECHNIQUES,
  type Technique,
} from "./techniques";

// Solves a board the way a person does, one technique at a time, easiest
// first, and records each step. Its steps grade a puzzle, and name the next
// one for a hint.

/** Describes one step of logic. */
export type Step = Placement | Elimination;

/** Lists the steps that fill one more square: what it needs ruled out first. */
export interface Chain {
  readonly eliminations: readonly Elimination[];
  readonly placement: Placement;
}

/** Says how far logic alone got with a board. */
export interface LogicResult {
  readonly steps: readonly Step[];
  /** Whether every square is filled. */
  readonly solved: boolean;
}

/** Lists the squares that show why a chain holds, by the part they play. */
export interface Shown {
  /** The squares each elimination's pattern is made of, which a hint names. */
  readonly pattern: readonly number[];
  /** The rest of the unit where a hidden single has one place left. */
  readonly unit: readonly number[];
}

/** Each technique's search: every step it finds on a board. */
const FINDERS: Readonly<Record<Technique, (state: State) => Iterable<Step>>> = {
  "hidden-single": hiddenSingles,
  "naked-single": nakedSingles,
  pointing,
  claiming,
  "naked-pair": (state) => nakedSubsets(state, 2),
  "hidden-pair": (state) => hiddenSubsets(state, 2),
  "naked-triple": (state) => nakedSubsets(state, 3),
  "hidden-triple": (state) => hiddenSubsets(state, 3),
  "x-wing": (state) => fish(state, 2),
  swordfish: (state) => fish(state, 3),
  "xy-wing": xyWings,
};

/** Says what a search may reach for. */
type Allowed = (technique: Technique) => boolean;

/**
 * Solves a board by logic, trying the easiest technique first at every step,
 * and using only the techniques `allowed` lets it. A board it can solve has
 * one solution, since every step follows from the digits before it.
 */
export function solveByLogic(
  digits: readonly number[],
  allowed: Allowed = () => true,
): LogicResult {
  const state = stateOf(digits);
  const steps: Step[] = [];
  for (;;) {
    const step = firstStep(state, allowed);
    if (!step) break;
    apply(state, step);
    steps.push(step);
  }
  return { steps, solved: state.digits.every((digit) => digit !== 0) };
}

/**
 * Returns the squares that show why a chain holds: each elimination's
 * pattern, and the unit where a hidden single has one place left.
 */
export function shownBy({ eliminations, placement }: Chain): Shown {
  const pattern = new Set(eliminations.flatMap((step) => step.cells));
  const unit = (placement.unit?.cells ?? []).filter(
    (index) => !pattern.has(index),
  );
  return { pattern: [...pattern].sort((a, b) => a - b), unit };
}

/**
 * Returns whether a step agrees with a solution: it places the solution's
 * digit, or rules none of the solution's digits out.
 */
export function agrees(step: Step, solution: readonly number[]): boolean {
  if (step.kind === "place") return at(solution, step.index) === step.digit;
  return step.removed.every(
    ({ index, digits }) => !has(digits, at(solution, index)),
  );
}

/** Returns the hardest technique among some steps, or null for none. */
export function hardest(steps: readonly Step[]): Technique | null {
  let at = -1;
  for (const step of steps) {
    at = Math.max(at, TECHNIQUES.indexOf(step.technique));
  }
  return TECHNIQUES[at] ?? null;
}

/**
 * Returns the steps that fill one more square of a board, or null when logic
 * finds none, as on a board with a wrong digit.
 *
 * It looks for the least work: a single now, else one elimination that
 * leaves a single, the easiest technique first; else the easiest
 * elimination, and then the same again. Then it drops each elimination the
 * rest can do without, so a hint names only what the square needs.
 */
export function nextPlacement(digits: readonly number[]): Chain | null {
  const state = stateOf(digits);
  const eliminations: Elimination[] = [];
  for (;;) {
    const single = firstSingle(state);
    if (single) return pruned(digits, { eliminations, placement: single });
    for (const step of everyElimination(state)) {
      const after = cloneState(state);
      apply(after, step);
      const placement = firstSingle(after);
      if (placement) {
        return pruned(digits, {
          eliminations: [...eliminations, step],
          placement,
        });
      }
    }
    const first = firstStep(state, () => true);
    if (first?.kind !== "eliminate") return null;
    apply(state, first);
    eliminations.push(first);
  }
}

/**
 * Returns a chain without each elimination the steps after it can do
 * without: each step left still finds its pattern on the board.
 */
function pruned(digits: readonly number[], chain: Chain): Chain {
  let kept = [...chain.eliminations];
  for (let at = kept.length - 1; at >= 0; at--) {
    const without = [...kept.slice(0, at), ...kept.slice(at + 1)];
    if (holds(digits, [...without, chain.placement])) kept = without;
  }
  return { eliminations: kept, placement: chain.placement };
}

/** Returns whether each step of a chain finds its pattern after those before. */
function holds(digits: readonly number[], steps: readonly Step[]): boolean {
  const state = stateOf(digits);
  for (const step of steps) {
    const found = [...FINDERS[step.technique](state)].find((each) =>
      samePattern(each, step),
    );
    if (!found) return false;
    apply(state, found);
  }
  return true;
}

/** Returns whether two steps are the same pattern, whatever they rule out. */
function samePattern(a: Step, b: Step): boolean {
  if (a.kind === "place") {
    return (
      b.kind === "place" &&
      a.technique === b.technique &&
      a.index === b.index &&
      a.digit === b.digit
    );
  }
  return (
    b.kind === "eliminate" &&
    a.technique === b.technique &&
    a.digits.join() === b.digits.join() &&
    a.cells.join() === b.cells.join()
  );
}

/** Returns a board's state: its digits, and what each blank square could hold. */
function stateOf(digits: readonly number[]): State {
  const state: State = {
    digits: Array.from({ length: CELLS }, (_, i) => at(digits, i)),
    candidates: new Array<number>(CELLS).fill(0),
  };
  for (let i = 0; i < CELLS; i++) {
    if (state.digits[i] !== 0) continue;
    let set = ALL_DIGITS;
    for (const peer of peersOf(i)) {
      const digit = at(state.digits, peer);
      if (digit !== 0) set &= ~bit(digit);
    }
    state.candidates[i] = set;
  }
  return state;
}

function cloneState(state: State): State {
  return { digits: [...state.digits], candidates: [...state.candidates] };
}

/** Makes a step on a state. */
function apply(state: State, step: Step): void {
  if (step.kind === "place") {
    state.digits[step.index] = step.digit;
    state.candidates[step.index] = 0;
    for (const peer of peersOf(step.index)) {
      state.candidates[peer] = candidatesAt(state, peer) & ~bit(step.digit);
    }
    return;
  }
  for (const { index, digits } of step.removed) {
    state.candidates[index] = candidatesAt(state, index) & ~digits;
  }
}

/** Returns the first step the easiest allowed technique finds. */
function firstStep(state: State, allowed: Allowed): Step | null {
  for (const technique of TECHNIQUES) {
    if (!allowed(technique)) continue;
    for (const step of FINDERS[technique](state)) return step;
  }
  return null;
}

/** Returns the first single on the board, a hidden one first. */
function firstSingle(state: State): Placement | null {
  for (const step of hiddenSingles(state)) return step;
  for (const step of nakedSingles(state)) return step;
  return null;
}

/** Returns every elimination on the board, the easiest technique's first. */
function* everyElimination(state: State): Generator<Elimination> {
  for (const technique of TECHNIQUES) {
    for (const step of FINDERS[technique](state)) {
      if (step.kind === "eliminate") yield step;
    }
  }
}
