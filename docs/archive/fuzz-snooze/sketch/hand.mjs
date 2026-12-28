/**
 * Plays each batch of games `crew.mjs` sends this process, and sends back what
 * they came to.
 */

/** @import { Batch } from "./crew.mjs" */
import { play } from "./bots.mjs";

process.on("message", (message) => {
  const { player, seed, games, rules, minutes, waves } = /** @type {Batch} */ (
    message
  );
  const results = Array.from({ length: games }, (_, game) =>
    play(player, seed + game, rules, minutes, waves),
  );
  process.send?.(results);
});
