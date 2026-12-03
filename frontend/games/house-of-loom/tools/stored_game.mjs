/**
 * What the scripts store for a page to take up: a game kept by the rules
 * through `src/testing/kept_game.ts`, as the game stores one.
 * `capture-screenshots.mjs` shows a request in play (`BEACH_DAY`), and
 * `check-layout.mjs` checks the layout over a dressed fuzzball (`DRESSED`),
 * the parlor (`IN_PARLOR`), the house card (`AT_HOUSE`), a request in play
 * (`IN_REQUEST`) and its result (`BEANIE_ON`), the front door's card
 * (`AT_FRONT_DOOR`), a guest in its room (`IN_GUEST`) and Looks over an
 * album that holds all it keeps (`ALBUM_FULL`).
 */
import { join } from "node:path";
import { importThroughVite } from "@fz/dev/script";

/**
 * A game the scripts keep for a page to take up, as `keptGame()` in
 * `src/testing/kept_game.ts` takes one: how many requests the player has
 * granted in full, from the first, and how many guests, none where left
 * out, and each tap played since the game began, as the rules write a tap.
 *
 * `tools/stored_game.spec.ts` holds the game's `keptGame()` to it, and
 * each stored game below to the rules' taps.
 *
 * @typedef {object} KeptGame
 * @property {number} granted
 * @property {number} [grantedGuests]
 * @property {readonly object[]} taps
 */

/**
 * A game as storage keeps it, as `keptGame()` returns it: the game, the
 * progress and the album, each as the shell writes it under its own key.
 *
 * @typedef {object} StoredGame
 * @property {object} game
 * @property {object} progress
 * @property {object} album
 */

const ROOT = join(import.meta.dirname, "..");

/**
 * Where the game keeps the game in play, the progress and the album:
 * copies of `SAVED_GAME_KEY`, `PROGRESS_KEY` and `ALBUM_KEY` in
 * `src/app/play/saved_game.service.ts`, the shell's, which the scripts'
 * entry, fenced as the rules are, can't import.
 */
export const SAVED_GAME_KEY = "house-of-loom-game";
export const PROGRESS_KEY = "house-of-loom-progress";
export const ALBUM_KEY = "house-of-loom-album";

/**
 * The fuzzball of the design's `room-phone-dark` mock, dressed in the
 * dressing room with every slot filled: violet, cut in tufts, tipped in
 * gold, with a Static charge; the crown, the round glasses, the bow tie,
 * the rosy cheeks and the cushion; a star, a heart and a bow stuck in the
 * fur; at a party, with the clingers' shelf open, where Shake off and the
 * swatches show beside the tiles. The player has granted the first 12
 * requests, as the mock's has, so each thing is theirs and a few tiles are
 * gifts to come. Its taps are each as the rules write a tap, held to them
 * where `tools/stored_game.spec.ts` hands them to `keptGame()`.
 */
export const DRESSED = /** @type {const} */ ({
  granted: 12,
  taps: [
    { kind: "shelf", part: "cut" },
    { kind: "cut", id: "tufts" },
    { kind: "shelf", part: "dye" },
    { kind: "dye", id: "violet" },
    { kind: "shelf", part: "pattern" },
    { kind: "pattern", id: "tips" },
    { kind: "swatch", dye: "gold" },
    { kind: "shelf", part: "charge" },
    { kind: "charge", id: 2 },
    { kind: "shelf", part: "face" },
    { kind: "thing", id: "cheeks" },
    { kind: "shelf", part: "hat" },
    { kind: "thing", id: "crown" },
    { kind: "shelf", part: "glasses" },
    { kind: "thing", id: "roundSpecs" },
    { kind: "shelf", part: "neck" },
    { kind: "thing", id: "bowTie" },
    { kind: "shelf", part: "seat" },
    { kind: "thing", id: "cushion" },
    { kind: "shelf", part: "backdrop" },
    { kind: "backdrop", id: "party" },
    { kind: "shelf", part: "clingers" },
    { kind: "thing", id: "star" },
    { kind: "thing", id: "heart" },
    { kind: "thing", id: "bow" },
  ],
});

/**
 * A game with the design's request 2, "Beach day", in play, as the
 * `request-phone-dark` mock has it but on the beach: the coral fuzzball
 * the request brings, in a sun hat and shades, so all 3 of its wishes are
 * granted, with the hats' shelf open. The player has granted the first
 * request, so it is open.
 */
export const BEACH_DAY = /** @type {const} */ ({
  granted: 1,
  taps: [
    { kind: "visit", visit: "request:beach-day" },
    { kind: "thing", id: "sunHat" },
    { kind: "shelf", part: "glasses" },
    { kind: "thing", id: "shades" },
    { kind: "shelf", part: "backdrop" },
    { kind: "backdrop", id: "beach" },
    { kind: "shelf", part: "hat" },
  ],
});

/**
 * A game begun, gone into the parlor as the house card goes into it: the
 * room as a game finds it, every spot holding a thing, the furniture's
 * shelf open with its swatches, a button over each spot.
 */
