import { type GridSize, neighborsOf } from "@fz/core/grid";
import { isKeyOf } from "@fz/core/records";
import { NEAREST_WALL, SKY_WIDTH } from "../../field/sky";
import { type FlockPlan, LETTERS } from "../flocks";
import type { SleeperKind } from "../kinds";

/** How many places wide every flock is written. */
const COLUMNS = 7;

/** The most rows a flock has. */
const MOST_ROWS = 5;

/** The least room a flock leaves between its widest sway and a wall, in widths, so it never touches one. */
const LEAST_CLEAR = 0.1;

/** The first wave each kind of sleeper may come in. */
const FIRST_WAVES: Readonly<Record<SleeperKind, number>> = {
  light: 1,
  yawner: 2,
  deep: 3,
  tumbler: 4,
  sinker: 6,
};

/** The fewest of one kind that touch in a flock's biggest group, its rows in line, so every flock has one worth a jolt. */
const FEWEST_TOUCHING = 4;

/** The most of one kind that touch, its rows in line, so no jolt wakes a whole flock. */
const MOST_TOUCHING = 7;

/** Returns what is wrong with a list of flocks, the first wave's first: nothing where each is sound. */
export function faultsOf(flocks: readonly FlockPlan[]): readonly string[] {
  return flocks.flatMap((plan, index) => {
    const wave = index + 1;
    const faults = [...shapeFaults(plan), ...kindFaults(plan, wave)];
    return faults.map((fault) => `wave ${String(wave)}: ${fault}`);
  });
}

/** Returns what is wrong with a flock's rows and its sway. */
function shapeFaults({ rows, swayWidth }: FlockPlan): readonly string[] {
  const faults: string[] = [];
  if (rows.length > MOST_ROWS) faults.push(`${String(rows.length)} rows`);
  if (!isEven(rows)) faults.push(`a row not ${String(COLUMNS)} places wide`);
  const outermost = SKY_WIDTH / 2 - (COLUMNS - 1) / 2 - swayWidth;
  if (outermost < NEAREST_WALL + LEAST_CLEAR) {
    faults.push("sways too near a wall");
  }
  return faults;
}

/** Returns whether each of a flock's rows is as wide as a flock is, or its places don't line up. */
function isEven(rows: readonly string[]): boolean {
  return rows.every((row) => row.length === COLUMNS);
}

/** Returns what is wrong with the kinds in a flock: one that comes too soon, or too few or too many of one that touch. */
function kindFaults(plan: FlockPlan, wave: number): readonly string[] {
  const letters = plan.rows.join("").replaceAll(".", "");
  const faults = [...new Set(letters)].flatMap((letter) => {
    if (!isKeyOf(letter, LETTERS)) return [`no kind is "${letter}"`];
    const first = FIRST_WAVES[LETTERS[letter]];
    return first > wave
      ? [`a ${LETTERS[letter]} before wave ${String(first)}`]
      : [];
  });
  if (!isEven(plan.rows)) return faults;
  const touching = biggestGroupOf(plan);
  if (touching < FEWEST_TOUCHING || touching > MOST_TOUCHING) {
    faults.push(`${String(touching)} of a kind touch at the most`);
  }
  return faults;
}

/** Returns how many of one kind touch at the most, side to side or one over the other, as a jolt runs through them while the rows are in line. */
function biggestGroupOf({ rows }: FlockPlan): number {
  const letters = rows.join("");
  const size = { width: COLUMNS, height: rows.length };
  const groups = Array.from(letters, (letter, place) =>
    letter === "." ? 0 : groupAt(place, letters, size),
  );
  return Math.max(...groups);
}

/** Returns how many of the kind at a place of a flock's letters touch, it among them. */
function groupAt(place: number, letters: string, size: GridSize): number {
  // A set is read on through what is added to it on the way.
  const group = new Set([place]);
  for (const at of group) {
    for (const next of neighborsOf(at, size)) {
      if (letters.charAt(next) === letters.charAt(place)) group.add(next);
    }
  }
  return group.size;
}
