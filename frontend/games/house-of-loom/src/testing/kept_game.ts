// A game as storage keeps it, each tap played by the rules, for the scripts
// under `tools/` to hand a page to take up: `check-layout.mjs` checks the
// layout over it, and `capture-screenshots.mjs` shows it. A page takes it
// up as every load does, the visit in play and any card left. It plays taps as
// the rules play them, so it is held as the rules are (eslint.config.js),
// to their fence.

import { createXorshift } from "@fz/core/random";
import { type Tap, act, gameBegun } from "../rules/game/act";
import type { Game, Progress } from "../rules/game/game";
import {
  SAVED_GAME_VERSION,
  type SavedGame,
  savedGameOf,
} from "../rules/game/saved_game";
import { tapRulesOf } from "../rules/game/tap_rules";
import { NEW_HOUSE } from "../rules/house/new_house";
import {
  ALBUM_VERSION,
  type SavedAlbum,
  savedAlbumOf,
} from "../rules/look/album";
import { GUESTS } from "../rules/visits/guests";
import { NO_PROGRESS } from "../rules/visits/progress";
import { REQUESTS } from "../rules/visits/requests";
import { PROGRESS_VERSION } from "../rules/visits/saved_progress";
import { keyOf } from "../rules/visits/visit";

/** Describes a game to keep: how far the player has come, and the taps played since the game began. */
export interface KeptGame {
  /** How many requests, from the first, the player has granted in full, each giving its 3 stars and its gift. */
  readonly granted: number;
  /** How many guests, from the first, the player has granted in full, each giving its 3 stars and its gift; none where left out. */
  readonly grantedGuests?: number;
  /** Each tap played, in the order played, on the game begun with that progress. */
  readonly taps: readonly Tap[];
}

/** Describes a game as storage keeps it, each part as the shell writes it under its own key: the game, and the progress and the album kept apart. */
export interface StoredGame {
  readonly game: SavedGame & { readonly version: number };
  readonly progress: Progress & { readonly version: number };
  readonly album: SavedAlbum & { readonly version: number };
}

/** The seed of the random a tap that draws, such as Surprise me, draws from, so a game kept is the same every time. */
const SEED = 1;

/**
 * Returns a game as storage keeps it, for a page to take up: begun with
 * Liana's welcome answered, as a player who has played a while has it,
 * the first requests, and the first guests, granted in full, and each tap
 * played by the rules, as the player's taps are, with what that progress
 * owns, the looks Keep this look kept in the album.
 *
 * @throws {Error} For more requests or guests granted than the game has,
 *   and for a tap the rules refuse or that changes nothing, which no
 *   player's game keeps.
 */
export function keptGame(kept: KeptGame): StoredGame {
  const guests = kept.grantedGuests ?? 0;
  if (kept.granted > REQUESTS.length) {
    throw new Error(
      `The game has ${String(REQUESTS.length)} requests, not ${String(kept.granted)} to grant.`,
    );
  }
  if (guests > GUESTS.length) {
    throw new Error(
      `The game has ${String(GUESTS.length)} guests, not ${String(guests)} to grant.`,
    );
  }
  const progress = progressOf(kept.granted, guests);
  const game = tapsPlayed(
    { ...gameBegun(NEW_HOUSE), progress, welcomed: true },
    kept.taps,
  );
  return {
    game: { ...savedGameOf(game), version: SAVED_GAME_VERSION },
    progress: { ...game.progress, version: PROGRESS_VERSION },
    album: { ...savedAlbumOf(game.album), version: ALBUM_VERSION },
  };
}

/**
 * Returns a game with each tap played on it by the rules, in turn, as the
 * player's taps are, a tap that draws, such as Surprise me, drawing from
 * the seeded random, so it plays the same every time.
 *
 * @throws {Error} For a tap the rules refuse or that changes nothing,
 *   which no player's game keeps.
 */
export function tapsPlayed(game: Game, taps: readonly Tap[]): Game {
  const random = createXorshift(SEED);
  let played = game;
  for (const [index, tap] of taps.entries()) {
    const said = `Tap ${String(index + 1)}, ${JSON.stringify(tap)},`;
    const tapped = act(played, tap, tapRulesOf(played, random));
    if (tapped === null) throw new Error(`${said} changes nothing.`);
    const { change } = tapped;
    if (change.kind === "refused") {
      throw new Error(`${said} is refused: ${change.refusal.why}.`);
    }
    played = tapped.game;
  }
  return played;
}

/** Returns the progress of a player who has granted so many requests and so many guests in full, each from the first. */
function progressOf(granted: number, guests: number): Progress {
  const stars = [...REQUESTS.slice(0, granted), ...GUESTS.slice(0, guests)].map(
    ({ data }) => [keyOf(data), 3] as const,
  );
  return { ...NO_PROGRESS, stars: Object.fromEntries(stars) };
}
