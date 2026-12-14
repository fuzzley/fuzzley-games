import { clearRows, rowFall, tumble } from "../tray/falls";
import { fits, lowered } from "../tray/landing";
import { fullRows, holes } from "../tray/pile";
import type { Game } from "./game";
import { levelUp } from "./levels";
import type { ShakeRecord } from "./records";
import { SHAKE_ROW_POINTS } from "./scoring";
import { canShake } from "./shown";

/**
 * Shakes the pile, spending the whole meter, and returns what that did, or
 * null where the meter isn't full or the game is over.
 *
 * The clump in play stays where it is, unless the pile now covers it, when
 * it is lifted clear.
 */
export function shake(game: Game): ShakeRecord | null {
  if (!canShake(game)) {
    return null;
  }
  const holesBefore = holes(game.tray);
  const falls = tumble(game.tray);
  const rows = fullRows(game.tray);
  const cleared = clearRows(game.tray, rows);
  const settle = rowFall(game.tray, rows);
  const score = rows.length * SHAKE_ROW_POINTS * game.level;
  game.score += score;
  game.rows += rows.length;
  levelUp(game);
  game.static = 0;
  game.shakes += 1;
  game.holesShaken += holesBefore;
  liftClear(game);
  return { falls, rows, cleared, settle, score, holesBefore };
}

/** Lifts the clump in play a row at a time until it has room, where the pile covers it. */
function liftClear(game: Game): void {
  let { clump } = game;
  while (clump !== null && !fits(game.tray, clump)) {
    clump = lowered(clump, -1);
    game.clump = clump;
  }
}
