import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import {
  CHECK_CASES,
  LONG_GAME_LIMIT,
  LONG_GAME_SEEDS,
  type LongGames,
  playLongGames,
} from "./long_games";

/** The careful player's long games, played once for every spec to read. */
let played: LongGames;

beforeAll(() => {
  played = playLongGames("careful", LONG_GAME_SEEDS, LONG_GAME_LIMIT);
}, SIM_TIMEOUT_MS);

describe("the careful player's long games", () => {
  it("play 256 games, each to the limit of clumps, watching a state as dealt and after each clump at least", () => {
    expect({
      games: played.games,
      clumps: played.clumps,
      watched: played.states >= played.games + played.clumps,
    }).toEqual({ games: 256, clumps: 256 * LONG_GAME_LIMIT, watched: true });
  });

  it.each(CHECK_CASES)("$says", ({ check }) => {
    expect(played.breaches[check]).toEqual([]);
  });
});
