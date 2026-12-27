import { keysOf } from "@fz/core/records";
import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import { SPEEDS } from "../../rules/speed";
import { PINNED_TUNING } from "../../rules/tuning";
import { PLAYER_NAMES } from "../players/players";
import { CHECKS } from "./checks";
import { type LongGames, playLongGames } from "./long_games";

/** The seeds of each player's games at each speed, past those its figures are for. */
const SEEDS = Array.from({ length: 12 }, (_, at) => at + 101);

/** The numbers the games are played by. */
const NUMBERS = [
  { by: "the pinned numbers", tuning: PINNED_TUNING },
  {
    // By the pinned numbers a player jolts about 5 times a game, too few for
    // much to come in the way of its static as it runs on.
    by: "static that fills in a second",
    tuning: { ...PINNED_TUNING, staticMs: 1000 },
  },
];

/** Each player by each of those numbers. */
const SETS = PLAYER_NAMES.flatMap((player) =>
  NUMBERS.map((numbers) => ({ player, ...numbers })),
);

/** Each promise, by its name and what it says. */
const PROMISES = keysOf(CHECKS).map((check) => ({
  check,
  says: CHECKS[check].says,
}));

describe.each(SETS)(
  "the $player player's games by $by",
  ({ player, tuning }) => {
    let played: LongGames;

    beforeAll(() => {
      played = playLongGames(player, SEEDS, tuning);
    }, SIM_TIMEOUT_MS);

    it("all end", () => {
      expect(played.ended).toBe(SEEDS.length * SPEEDS.length);
    });

    it.each(PROMISES)("$says", ({ check }) => {
      expect(played.breaches[check]).toEqual([]);
    });
  },
);

describe("playLongGames", () => {
  it("says where a game broke a promise: its player, its seed, its speed and its step", () => {
    const { breaches } = playLongGames("New", [101], {
      ...PINNED_TUNING,
      pushMs: 60_000,
    });

    expect(breaches.wayOut).toEqual([
      expect.stringMatching(/^New from seed 101 at normal, step \d+: no push/),
      expect.stringMatching(/^New from seed 101 at slow, step \d+: no push/),
    ]);
  });
});
