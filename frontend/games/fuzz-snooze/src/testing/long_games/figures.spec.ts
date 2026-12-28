// What the players' games come to, pinned to the digit, so a change to how
// the rules play a whole game, or to how a player plays one, shows here. A
// figure changes only with a rule, a number or a player changed at the owner's
// word, never to let this spec pass.

import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import { type Field, layOut } from "../../rules/field/field";
import figures from "../../rules/golden/figures.json";
import { SPEEDS, type Speed } from "../../rules/speed";
import { stepsIn } from "../../rules/stepper";
import { PINNED_TUNING } from "../../rules/tuning";
import { playOn } from "../players/play";
import { PLAYERS, PLAYER_NAMES, type PlayerName } from "../players/players";

/** The seeds of each player's games at each speed. */
const SEEDS = Array.from({ length: 20 }, (_, at) => at + 1);

/** The most steps a game was given, which none needed. */
const MOST_STEPS = stepsIn(figures.minutes * 60_000);

/** Each player at each speed. */
const CASES = SPEEDS.flatMap((speed) =>
  PLAYER_NAMES.map((player) => ({ player, speed })),
);

/** Returns a player's game from a seed at a speed, played to its end. */
function gameOf(player: PlayerName, speed: Speed, seed: number): Field {
  const field = layOut(seed, speed, PINNED_TUNING);
  playOn(field, PLAYERS[player], MOST_STEPS);
  if (!field.over) throw new Error(`Seed ${String(seed)} never ended.`);
  return field;
}

/** Returns what a game came to, under the names the figures' columns have. */
function figuresOf({
  seed,
  wave,
  steps,
  score,
  tally,
}: Field): Readonly<Record<string, number>> {
  return { ...tally, seed, wave, steps, score };
}

describe("the players' figures", () => {
  it.each(CASES)(
    "are what the $player player's games at $speed come to",
    ({ player, speed }) => {
      const games = SEEDS.map((seed) => figuresOf(gameOf(player, speed, seed)));

      const rows = games.map((game) =>
        figures.columns.map((column) => game[column]),
      );
      expect(rows).toEqual(figures[speed][player]);
    },
    SIM_TIMEOUT_MS,
  );
});
