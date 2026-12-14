import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import {
  CHECK_CASES,
  LONG_GAME_LIMIT,
  LONG_GAME_SEEDS,
  type LongGames,
  playLongGames,
} from "./long_games";

/** The casual player's long games, played once for every spec to read. */
let played: LongGames;

beforeAll(() => {
  played = playLongGames("casual", LONG_GAME_SEEDS, LONG_GAME_LIMIT);
}, SIM_TIMEOUT_MS);

describe("the casual player's long games", () => {
  it("play 256 games, some to their end, watching a state as dealt and after each clump at least", () => {
    expect({
      games: played.games,
      someEnded: played.ended > 0,
      watched: played.states >= played.games + played.clumps,
    }).toEqual({ games: 256, someEnded: true, watched: true });
  });

  it.each(CHECK_CASES)("$says", ({ check }) => {
    expect(played.breaches[check]).toEqual([]);
  });
});
