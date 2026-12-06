import { createRandom } from "@fz/core/random";
import { SIM_TIMEOUT_MS, described } from "@fz/core/testing";
import { randomGame } from "../../../testing/random_games";
import { ELEMENT_RULES, WIND_RULE } from "../../elements/element_rules";
import type { Level } from "../../levels/level";
import { LEVELS as GAME_LEVELS } from "../../levels/levels";
import { play } from "../play";

/** Every level of the four sets, in the order they are played. */
const LEVELS: readonly Level[] = GAME_LEVELS.map(({ data }) => data);

/** How many rounds of play() are timed, after one that warms the code up. */
const ROUNDS = 3;

// Printed, not held to a number, since a runner times nothing alike twice:
// targets a median under 100 µs and a p99 under 1 ms. The moves run on the
// game's own elements and wind so every element and wind turn take part.
describe("play's time", { timeout: SIM_TIMEOUT_MS }, () => {
  it("is printed at its median and 99th percentile over a random game on each deal of every level", () => {
    const random = createRandom(2026);
    const moves = LEVELS.flatMap((level) =>
      level.deals.flatMap((seed) =>
        randomGame(level, seed, random, ELEMENT_RULES, WIND_RULE),
      ),
    );
    const times: number[] = [];

    for (let round = 0; round <= ROUNDS; round++) {
      for (const { game, from, to } of moves) {
        const before = performance.now();
        play(game, from, to, ELEMENT_RULES, WIND_RULE);
        const time = performance.now() - before;
        if (round > 0) {
          times.push(time);
        }
      }
    }
    console.log(
      `play(): ${described(times)} over ${String(moves.length)} moves, a random game on each of ${String(LEVELS.length)} levels' deals`,
    );

    expect(times.length).toBe(moves.length * ROUNDS);
  });
});
