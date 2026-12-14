// A game as a bug report carries it, read back: over or under way, its
// fields read as a saved game's are, so a report loads back only a game
// this build can trust.

import { isRecord, unknownKey } from "@fz/core/json";
import { recordOf } from "@fz/core/records";
import type { Game } from "../game/game";
import { REPORTED_KEYS, type ReportedKey, readGame } from "./saved_game";

/** The fields a reported game holds, and no others. */
const REPORTED_FIELDS: Readonly<Record<ReportedKey, true>> = recordOf(
  REPORTED_KEYS,
  () => true,
);

/**
 * Returns the game a bug report carried, over or under way, read as
 * `readGame()` reads a saved game, where only a game that is over may
 * have no clump in play.
 *
 * @throws Error naming the first part that can't be trusted, such as
 *   `game.tray`: the game, a field it doesn't have, whether it is over, or
 *   a field `readGame()` names.
 */
export function readReportedGame(value: unknown): Game {
  if (!isRecord(value)) {
    throw untrustedPart("game");
  }
  const extra = unknownKey(value, REPORTED_FIELDS);
  if (extra !== null) {
    throw untrustedPart(`game.${extra}`);
  }
  const { over } = value;
  if (typeof over !== "boolean") {
    throw untrustedPart("game.over");
  }
  const game = readGame(value, over);
  if (typeof game === "string") {
    throw untrustedPart(`game.${game}`);
  }
  return game;
}

/** Returns the error a reported state throws for a part this build can't trust, naming it, such as `game.tray`. */
export function untrustedPart(part: string): Error {
  return new Error(`The game state's ${part} doesn't fit this build.`);
}
