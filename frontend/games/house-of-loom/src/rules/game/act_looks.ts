// The looks' and the picture's half of the game's rules, as the design's
// act() plays its Looks card and Picture: in the dressing room, the look
// shown kept as the album's newest, or refused where the album holds the
// most it keeps; a look kept put on again, the whole look changed at once
// with a step kept for Undo; and a look kept deleted. In the dressing room
// and in a room, a picture taken of the stage at rest, which changes
// nothing in the game. While a request is in play, it keeps its own look
// to be judged, so no look is put on from the album then.

import { isKeyOf } from "@fz/core/records";
import { withStep } from "@fz/core/undo";
import { deleteLook, keepLook } from "@fz/dress-up/rules/album";
import { ALBUM_MOST } from "../look/album";
import type { Look } from "../look/look";
import type { TapRules } from "./act";
import type { Tapped } from "./change";
import { type Game, requestInPlay } from "./game";
import { overOf } from "./places";

/** Describes a tap on the album, or on Picture. */
export type LooksTap =
  /** Keep this look, which keeps the look shown as the album's newest. */
  | { readonly kind: "keep" }
  /** A look kept, by its place in the album, oldest first, which puts it on again. */
  | { readonly kind: "wearKept"; readonly at: number }
  /** A look kept deleted, once the player has said to, by its place in the album, oldest first. */
  | { readonly kind: "deleteKept"; readonly at: number }
  /** Picture, which takes a picture of the stage at rest. */
  | { readonly kind: "picture" };

/** The kinds of a tap on the album, or on Picture. */
const LOOKS_TAPS = {
  keep: true,
  wearKept: true,
  deleteKept: true,
  picture: true,
} as const satisfies Readonly<Record<LooksTap["kind"], true>>;

/** Returns whether a tap is one on the album, or on Picture. */
export function isLooksTap(tap: { readonly kind: string }): tap is LooksTap {
  return isKeyOf(tap.kind, LOOKS_TAPS);
}

/**
 * Returns a tap on the album, played in the dressing room: the look kept,
 * or the album full refused; a look kept put on, with what it did to the
 * visit's wishes and a step kept for Undo; or a look kept deleted. Returns
 * a tap on Picture, in the dressing room or a room, as a picture taken,
 * the game as it was. Returns null where the rules don't take it: the
 * album anywhere but the dressing room, Picture on a card, at a place the
 * album holds no look, and a look put on while a request is in play.
 */
export function actOnLooks(
  game: Game,
  tap: LooksTap,
  turn: TapRules["turn"],
): Tapped | null {
  if (tap.kind === "picture") return pictureTaken(game);
  if (game.place.kind !== "dressingRoom") return null;
  const { look, album, undo } = game;
  switch (tap.kind) {
    case "keep": {
      const kept = keepLook(album, look, ALBUM_MOST);
      if (kept === null) {
        return {
          game,
          change: { kind: "refused", refusal: { why: "albumFull" } },
        };
      }
      return { game: { ...game, album: kept }, change: { kind: "kept" } };
    }
    case "wearKept": {
      const is: Look | undefined = album[tap.at];
      if (is === undefined || requestInPlay(game) !== undefined) return null;
      return {
        game: {
          ...game,
          look: is,
          undo: { ...undo, look: withStep(undo.look, look) },
        },
        change: {
          kind: "look",
          how: "album",
          was: look,
          is,
          wishes: turn(look, is),
        },
      };
    }
    case "deleteKept": {
      const left = deleteLook(album, tap.at);
      if (left === null) return null;
      return { game: { ...game, album: left }, change: { kind: "deleted" } };
    }
  }
}

/** Returns a picture taken of the stage at rest, the game as it was, in the dressing room or a room, or null on a card come to over one, which stands over the stage. */
function pictureTaken(game: Game): Tapped | null {
  return overOf(game.place) === null
    ? { game, change: { kind: "picture" } }
    : null;
}