export const IN_PARLOR = /** @type {const} */ ({
  granted: 0,
  taps: [{ kind: "room", room: "parlor" }],
});

/**
 * A game begun, the house card opened over the dressing room, as House in
 * the bar opens it.
 */
export const AT_HOUSE = /** @type {const} */ ({
  granted: 0,
  taps: [{ kind: "house" }],
});

/**
 * A game with the design's request 21, "Guess what I like", in play as
 * the player begins it, its 3 wishes and their chips in the top panel and
 * Done beside them, the hats' shelf open: a request with a secret wish,
 * as the `request-phone-dark` and `done-*` mocks have.
 */
export const IN_REQUEST = /** @type {const} */ ({
  granted: 20,
  taps: [{ kind: "visit", visit: "request:guess-what-i-like" }],
});

/**
 * A game with the same request in play, its hat granted with a beanie, so
 * Done gives its first star and the result shows the gift off the loom,
 * as the `done-one-star-phone-light` mock has. The page presses Done.
 */
export const BEANIE_ON = /** @type {const} */ ({
  granted: 20,
  taps: [
    { kind: "visit", visit: "request:guess-what-i-like" },
    { kind: "thing", id: "beanie" },
  ],
});

/**
 * A game at the front door, opened from the house card over the dressing
 * room, its first 13 requests granted: the first set's row of 9 tiles
 * given in full, the second's given in part, its next open and the rest
 * locked, and the last 2 sets locked, as the `requests-phone-light` mock
 * has it.
 */
export const AT_FRONT_DOOR = /** @type {const} */ ({
  granted: 13,
  taps: [{ kind: "house" }, { kind: "frontDoor" }],
});

/**
 * A game with the design's guest 4, "Stargazer", staying in the guest
 * room, as the `guest-wide-dark` mock has it but in blue: starry walls, a
 * moon window, a star mobile and a star rug, the walls and the rug dyed
 * blue to match, so all 3 of its wishes are granted, and the rug's shelf
 * open with its swatches; a room with its spots' buttons under the top
 * panel's 3 chips and Done. The mock's walls and rug are violet, the
 * guest's own fur, which the layout check would take for the fuzzball's.
 * The player has granted the first 3 guests, so it is open.
 */
export const IN_GUEST = /** @type {const} */ ({
  granted: 0,
  grantedGuests: 3,
  taps: [
    { kind: "visit", visit: "guest:stargazer" },
    { kind: "roomThing", id: "starsWall" },
    { kind: "spotShelf", spot: "walls" },
    { kind: "swatch", dye: "blue" },
    { kind: "roomThing", id: "moonWindow" },
    { kind: "roomThing", id: "starMobile" },
    { kind: "roomThing", id: "starRug" },
    { kind: "spotShelf", spot: "rug" },
    { kind: "swatch", dye: "blue" },
  ],
});

/**
 * A game in the dressing room with 24 looks kept, all the album keeps,
 * each a look Surprise me rolled from what the first 12 requests' gifts
 * own, kept with Keep this look, so Looks shows 8 rows of pictures under
 * Keep this look and scrolls inside itself. Restart, the fur's charge as
 * a game begins and the plain backdrop then leave the last fuzzball rolled
 * wearing nothing on the stage, its fur no fuller than a new game's, so
 * the layout check finds the fur alone under its button, on the hats'
 * shelf.
 */
export const ALBUM_FULL = /** @type {const} */ ({
  granted: 12,
  taps: [
    ...Array.from(
      { length: 24 },
      () => /** @type {const} */ ([{ kind: "surprise" }, { kind: "keep" }]),
    ).flat(),
    { kind: "restart" },
    { kind: "shelf", part: "charge" },
    { kind: "charge", id: 1 },
    { kind: "shelf", part: "backdrop" },
    { kind: "backdrop", id: "plain" },
    { kind: "shelf", part: "hat" },
  ],
});

/**
 * Returns what the scripts take from the game's own code, `keptGame()` in
 * `src/testing/kept_game.ts`, loaded through Vite.
 *
 * @returns {Promise<(kept: KeptGame) => StoredGame>}
 */
export async function loadKeptGame() {
  const module = await importThroughVite(
    join(ROOT, "src/testing/kept_game.ts"),
    ROOT,
  );
  return /** @type {(kept: KeptGame) => StoredGame} */ (module["keptGame"]);
}

/**
 * Returns a game kept by the rules as a page's storage holds it: the game,
 * the progress and the album, each as JSON under the key the shell keeps
 * it under.
 *
 * @template {KeptGame} K
 * @param {(kept: K) => StoredGame} keep `keptGame()`.
 * @param {K} kept
 * @returns {Record<string, string>}
 */
export function storedGame(keep, kept) {
  const { game, progress, album } = keep(kept);
  return {
    [SAVED_GAME_KEY]: JSON.stringify(game),
    [PROGRESS_KEY]: JSON.stringify(progress),
    [ALBUM_KEY]: JSON.stringify(album),
  };
}
