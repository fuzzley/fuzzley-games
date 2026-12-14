import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import { newGame } from "../../rules/game/game";
import figures from "../../rules/golden/figures.json";
import { seededDice } from "../players/dice";
import { type Tally, playGame } from "../players/play";
import { PLAYERS, PLAYER_NAMES, type PlayerName } from "../players/players";

/** Returns what a player's game of a seed came to, played as figures.json's were: to its end or the figures' limit, the dice seeded by the seed times the figures' dice. */
function tallyOf(player: PlayerName, seed: number): Tally {
  return playGame(
    newGame(seed),
    PLAYERS[player],
    seededDice(seed * figures.dice),
    figures.limit,
  );
}

describe("the players' figures", { timeout: SIM_TIMEOUT_MS }, () => {
  it.each(PLAYER_NAMES)(
    "are pinned for seeds 1 to 20 of the %s player",
    (player) => {
      const seeds = figures.players[player].map((row) => row[0]);

      expect(seeds).toEqual(
        Array.from({ length: 20 }, (_, place) => place + 1),
      );
    },
  );

  describe.each(PLAYER_NAMES)("of the %s player", (player) => {
    it.each(figures.players[player])(
      "are the sketch's for seed %i: %i rows, %i clumps and %i shakes",
      (seed, rows, clumps, shakes) => {
        const tally = tallyOf(player, seed);

        expect({
          rows: tally.rows,
          clumps: tally.clumps,
          shakes: tally.shakes,
        }).toEqual({ rows, clumps, shakes });
      },
    );
  });
});
