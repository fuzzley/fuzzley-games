import { UNITS } from "../cells";
import { ALL_DIGITS, DIGITS, digitsIn, has, setOf, size } from "../digits";
import {
  type Elimination,
  type State,
  candidatesAt,
  combinations,
  eliminationStep,
  placesFor,
  removals,
} from "./techniques";

/**
 * Finds `n` squares of a unit that hold only `n` digits between them, which
 * rules those digits out of the unit's other squares.
 */
export function* nakedSubsets(state: State, n: 2 | 3): Generator<Elimination> {
  for (const unit of UNITS) {
    const open = unit.cells.filter((i) => {
      const count = size(candidatesAt(state, i));
      return count >= 2 && count <= n;
    });
    for (const cells of combinations(open, n)) {
      const set = cells.reduce((all, i) => all | candidatesAt(state, i), 0);
      if (size(set) !== n) continue;
      const removed = removals(
        state,
        unit.cells.filter((i) => !cells.includes(i)),
        set,
      );
      if (removed.length > 0) {
        yield eliminationStep(
          n === 2 ? "naked-pair" : "naked-triple",
          digitsIn(set),
          cells,
          [unit],
          removed,
        );
      }
    }
  }
}

/**
 * Finds `n` digits that can go only in the same `n` squares of a unit, which
 * rules every other digit out of those squares.
 */
export function* hiddenSubsets(state: State, n: 2 | 3): Generator<Elimination> {
  for (const unit of UNITS) {
    const open = DIGITS.filter((digit) => {
      const count = placesFor(state, unit.cells, digit).length;
      return count >= 2 && count <= n;
    });
    for (const digits of combinations(open, n)) {
      const cells = unit.cells.filter((i) =>
        digits.some((digit) => has(candidatesAt(state, i), digit)),
      );
      if (cells.length !== n) continue;
      const removed = removals(state, cells, ALL_DIGITS & ~setOf(digits));
      if (removed.length > 0) {
        yield eliminationStep(
          n === 2 ? "hidden-pair" : "hidden-triple",
          digits,
          cells,
          [unit],
          removed,
        );
      }
    }
  }
}
