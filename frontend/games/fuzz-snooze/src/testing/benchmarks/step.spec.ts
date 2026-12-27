import { SIM_TIMEOUT_MS, described } from "@fz/core/testing";
import {
  type Field,
  layOut,
  steerField,
  stepField,
} from "../../rules/field/field";
import { stepsIn } from "../../rules/stepper";
import { PINNED_TUNING } from "../../rules/tuning";
import type { Steer } from "../../rules/you/steer";
import { MOST_STEPS } from "../long_games/long_games";
import { playOn } from "../players/play";
import { PLAYERS, PLAYER_NAMES, type PlayerName } from "../players/players";

/** The seed of the game that warms the code up, which isn't counted. */
const WARM_UP_SEED = 201;

/** The seeds of each player's games that are timed. */
const SEEDS = [202, 203, 204, 205];

/** How many steps are timed together, a second of play, since one alone is too short for the clock. */
const STEPS_TIMED = stepsIn(1000);

/** Describes a game timed as a player played it, and then as the same steering was played again with no one to think of it. */
interface TimedGame {
  readonly played: Field;
  readonly replayed: Field;
  /** How long a step took in each second of play, in milliseconds, with its player's thinking and the keeping of its steering. */
  readonly withPlayer: readonly number[];
  /** How long the step alone took. */
  readonly alone: readonly number[];
}

/** Times a player's game from a seed, to its end. */
function timedGame(player: PlayerName, seed: number): TimedGame {
  const played = layOut(seed, "normal", PINNED_TUNING);
  const replayed = layOut(seed, "normal", PINNED_TUNING);
  const steers: Steer[] = [];
  const withPlayer = timesOf(played, (stepped) => {
    playOn(played, PLAYERS[player], MOST_STEPS, () => {
      steers.push({ ...played.steer });
      stepped();
    });
  });
  const alone = timesOf(replayed, (stepped) => {
    for (const steer of steers) {
      steerField(replayed, steer);
      stepField(replayed);
      stepped();
    }
  });
  return { played, replayed, withPlayer, alone };
}

/**
 * Returns how long a step took, on average, in each whole second of a game,
 * in milliseconds.
 *
 * @param play Plays the game, and calls back after each step.
 */
function timesOf(field: Field, play: (stepped: () => void) => void): number[] {
  const times: number[] = [];
  let since = performance.now();
  play(() => {
    if (field.steps % STEPS_TIMED > 0) return;
    const now = performance.now();
    times.push((now - since) / STEPS_TIMED);
    since = now;
  });
  return times;
}

// Printed, not held to a number, since a runner times nothing alike twice.
describe("a step's time", () => {
  it.each(PLAYER_NAMES)(
    "is printed over the %s player's games, with the player and without",
    (player) => {
      timedGame(player, WARM_UP_SEED);

      const games = SEEDS.map((seed) => timedGame(player, seed));

      const alone = games.flatMap((game) => game.alone);
      const withPlayer = games.flatMap((game) => game.withPlayer);
      console.log(
        `A step of the ${player} player's games: ${described(alone)}; with the player, ${described(withPlayer)}, each the mean of a second's, over ${String(alone.length)} seconds of ${String(SEEDS.length)} games`,
      );
      for (const { played, replayed, ...times } of games) {
        const seconds = Math.floor(played.steps / STEPS_TIMED);
        expect(played.over).toBe(true);
        // A log is told from every other by what makes its records.
        expect({ ...replayed, events: played.events }).toEqual(played);
        expect(times.withPlayer).toHaveLength(seconds);
        expect(times.alone).toHaveLength(seconds);
      }
    },
    SIM_TIMEOUT_MS,
  );
});
