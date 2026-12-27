import { createRandom } from "@fz/core/random";
import { type Field, steerField, stepField } from "../../rules/field/field";
import { Bot } from "./bot";
import type { Player } from "./players";

/**
 * Plays a field on as a player would, to its end or to a step of its game,
 * its dice rolled from the field's seed.
 *
 * A game played from its start is the same each time from the same seed, at
 * the same speed and by the same numbers.
 *
 * @param lastStep The step it stops after, counted from the game's start.
 * @param onStep Hears each step once it is taken.
 */
export function playOn(
  field: Field,
  player: Player,
  lastStep: number,
  onStep: () => void = () => undefined,
): void {
  const bot = new Bot(player, createRandom(diceSeedOf(field.seed)));
  while (!field.over && field.steps < lastStep) {
    steerField(field, bot.steer(field));
    stepField(field);
    onStep();
  }
}

/** Returns the seed of a player's own dice in the game a seed starts, by which the pinned figures' were rolled. */
function diceSeedOf(seed: number): number {
  return seed * 7919 + 13;
}
