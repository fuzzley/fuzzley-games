/**
 * Plays the bots' games in several processes at once, since a report plays
 * thousands of them.
 */

/** @import { ChildProcess } from "node:child_process" */
/** @import { Rules } from "./engine.mjs" */
/** @import { Player, Result } from "./bots.mjs" */
import { fork } from "node:child_process";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";

/**
 * @typedef {object} Batch Games for one process to play, one after another.
 * @property {Player} player
 * @property {number} seed The first game's seed, each later one's being 1 more.
 * @property {number} games How many to play.
 * @property {Partial<Rules>} rules
 * @property {number} minutes The most minutes to play of each.
 * @property {number} [waves] The most waves to play of each.
 */

/** The processes that play at once: at most half the machine's cores, so other work has the rest. */
export const HANDS = Math.max(1, Math.floor(availableParallelism() / 2));

/**
 * @typedef {object} Crew
 * @property {(batch: Batch) => Promise<Result[]>} play Has the next process that is free play
 *   a batch, and returns what each game came to.
 * @property {() => void} dismiss Ends the processes, once no batch is out.
 */

/**
 * Returns the error a batch fails with when no process is left to play it.
 *
 * @param {Batch} batch
 * @param {number | string | null} how The code or the signal its process ended with, if known.
 * @returns {Error}
 */
function ended(batch, how) {
  return new Error(
    `The process for ${batch.player.name}'s games from seed ${batch.seed} ended (${how ?? "earlier"}).`,
  );
}

/**
 * Starts the processes that play the games.
 *
 * @returns {Crew}
 */
export function hire() {
  /**
   * @typedef {object} Order A batch, and who waits on it.
   * @property {Batch} batch
   * @property {(results: Result[]) => void} done
   * @property {(why: Error) => void} failed
   */
  /** @type {Order[]} */
  const waiting = [];
  /** @type {Map<ChildProcess, Order | undefined>} Each process, with the order it is playing. */
  const hands = new Map();

  /** Gives each process that is free the next batch that waits. */
  const share = () => {
    for (const [hand, playing] of hands) {
      const next = playing ? undefined : waiting.shift();
      if (!next) continue;
      hands.set(hand, next);
      hand.send(next.batch);
    }
  };

  const script = fileURLToPath(new URL("./hand.mjs", import.meta.url));
  for (let count = 0; count < HANDS; count++) {
    const hand = fork(script);
    hands.set(hand, undefined);
    hand.on("message", (results) => {
      const order = hands.get(hand);
      hands.set(hand, undefined);
      share();
      order?.done(/** @type {Result[]} */ (results));
    });
    hand.on("exit", (code, signal) => {
      const order = hands.get(hand);
      hands.delete(hand);
      order?.failed(ended(order.batch, signal ?? code));
      if (hands.size > 0) return;
      for (const { batch, failed } of waiting.splice(0)) {
        failed(ended(batch, signal ?? code));
      }
    });
  }

  return {
    play: (batch) =>
      new Promise((done, failed) => {
        if (hands.size === 0) {
          failed(ended(batch, null));
          return;
        }
        waiting.push({ batch, done, failed });
        share();
      }),
    dismiss: () => {
      for (const hand of hands.keys()) hand.disconnect();
    },
  };
}
