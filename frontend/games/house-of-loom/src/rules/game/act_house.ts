// The house card's half of the game's rules: the card opened over where the
// player is, from House in the bar; closed, back where it was opened, or
// gone back from before it was shown; and its Dressing room gone to,
// which ends any visit in play and begins the look's Undo afresh, as the
// design's act() has it. The front door's Close and Dressing room do the
// same from the front door. A room on the card is the rooms' half's, and
// going to the front door the visits'.

import { isKeyOf } from "@fz/core/records";
import { stepsOf } from "@fz/core/undo";
import type { Tapped } from "./change";
import { type Away, type Game, type Place, UNDO_DEPTH } from "./game";
import { DRESSING_ROOM, dressingRoomFrom, movedTo, placeShown } from "./places";

/** Describes a tap that opens, closes or leaves the house card, or leaves the front door. */
export type HouseTap =
  /** House, in the bar, which opens the house card over where the player is. */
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
      const { undo } = game;
      return movedTo(
        {
          ...game,
          visit: undefined,
          undo: { ...undo, look: stepsOf(UNDO_DEPTH) },
        },
        dressingRoomFrom(placeShown(over)),
      );
    }
  }
}

/** Returns the place the house card or the front door was come to over, which its Close goes back to, or null away from both. */
function overOf(place: Place): Away | null {
  switch (place.kind) {
    case "houseCard":
    case "frontDoor":
      return place.over ?? DRESSING_ROOM;
    case "dressingRoom":
    case "room":
      return null;
  }
}
