// The house card's half of the game's rules: the card opened over where the
// player is, from House on the stage; closed, back where it was opened, or
// gone back from before it was shown; and its Dressing room gone to,
// which ends any visit in play, giving back the look and the house the
// player left at home, and begins the look's Undo afresh. The front door's
// Close and Dressing room do the same from the front door. A room on the
// card is the rooms' half's, and going to the front door the visits'.

import { isKeyOf } from "@fz/core/records";
import { visitLeft } from "./act_visits";
import type { Tapped } from "./change";
import type { Game } from "./game";
import { dressingRoomFrom, movedTo, overOf } from "./places";
import { lookStepsLetGo } from "./undo_steps";

/** Describes a tap that opens, closes or leaves the house card, or leaves the front door. */
export type HouseTap =
  /** House, on the stage's fourth corner or at H, which opens the house card over where the player is. */
  | { readonly kind: "house" }
  /** Close on the house card or the front door, or Esc, which goes back where it was come to over. */
  | { readonly kind: "close" }
  /** The house card not shown, as it couldn't be loaded or the player left while it loaded, which goes back where it was opened, Liana's news of a gift kept for the next time it shows. */
  | { readonly kind: "unshown" }
  /** The house card's Dressing room, or the front door's. */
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
 * Returns a tap on the house card or the front door, or on House, played:
 * the game it leads to and the move it made, or that it went back from a
 * card never shown, or null where it changes nothing, as House at the
 * card, or Close or the Dressing room away from both, or the house card
 * never shown away from it.
 */
export function actOnHouse(game: Game, tap: HouseTap): Tapped | null {
  const { place } = game;
  if (tap.kind === "house") {
    if (place.kind === "houseCard") return null;
    return movedTo(game, { kind: "houseCard", over: place });
  }
  const over = overOf(place);
  if (over === null) return null;
  switch (tap.kind) {
    case "close":
      return movedTo(game, over);
    case "unshown":
      if (place.kind !== "houseCard") return null;
      return { game: { ...game, place: over }, change: { kind: "unshown" } };
    case "dressingRoom": {
      const left = visitLeft(game);
      return movedTo(
        { ...left, undo: lookStepsLetGo(left.undo) },
        dressingRoomFrom(over),
      );
    }
  }
}
