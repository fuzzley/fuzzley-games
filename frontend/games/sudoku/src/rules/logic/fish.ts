import { CELLS, UNITS, at, colOf, peersOf, rowOf, sees } from "../cells";
import { DIGITS, bit, digitsIn, firstDigit, size } from "../digits";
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
 * Finds `n` rows where a digit's places all lie in the same `n` columns, or
 * `n` columns where they lie in the same `n` rows, which rules the digit out
 * of the rest of those lines: an X-Wing for two, a Swordfish for three.
 */
export function* fish(state: State, n: 2 | 3): Generator<Elimination> {
  const technique = n === 2 ? "x-wing" : "swordfish";
  for (const digit of DIGITS) {
    for (const [base, cover] of [
      ["row", "column"],
      ["column", "row"],
    ] as const) {
      const lines = UNITS.filter((unit) => unit.kind === base).filter(
        (line) => {
          const count = placesFor(state, line.cells, digit).length;
          return count >= 2 && count <= n;
        },
      );
      for (const chosen of combinations(lines, n)) {
        const places = chosen.flatMap((line) =>
          placesFor(state, line.cells, digit),
        );
        const crossing = [
          ...new Set(
            places.map((i) => (cover === "column" ? colOf(i) : rowOf(i))),
          ),
        ].sort((a, b) => a - b);
        if (crossing.length !== n) continue;
        const covers = UNITS.filter(
          (unit) => unit.kind === cover && crossing.includes(unit.n),
        );
        const removed = removals(
          state,
          covers
            .flatMap((line) => line.cells)
            .filter((i) => !places.includes(i)),
          bit(digit),
        );
        if (removed.length > 0) {
          yield eliminationStep(
            technique,
            [digit],
            places,
            [...chosen, ...covers],
            removed,
          );
        }
      }
    }
  }
}

/**
 * Finds a square with two digits, x and y, that sees one square holding only
 * x and z and another holding only y and z: whichever it holds, one of those
 * two holds z, which rules z out of every square that sees both.
 */
export function* xyWings(state: State): Generator<Elimination> {
  for (let pivot = 0; pivot < CELLS; pivot++) {
    const pair = candidatesAt(state, pivot);
    if (size(pair) !== 2) continue;
    const wings = peersOf(pivot).filter((i) => {
      const set = candidatesAt(state, i);
      return size(set) === 2 && size(set & pair) === 1;
    });
    for (const [a, b] of pairsOf(wings)) {
      const setA = candidatesAt(state, a);
      const setB = candidatesAt(state, b);
      const z = setA & setB & ~pair;
      if (size(z) !== 1 || (setA & pair) === (setB & pair)) continue;
      const removed = removals(
        state,
        peersOf(a).filter((i) => i !== b && sees(i, b)),
        z,
      );
      if (removed.length > 0) {
        yield eliminationStep(
          "xy-wing",
          [...digitsIn(pair), firstDigit(z)],
          [pivot, a, b],
          [],
          removed,
        );
      }
    }
  }
}

/** Returns every pair of squares from a list, in the list's order. */
function* pairsOf(cells: readonly number[]): Generator<[number, number]> {
  for (let i = 0; i < cells.length; i++) {
    for (let j = i + 1; j < cells.length; j++) {
      yield [at(cells, i), at(cells, j)];
    }
  }
}
