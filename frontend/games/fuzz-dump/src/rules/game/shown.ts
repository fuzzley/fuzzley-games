import type { Clump } from "../clumps/clump";
import type { ShapeId } from "../clumps/shapes";
import { type WaitingCounts, waitingOf } from "../crowd/counts";
import type { Tray } from "../tray/tray";
import type { Game } from "./game";
import { isMeterFull } from "./scoring";

/**
 * Describes what the view and the shell may read of a game: never the next
 * shape (C19).
 *
 * It is a picture of the game at one step, which the rules hand on anew as
 * the game changes, so a reader may keep it.
 */
export interface ShownGame {
  readonly tray: Tray;
  readonly clump: Clump | null;
  /** How many of each shape are still to come, the next among them. */
  readonly waiting: WaitingCounts;
  readonly pocket: ShapeId | null;
  /** Whether the pocket was used since the last clump came to rest. */
  readonly pocketUsed: boolean;
  readonly score: number;
  /** How many rows have cleared. */
  readonly rows: number;
  readonly level: number;
  /** The static in the meter. */
  readonly static: number;
  /** Whether the meter is full, so a shake may be made. */
  readonly meterFull: boolean;
  /** Whether the game was relaxed for any part of it (C14). */
  readonly relaxed: boolean;
  readonly over: boolean;
  /** Whether the clump in play lies on the pile with its settle counting down, which only the play's clock knows: never, for a game shown without it. */
  readonly settling: boolean;
}

/**
 * Returns what the view and the shell may read of a game as it stands, its
 * tray copied and its crowd counted, so the game may change on, its clump
 * settling as the play's clock says, or not, where none is given.
 */
export function shownGame(game: Game, settling = false): ShownGame {
  return {
    tray: [...game.tray],
    clump: game.clump,
    waiting: waitingOf(game),
    pocket: game.pocket,
    pocketUsed: game.pocketUsed,
    score: game.score,
    rows: game.rows,
    level: game.level,
    static: game.static,
    meterFull: isMeterFull(game.static),
    relaxed: game.relaxed,
    over: game.over,
    settling,
  };
}

/**
 * Returns whether the player may tuck the clump in play into the pocket:
 * once between rests, while the game goes on.
 *
 * It reads only what a `Game` holds too, so the rules check the pocket by
 * it as well.
 */
export function canPocket(
  game: Pick<ShownGame, "clump" | "pocketUsed" | "over">,
): boolean {
  return game.clump !== null && !game.pocketUsed && !game.over;
}

/**
 * Returns whether the player may shake the pile: once the meter is full,
 * while the game goes on.
 *
 * It reads only what a `Game` holds too, so the rules check a shake by it
 * as well.
 */
export function canShake(game: Pick<ShownGame, "static" | "over">): boolean {
  return isMeterFull(game.static) && !game.over;
}
