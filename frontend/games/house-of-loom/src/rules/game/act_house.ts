// The house card's half of the game's rules: the card opened over where the
// player is, from House in the bar; closed, back where it was opened, or
// gone back from before it was shown; and its Dressing room gone to,
// which ends any visit in play and begins the look's Undo afresh, as the
// design's act() has it. A room on the card is the rooms' half's, and the
// front door the visits'.

import { isKeyOf } from "@fz/core/records";
import { stepsOf } from "@fz/core/undo";
import type { Tapped } from "./change";
import { type Game, UNDO_DEPTH } from "./game";
import { dressingRoomFrom, movedTo, placeShown } from "./places";

/** Describes a tap that opens, closes or leaves the house card. */
export type HouseTap =
  /** House, in the bar, which opens the house card over where the player is. */
  | { readonly kind: "house" }
  /** Close on the house card, or Esc, which goes back where it was opened. */
  | { readonly kind: "close" }
  /** The house card not shown, as it couldn't be loaded or the player left while it loaded, which goes back where it was opened, Liana's news of a gift kept for the next time it shows. */
  | { readonly kind: "unshown" }
  /** The house card's Dressing room. */
  | { readonly kind: "dressingRoom" };

/** The kinds of a tap that opens, closes or leaves the house card. */
const HOUSE_TAPS = {
  house: true,
  close: true,
  unshown: true,
  dressingRoom: true,
} as const satisfies Readonly<Record<HouseTap["kind"], true>>;

/** Returns whether a tap is one that opens, closes or leaves the house card. */
export function isHouseTap(tap: { readonly kind: string }): tap is HouseTap {
  return isKeyOf(tap.kind, HOUSE_TAPS);
}

/**
 * Returns a tap on the house card, or on House, played: the game it leads
 * to and the move it made, or that it went back from a card never shown,
 * or null where it changes nothing, as House at the card, or Close or the
 * Dressing room away from it.
 */
export function actOnHouse(game: Game, tap: HouseTap): Tapped | null {
  const { place } = game;
  if (tap.kind === "house") {
    if (place.kind === "houseCard") return null;
    return movedTo(game, { kind: "houseCard", over: place });
  }
  if (place.kind !== "houseCard") return null;
  const over = placeShown(place);
  if (tap.kind === "close") return movedTo(game, over);
  if (tap.kind === "unshown") {
    return { game: { ...game, place: over }, change: { kind: "unshown" } };
  }
  const { undo } = game;
  return movedTo(
    { ...game, visit: undefined, undo: { ...undo, look: stepsOf(UNDO_DEPTH) } },
    dressingRoomFrom(over),
  );
}
