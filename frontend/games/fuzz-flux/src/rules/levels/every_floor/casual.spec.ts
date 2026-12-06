import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import { CLEARS_ASKED, REPORT_API, askOf } from "../../../testing/report_api";
import { LEVELS, LEVEL_SETS, type LevelEntry } from "../levels";

/**
 * How many percentage points from what a level asks the casual player may
 * clear it on its 8 deals, rounded to whole times in 100 as the report
 * rounds them, so which deal comes up changes little.
 */
const LEEWAY = 4;

/**
 * Returns how many whole times in 100 the casual player clears a level on
 * its deals, dealt its own moves, in the games `yarn report:levels` plays
 * on each, rounded as the report's table rounds them.
 */
function clearsOf({ number, data }: LevelEntry): number {
  const games = data.deals.flatMap((seed) =>
    REPORT_API.casualGames({ level: number, moves: data.moves, seed }),
  );
  return Math.round(
    (games.filter(({ cleared }) => cleared).length * 100) / games.length,
  );
}

/** Returns what a set asks of its first level and of its last, or throws for a set that asks nothing. */
function firstAndLastAsks(set: string): { first: number; last: number } {
  const asks = CLEARS_ASKED[set] ?? [];
  const [first] = asks;
  const last = asks.at(-1);
  if (first === undefined || last === undefined) {
    throw new Error(`The set "${set}" asks nothing of its levels.`);
  }
  return { first, last };
}

/** Each set after the first, beside the set before it. */
const FOLLOWING = LEVEL_SETS.slice(1).map(({ id }, at) => [
  id,
  LEVEL_SETS[at]!.id,
]);

// Hold the casual player near each level's ask across its 8 deals so every
// deal plays close to the level's intended difficulty.
describe("every level's floor", { timeout: SIM_TIMEOUT_MS }, () => {
  it.each(LEVELS)(
    `lets the casual player clear level $number, $data.name, within ${String(LEEWAY)} points of what it asks, on its deals`,
    (entry) => {
      const asked = askOf(entry);

      const clears = clearsOf(entry);

      expect(
        Math.abs(clears - asked),
        `${String(clears)} times in 100, where it asks ${String(asked)}`,
      ).toBeLessThanOrEqual(LEEWAY);
    },
  );
});

// Keep each new set's opener noticeably easier than the previous set's finale:
// its ask must exceed the prior finale's by more than twice the 4-point leeway,
// so even at opposite ends of their bands (and rounding) the opener clears more
// often.
describe("the sets' asks", () => {
  it.each(FOLLOWING)(
    `ask more of %s's first level than of %s's last, by more than ${String(2 * LEEWAY)} points`,
    (set, before) => {
      const { first } = firstAndLastAsks(set);
      const { last } = firstAndLastAsks(before);

      expect(first - last).toBeGreaterThan(2 * LEEWAY);
    },
  );
});
