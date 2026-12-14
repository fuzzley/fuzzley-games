import { SIM_TIMEOUT_MS, described } from "@fz/core/testing";
import { type Game, newGame } from "../../rules/game/game";
import type { RestRecord } from "../../rules/game/records";
import { rest } from "../../rules/game/rest";
import { FIELD_RULES, type Field, createField } from "../../rules/play/field";
import { stepOf } from "../../rules/play/steps";
import { PINNED_TIMING } from "../../rules/timing";
import { seededDice } from "../players/dice";
import { choiceOf } from "../players/places";
import { playGame } from "../players/play";
import { PLAYERS } from "../players/players";

/** The seeds of the casual player's games whose states are timed. */
const SEEDS = Array.from({ length: 20 }, (_, place) => place + 1);

/** The most clumps each of those games plays. */
const LIMIT = 150;

/** How many times each state is timed, after one that warms the code up. */
const ROUNDS = 3;

/** How many steps each state's field is moved on, timed together: the most a frame takes. */
const STEPS = PINNED_TIMING.maxStepsPerFrame;

/** Describes the states of the casual player's games in which a clump is in play, each kept twice. */
interface StatesInPlay {
  /** Each state as play left it, the clump where it came in: what a step is timed on. */
  readonly asLeft: readonly Game[];
  /** Each state with its clump set where the careful player would have it come to rest: what a rest is timed on. */
  readonly resting: readonly Game[];
}

/** Returns a copy of each state of the casual player's games in which a clump is in play, as play left it and with the clump set where it comes to rest. */
function statesInPlay(): StatesInPlay {
  const asLeft: Game[] = [];
  const resting: Game[] = [];
  for (const seed of SEEDS) {
    const game = newGame(seed);
    const keep = (): void => {
      const { clump } = game;
      const place =
        clump === null || game.over
          ? null
          : choiceOf(game, clump.shape, 1, () => 0);
      if (place !== null) {
        asLeft.push(structuredClone(game));
        resting.push({ ...structuredClone(game), clump: place.clump });
      }
    };
    keep();
    playGame(game, PLAYERS.casual, seededDice(seed), LIMIT, keep);
  }
  return { asLeft, resting };
}

/**
 * Returns how long a function takes on what is made afresh from each
 * state, in milliseconds, over the rounds after one that warms the code
 * up, each made outside the time.
 *
 * @param each How many of what is timed the function does, which its time
 *   is divided by.
 */
function timesOn<T>(
  states: readonly Game[],
  make: (state: Game) => T,
  each: number,
  timed: (made: T) => void,
): number[] {
  const times: number[] = [];
  for (let round = 0; round <= ROUNDS; round++) {
    for (const state of states) {
      const made = make(state);
      const before = performance.now();
      timed(made);
      const time = performance.now() - before;
      if (round > 0) {
        times.push(time / each);
      }
    }
  }
  return times;
}

/** The states of the casual player's games with a clump in play, found once for every spec. */
let states: StatesInPlay = { asLeft: [], resting: [] };

beforeAll(() => {
  states = statesInPlay();
}, SIM_TIMEOUT_MS);

// Printed, not held to a number, since a runner times nothing alike twice;
// each spec holds only that it timed what it set out to.
describe("a rest's and a step's time", { timeout: SIM_TIMEOUT_MS }, () => {
  it("is timed on states found in the casual player's games", () => {
    expect(states.resting.length).toBeGreaterThan(0);
  });

  it("is printed for a rest, at its median and 99th percentile, over every state of the casual player's games", () => {
    const copyOf = (state: Game): Game => structuredClone(state);
    const records: (RestRecord | null)[] = [];

    const times = timesOn(states.resting, copyOf, 1, (game) => {
      records.push(rest(game));
    });

    console.log(
      `rest(): ${described(times)} over ${String(states.resting.length)} states of ${String(SEEDS.length)} games`,
    );
    expect(records.filter((record) => record === null)).toEqual([]);
  });

  it(`is printed for a step, at its median and 99th percentile, over ${String(STEPS)} steps from every state of the casual player's games`, () => {
    const fields: Field[] = [];
    const fieldOf = (state: Game): Field => {
      const field = createField(structuredClone(state), PINNED_TIMING);
      fields.push(field);
      return field;
    };

    const times = timesOn(states.asLeft, fieldOf, STEPS, (field) => {
      for (let step = 0; step < STEPS; step++) {
        FIELD_RULES.step(field);
      }
    });

    console.log(
      `FIELD_RULES.step(): ${described(times)}, each the mean of ${String(STEPS)} steps from one of ${String(states.asLeft.length)} states`,
    );
    expect(fields.filter((field) => field.now !== stepOf(STEPS))).toEqual([]);
  });
});
