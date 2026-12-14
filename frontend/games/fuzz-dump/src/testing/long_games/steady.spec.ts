import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import {
  CHECK_CASES,
  LONG_GAME_LIMIT,
  LONG_GAME_SEEDS,
  type LongGames,
  playLongGames,
} from "./long_games";

/** The steady player's long games, played once for every spec to read. */
let played: LongGames;

beforeAll(() => {
  played = playLongGames("steady", LONG_GAME_SEEDS, LONG_GAME_LIMIT);
}, SIM_TIMEOUT_MS);

describe("the steady player's long games", () => {
  it("play 256 games, watching a state as dealt and after each clump at least", () => {
    expect({
      games: played.games,
      watched: played.states >= played.games + played.clumps,
    }).toEqual({ games: 256, watched: true });
  });

  it.each(CHECK_CASES)("$says", ({ check }) => {
    expect(played.breaches[check]).toEqual([]);
  });
});
