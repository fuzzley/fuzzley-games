import type { Clump } from "../clumps/clump";
import type { ShapeId } from "../clumps/shapes";
import { dealNext } from "../crowd/deal";
import { type Cell, emptyTray } from "../tray/tray";
import { bringIn } from "./arrival";

/**
 * Describes a game under way, which the rules change in place: the tray, the
 * clump in play, the crowd and the shape chosen from it, the pocket, the
 * score and its counts, and the seed its draws come from.
 *
 * Nothing but the rules reads it: the view and the shell read what the
 * rules show of it, which never names the next shape (C19).
 */
export interface Game {
  /** Each of the tray's 128 places, by `indexOf()`, the sky's first. */
  readonly tray: (Cell | null)[];
  /** The clump in play, or none; a game that is over keeps one only where it found no room to come to rest. */
  clump: Clump | null;
  /** The shapes still to come this round besides `next`, in the order the deal draws from. */
  crowd: ShapeId[];
  /** The shape chosen from the crowd to come in next, which no player is shown (C19). */
  next: ShapeId;
  /** The shape tucked in the pocket, or none. */
  pocket: ShapeId | null;
  /** Whether the pocket was used since the last clump came to rest. */
  pocketUsed: boolean;
  score: number;
  /** How many rows have cleared. */
  rows: number;
  level: number;
  /** The static in the meter. */
  static: number;
  /** How many clumps have come to rest. */
  clumps: number;
  /** How many shakes the player has made. */
  shakes: number;
  /** How many holes shakes have closed. */
  holesShaken: number;
  /** The id the next fuzzball to come to rest takes, from 1 (C18). */
  nextId: number;
  /** The seed the game's draws come from. */
  readonly seed: number;
  /** How many numbers the game has drawn from its seed, so a game taken up draws on from where it was. */
  draws: number;
  /** Whether the game was relaxed for any part of it, which nothing clears before it ends (C14). */
  relaxed: boolean;
  over: boolean;
}

/**
 * Returns a new game from a seed: an empty tray, the first clump drawn from
 * a crowd of level 1's set and in play in the sky, and the next drawn from
 * what is left.
 */
export function newGame(seed: number): Game {
  const game: Game = {
    tray: emptyTray(),
    clump: null,
    crowd: [],
    // The crowd's first draw takes its place before the game is handed on.
    next: "stick-3",
    pocket: null,
    pocketUsed: false,
    score: 0,
    rows: 0,
    level: 1,
    static: 0,
    clumps: 0,
    shakes: 0,
    holesShaken: 0,
    nextId: 1,
    seed,
    draws: 0,
    relaxed: false,
    over: false,
  };
  game.next = dealNext(game);
  bringIn(game);
  return game;
}
