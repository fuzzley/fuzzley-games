// A game as storage keeps it, each tap played by the rules, for the scripts
// under `tools/` to hand a page to take up: `check-layout.mjs` checks the
// layout over it, and `capture-screenshots.mjs` shows it. It plays taps as
// the rules play them, so it is held as the rules are (eslint.config.js),
// to their fence.

import { type Tap, act, gameBegun } from "../rules/game/act";
import type { Game, Progress } from "../rules/game/game";
import {
  SAVED_GAME_VERSION,
  type SavedGame,
  savedGameOf,
} from "../rules/game/saved_game";
import { tapRulesOf } from "../rules/game/tap_rules";
import { NEW_HOUSE } from "../rules/house/new_house";
import { NO_PROGRESS } from "../rules/visits/progress";
import { REQUESTS } from "../rules/visits/requests";
import { PROGRESS_VERSION } from "../rules/visits/saved_progress";
import { keyOf } from "../rules/visits/visit";
import { seeded } from "./dice";

/** Describes a game to keep: how far the player has come, and the taps played since the game began. */
export interface KeptGame {
  /** How many requests, from the first, the player has granted in full, each giving its 3 stars and its gift. */
  readonly granted: number;
  /** Each tap played, in the order played, on the game begun with that progress. */
  readonly taps: readonly Tap[];
}

/** Describes a game as storage keeps it, each part as the shell writes it under its own key: the game, and the progress kept apart. */
export interface StoredGame {
  readonly game: SavedGame & { readonly version: number };
  readonly progress: Progress & { readonly version: number };
}

/** The seed of the random a tap that draws, such as Surprise me, draws from, so a game kept is the same every time. */
const SEED = 1;

/**
 * Returns a game as storage keeps it, for a page to take up: begun with
 * the first requests granted in full, and each tap played by the rules,
 * as the player's taps are, with what that progress owns.
 *
 * @throws {Error} For more requests granted than the game has, and for a
 *   tap the rules refuse or that changes nothing, which no player's game
 *   keeps.
 */
export function keptGame(kept: KeptGame): StoredGame {
  if (kept.granted > REQUESTS.length) {
    throw new Error(
      `The game has ${String(REQUESTS.length)} requests, not ${String(kept.granted)} to grant.`,
    );
  }
  const progress = progressOf(kept.granted);
  const random = seeded(SEED);
  let game: Game = { ...gameBegun(NEW_HOUSE), progress };
  for (const [index, tap] of kept.taps.entries()) {
    const said = `Tap ${String(index + 1)}, ${JSON.stringify(tap)},`;
    const tapped = act(game, tap, tapRulesOf(game, random));
    if (tapped === null) throw new Error(`${said} changes nothing.`);
    const { change } = tapped;
    if (change.kind === "refused") {
      throw new Error(`${said} is refused: ${change.refusal.why}.`);
    }
    game = tapped.game;
  }
  return {
    game: { ...savedGameOf(game), version: SAVED_GAME_VERSION },
    progress: { ...game.progress, version: PROGRESS_VERSION },
  };
}

/** Returns the progress of a player who has granted so many requests in full, from the first, and played no guest. */
function progressOf(granted: number): Progress {
  const stars = REQUESTS.slice(0, granted).map(
    ({ data }) => [keyOf(data), 3] as const,
  );
  return { ...NO_PROGRESS, stars: Object.fromEntries(stars) };
}
