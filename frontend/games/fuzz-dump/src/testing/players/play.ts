// How a player plays a clump, and a whole game, as the design's sketch's
// players do, roll for roll of the same dice: a shake where the pile is
// high or full of holes, the pocket where it pays, then the place it
// chooses, a column off where it slips.

import type { Clump } from "../../rules/clumps/clump";
import { SHAPES } from "../../rules/clumps/shapes";
import type { Game } from "../../rules/game/game";
import { usePocket } from "../../rules/game/pocket";
import type { RestRecord, ShakeRecord } from "../../rules/game/records";
import { drop } from "../../rules/game/rest";
import { shake } from "../../rules/game/shake";
import { canShake } from "../../rules/game/shown";
import { fits } from "../../rules/tray/landing";
import { heights, holes } from "../../rules/tray/pile";
import { COLUMNS, ROWS, SKY_ROWS } from "../../rules/tray/tray";
import type { Dice } from "./dice";
import { type Place, choiceOf } from "./places";
import type { Player } from "./players";

/** Describes one thing a player did to a game, with what the rules recorded of it: a shake, the pocket, or a drop. */
export type Action =
  | { readonly type: "shake"; readonly record: ShakeRecord }
  | { readonly type: "pocket" }
  | { readonly type: "drop"; readonly record: RestRecord };

/** Hears each thing a player does, once it is done, the game as it left it. */
export type ActionListener = (action: Action) => void;

/** Describes what a game a player played came to. */
export interface Tally {
  /** How many clumps came to rest. */
  readonly clumps: number;
  /** How many rows cleared. */
  readonly rows: number;
  readonly level: number;
  readonly score: number;
  readonly shakes: number;
  /** Whether it ended, rather than reaching the limit of clumps. */
  readonly over: boolean;
}

/** How few rows the pile may leave clear under the rim before a player shakes it. */
const ROWS_LEFT_TO_SHAKE = 4;

/** How much less than the clump in play's place a player's place for the shape in the pocket must cost, and more, for it to swap them. */
const SWAP_SAVING = 0.5;

/** The chance that a clump that slips lands a column to the left, rather than the right. */
const SLIP_LEFT = 0.5;

/** Returns whether a player would shake a game's pile now: where it holds as many holes as the tray has columns, or stands within `ROWS_LEFT_TO_SHAKE` rows of the rim. */
export function wantsShake(game: Game): boolean {
  const highest = Math.max(...heights(game.tray));
  return (
    holes(game.tray) >= COLUMNS ||
    highest >= ROWS - SKY_ROWS - ROWS_LEFT_TO_SHAKE
  );
}

/**
 * Plays one clump of a game as a player would, and returns what its rest
 * did, or null where the game was over already or ended in the pocket.
 *
 * The player shakes first where it may and wants to. One that pockets
 * swaps for the shape in the pocket where the place it chooses for that
 * costs more than `SWAP_SAVING` less, or the clump has none, and tucks the
 * clump into an empty pocket only where the place it chose would leave
 * more holes, or it has none, since what comes in for it is unseen. Then
 * it sets the clump above the sky at the place it chose, or a column off
 * where it slips and has room, and drops it; one with no place drops it
 * from where it is.
 *
 * @param onAction Hears each thing it does, once done.
 */
export function playClump(
  game: Game,
  player: Player,
  dice: Dice,
  onAction: ActionListener = () => undefined,
): RestRecord | null {
  if (game.over || game.clump === null) {
    return null;
  }
  if (player.shakes && canShake(game) && wantsShake(game)) {
    const record = shake(game);
    if (record !== null) {
      onAction({ type: "shake", record });
    }
  }
  const chosen = choiceOf(game, game.clump.shape, player.care, dice);
  const place = player.pockets
    ? pocketed(game, player, dice, chosen, onAction)
    : chosen;
  if (place === undefined) {
    return null;
  }
  if (place !== null) {
    game.clump = slipped(game, player, dice, place);
  }
  const record = drop(game);
  if (record !== null) {
    onAction({ type: "drop", record });
  }
  return record;
}

/**
 * Plays a game to its end, or to a limit of clumps come to rest, as a
 * player would, and returns what it came to.
 *
 * @param onAction Hears each thing the player does, once done.
 */
export function playGame(
  game: Game,
  player: Player,
  dice: Dice,
  limit: number,
  onAction: ActionListener = () => undefined,
): Tally {
  while (game.clumps < limit) {
    const record = playClump(game, player, dice, onAction);
    if (record === null || record.over) {
      break;
    }
  }
  return {
    clumps: game.clumps,
    rows: game.rows,
    level: game.level,
    score: game.score,
    shakes: game.shakes,
    over: game.over,
  };
}

/**
 * Uses the pocket where a player that pockets would, and returns the place
 * it then sets the clump in play at, null for none, or undefined where the
 * game ended in the pocket.
 */
function pocketed(
  game: Game,
  player: Player,
  dice: Dice,
  chosen: Place | null,
  onAction: ActionListener,
): Place | null | undefined {
  if (game.pocketUsed) {
    return chosen;
  }
  if (game.pocket !== null) {
    const swapped = choiceOf(game, game.pocket, player.care, dice);
    if (
      swapped === null ||
      (chosen !== null && swapped.cost >= chosen.cost - SWAP_SAVING)
    ) {
      return chosen;
    }
    return tucked(game, onAction) === null ? undefined : swapped;
  }
  if (chosen !== null && holes(chosen.tray) <= holes(game.tray)) {
    return chosen;
  }
  const clump = tucked(game, onAction);
  return clump === null
    ? undefined
    : choiceOf(game, clump.shape, player.care, dice);
}

/** Tucks the clump in play into the pocket, and returns the clump that came in for it, or null where the game ended. */
function tucked(game: Game, onAction: ActionListener): Clump | null {
  usePocket(game);
  onAction({ type: "pocket" });
  return game.over ? null : game.clump;
}

/**
 * Returns the clump a player sets above the sky for a place: at its turn
 * and column, or, where a roll under the player's slip at the game's level
 * says it slips, a column to one side or the other where it has room
 * there.
 */
function slipped(game: Game, player: Player, dice: Dice, place: Place): Clump {
  const { shape, turn, at } = place.clump;
  const y = -SHAPES[shape].box;
  const chance = player.slip + player.slipPerLevel * (game.level - 1);
  if (dice() < chance) {
    const off: Clump = {
      shape,
      turn,
      at: { x: at.x + (dice() < SLIP_LEFT ? -1 : 1), y },
    };
    if (fits(game.tray, off)) {
      return off;
    }
  }
  return { shape, turn, at: { x: at.x, y } };
}
