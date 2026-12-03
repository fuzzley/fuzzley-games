// What one tap did, beside the game it led to: what a slot or a spot held
// and holds, the wishes it granted and broke, a tap refused, a room thing's
// answer, a visit begun or judged. The view builds a moment from it, and
// the announcer words it.

import type { VisitGift } from "@fz/dress-up/rules/visits";
import type { Judged, WishTurn } from "@fz/dress-up/rules/wishes";
import type { Charge } from "../catalog/charges";
import type { CutId } from "../catalog/cuts";
import type { DyeId } from "../catalog/dyes";
import type { PatternId } from "../catalog/patterns";
import type { RoomId } from "../catalog/rooms";
import type { Answer, RoomThingId } from "../catalog/room_things";
import type { WornSlot } from "../catalog/slots";
import type { SpotId } from "../catalog/spots";
import type { Decor, Placed } from "../house/decor";
import type { Clung, Look, Setting, Worn } from "../look/look";
import type { Gift, Kept, Visit } from "../visits/visit";
import type { Game, Part, Place } from "./game";

/** A part of a look a dye is put on: its fur, its pattern's second dye, a slot's thing, or the clinger that stuck last. */
export type DyedPart = "fur" | "second" | WornSlot | "clingers";

/** How a whole look or room changed at once: stepped back by Undo, started again, made over by Surprise me, or, for a look, worn again from the album. */
export type AllAtOnce = "undo" | "restart" | "surprise" | "album";

/** Describes why a tap did nothing: a tile still locked, a part of the look the visitor keeps, a clinger with no place free in the fur, or an album already full. */
export type Refusal =
  | { readonly why: "locked" }
  | { readonly why: "kept"; readonly kept: Kept }
  | { readonly why: "clingersFull" }
  | { readonly why: "albumFull" };

/** Describes what one tap did. */
export type Change =
  /** A slot's thing put on, swapped or taken off. */
  | {
      readonly kind: "wear";
      readonly slot: WornSlot;
      readonly was: Worn | undefined;
      readonly is: Worn | undefined;
      readonly wishes: WishTurn;
    }
  /** A clinger stuck in the fur, or every one of its kind taken off it. */
  | {
      readonly kind: "cling";
      /** The clinger stuck in, alone, or those of its kind taken off, in the order they stuck: more than one where Surprise me stuck a kind twice. */
      readonly clingers: readonly [Clung, ...Clung[]];
      readonly on: boolean;
      readonly wishes: WishTurn;
    }
  /** Every clinger shaken off. */
  | {
      readonly kind: "shake";
      readonly clingers: readonly Clung[];
      readonly wishes: WishTurn;
    }
  /** A part of the look given a dye. */
  | {
      readonly kind: "dye";
      readonly part: DyedPart;
      readonly was: DyeId;
      readonly is: DyeId;
      readonly wishes: WishTurn;
    }
  /** The fur given a cut. */
  | {
      readonly kind: "cut";
      readonly was: CutId;
      readonly is: CutId;
      readonly wishes: WishTurn;
    }
  /** The fur given a pattern. */
  | {
      readonly kind: "pattern";
      readonly was: PatternId;
      readonly is: PatternId;
      readonly wishes: WishTurn;
    }
  /** The fur's charge stepped up or calmed. */
  | {
      readonly kind: "charge";
      readonly was: Charge;
      readonly is: Charge;
      readonly wishes: WishTurn;
    }
  /** The look stood somewhere else. */
  | {
      readonly kind: "backdrop";
      readonly was: Setting;
      readonly is: Setting;
      readonly wishes: WishTurn;
    }
  /** The whole look changed at once. */
  | {
      readonly kind: "look";
      readonly how: AllAtOnce;
      readonly was: Look;
      readonly is: Look;
      readonly wishes: WishTurn;
    }
  /** A room's spot given a thing, or emptied. */
  | {
      readonly kind: "place";
      readonly room: RoomId;
      readonly spot: SpotId;
      readonly was: Placed | undefined;
      readonly is: Placed | undefined;
      readonly wishes: WishTurn;
    }
  /** A room's thing given a dye. */
  | {
      readonly kind: "tint";
      readonly room: RoomId;
      readonly spot: SpotId;
      readonly was: DyeId;
      readonly is: DyeId;
      readonly wishes: WishTurn;
    }
  /** A whole room changed at once. */
  | {
      readonly kind: "decor";
      readonly how: Exclude<AllAtOnce, "album">;
      readonly room: RoomId;
      readonly was: Decor;
      readonly is: Decor;
      readonly wishes: WishTurn;
    }
  /** A room's thing answering a tap. */
  | {
      readonly kind: "answer";
      readonly room: RoomId;
      readonly spot: SpotId;
      readonly thing: RoomThingId;
      readonly answer: Answer;
      /** Whether its light is on after the tap, where the tap switched one. */
      readonly lit: boolean | undefined;
    }
  /**
   * The fuzzball held, its fur charging from its charge until it is let go,
   * which ends in a charge where it reached another level, a hop where it
   * was let go too soon to charge, and a let go where neither.
   */
  | { readonly kind: "hold"; readonly from: Charge }
  /** The fuzzball let go at the charge it had, or the touch on it taken away, the hold ending with nothing changed. */
  | { readonly kind: "letGo" }
  /** The fuzzball hopping: tapped in a room, or let go too soon to charge. */
  | { readonly kind: "hop" }
  /** The look stood in the room the player was in, the player back in the dressing room. */
  | { readonly kind: "dressedUp"; readonly room: RoomId; readonly was: Setting }
  /** A picture taken of the look. */
  | { readonly kind: "picture" }
  /** The look kept in the album, its newest. */
  | { readonly kind: "kept" }
  /** A look kept deleted from the album. */
  | { readonly kind: "deleted" }
  /** Another part's shelf opened in the same place, the dressing room or a room. */
  | { readonly kind: "shelf"; readonly part: Part | SpotId }
  /** The player gone to another kind of place, or another room. */
  | { readonly kind: "moved"; readonly from: Place; readonly to: Place }
  /** The player back where the house card was opened, the card never shown. */
  | { readonly kind: "unshown" }
  /** Liana's welcome answered with nothing else changed: closed with no choice, or Just play at the house card already open, the player left where they are. */
  | { readonly kind: "welcomed" }
  /** A tap that did nothing, and why. */
  | { readonly kind: "refused"; readonly refusal: Refusal }
  /** A visit begun, the fuzzball before it, where one was in play, hopping off first. */
  | {
      readonly kind: "begin";
      readonly visit: Visit;
      readonly left: Look | undefined;
    }
  /** A visit judged as the player says it is done. */
  | {
      readonly kind: "judged";
      readonly visit: Visit;
      readonly judged: Judged;
      /** Its gift as its result shows it, where it shows one: new, woven by its first star, or the player's already, where every wish is granted. */
      readonly gift: VisitGift<Gift> | undefined;
    };

/** Describes a tap played: the game it led to, and what it did. */
export interface Tapped {
  readonly game: Game;
  readonly change: Change;
}
