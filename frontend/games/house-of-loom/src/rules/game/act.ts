// The game's rules' entry point: a game begun, and a tap dispatched to the
// part of the rules it belongs to. The dressing room's half lives in
// act_dressing.ts, the rooms' in act_rooms.ts, the visits' in act_visits.ts,
// the house card's in act_house.ts, the looks' in act_looks.ts, and the
// welcome's in act_welcome.ts; and a tap that leaves the house card lets go
// of the gift Liana told of there.

import type { Charge } from "../catalog/charges";
import type { CutId } from "../catalog/cuts";
import type { DyeId } from "../catalog/dyes";
import type { PatternId } from "../catalog/patterns";
import type { RoomId } from "../catalog/rooms";
import type { RoomThingId } from "../catalog/room_things";
import type { SpotId } from "../catalog/spots";
import type { ThingId, WardrobeId } from "../catalog/wardrobe";
import type { Decor, House } from "../house/decor";
import type { WishTurn } from "../judge/judged";
import { BARE, type Look, type Setting } from "../look/look";
import { NO_PROGRESS, cardLeft } from "../visits/progress";
import type { Kept } from "../visits/visit";
import { actInDressingRoom } from "./act_dressing";
import { type HouseTap, actOnHouse, isHouseTap } from "./act_house";
import { type LooksTap, actOnLooks, isLooksTap } from "./act_looks";
import { actInRoom, enterRoom } from "./act_rooms";
import { type VisitTap, actOnVisit, isVisitTap } from "./act_visits";
import { type WelcomeTap, actOnWelcome } from "./act_welcome";
import type { Tapped } from "./change";
import type { Game, Part } from "./game";
import { DRESSING_ROOM } from "./places";
import { NO_STEPS } from "./undo_steps";

export { isLocked } from "./act_dressing";

/** Describes a tap the page sends, in the dressing room, a room, on the house card, on a visit's cards or on the album. */
export type Tap =
  | WelcomeTap
  | VisitTap
  | HouseTap
  | LooksTap
  /** A thing's tile, which puts it on, or takes it off where it is worn. */
  | { readonly kind: "thing"; readonly id: ThingId }
  /** A cut's tile. */
  | { readonly kind: "cut"; readonly id: CutId }
  /** A dye's tile, on the fur's shelf. */
  | { readonly kind: "dye"; readonly id: DyeId }
  /** A pattern's tile. */
  | { readonly kind: "pattern"; readonly id: PatternId }
  /** A charge's tile. */
  | { readonly kind: "charge"; readonly id: Charge }
  /** A backdrop's tile, or a room's on the backdrop's shelf. */
  | { readonly kind: "backdrop"; readonly id: Setting }
  /** The open shelf's Nothing. */
  | { readonly kind: "nothing" }
  /** A swatch, which dyes what the open shelf has on. */
  | { readonly kind: "swatch"; readonly dye: DyeId }
  /** Shake off. */
  | { readonly kind: "shake" }
  /** Enter on the fuzzball, or C, which steps its charge a level; in a room, a hop. */
  | { readonly kind: "step" }
  /** The fuzzball held, its fur charging. */
  | { readonly kind: "hold" }
  /** The fuzzball let go at the level its hold reached, or the touch on it taken away at the charge it began at. */
  | { readonly kind: "letGo"; readonly reached: number }
  /** The fuzzball tapped, or let go too soon to charge. */
  | { readonly kind: "hop" }
  /** Restart. */
  | { readonly kind: "restart" }
  /** Undo. */
  | { readonly kind: "undo" }
  /** Another part's tab, which opens its shelf. */
  | { readonly kind: "shelf"; readonly part: Part }
  /** A room on the house card, which the player goes into. */
  | { readonly kind: "room"; readonly room: RoomId }
  /** A spot in the room, or in the room behind the fuzzball in the dressing room: its thing answers, where it does, and in a room its shelf opens. */
  | { readonly kind: "spot"; readonly spot: SpotId }
  /** Another spot's tab in a room, which opens its shelf. */
  | { readonly kind: "spotShelf"; readonly spot: SpotId }
  /** A room thing's tile, which puts it in its spot, or takes it out where it is there. */
  | { readonly kind: "roomThing"; readonly id: RoomThingId }
  /** Surprise me. */
  | { readonly kind: "surprise" }
  /** Dress up, in a room. */
  | { readonly kind: "dressUp" };

/** Describes a tap played inside the dressing room or a room. */
export type PlaceTap = Exclude<
  Tap,
  WelcomeTap | VisitTap | HouseTap | LooksTap | { readonly kind: "room" }
>;

/** Describes what a tap reads beside the game: what the player owns, what the request in play keeps, the random Surprise me draws from, and what a change of the look or the guest room does to the visit's wishes. */
export interface TapRules {
  /** The wardrobe's tiles the player owns, the rest locked, in the order they were owned in, as `ownedOf()` keeps them, since Surprise me draws in that order. */
  readonly owned: ReadonlySet<WardrobeId>;
  /** What the request in play keeps, none where no request is in play. */
  readonly keeps: readonly Kept[];
  /** Returns what a change of the look does to the wishes of the visit in play. */
  readonly turn: (was: Look, is: Look) => WishTurn;
  /** The room things the player owns, the rest's tiles locked. */
  readonly ownedRoomThings: ReadonlySet<RoomThingId>;
  /** The random Surprise me draws from, a number from 0 up to 1 each call. */
  readonly random: () => number;
  /** Returns what a change of the guest room does to the wishes of the guest staying in it, none where no guest is. */
  readonly roomTurn: (was: Decor, is: Decor) => WishTurn;
}

/** Returns a game begun: the plain fuzzball in the dressing room with the hats' shelf open, the house as it is handed, nothing played, and Liana's welcome waiting. */
export function gameBegun(house: House): Game {
  return {
    place: DRESSING_ROOM,
    look: BARE,
    house,
    visit: undefined,
    undo: NO_STEPS,
    progress: NO_PROGRESS,
    album: [],
    welcomed: false,
  };
}

/**
 * Returns a tap played, in the dressing room or a room, on the house card
 * or a visit's cards, or a room gone into from anywhere: the game it leads
 * to and what it changed, the game as it was where the tap was refused, or
 * null where the tap changes nothing where the player is. A tap that leaves
 * the house card lets go of the gift Liana told of there, but where the
 * card couldn't be shown.
 *
 * @throws {RangeError} Where Surprise me in the dressing room must draw a
 *   cut, a pattern or a backdrop and the player owns none of that kind,
 *   as `surpriseLook()` does.
 */
export function act(game: Game, tap: Tap, rules: TapRules): Tapped | null {
  const tapped = tapPlayed(game, tap, rules);
  if (tapped === null || tap.kind === "unshown") return tapped;
  if (!leavesCard(game, tapped.game)) return tapped;
  const { progress } = tapped.game;
  return { ...tapped, game: { ...tapped.game, progress: cardLeft(progress) } };
}

/** Returns whether a tap took the player from the house card to another place. */
function leavesCard(was: Game, is: Game): boolean {
  return was.place.kind === "houseCard" && is.place.kind !== "houseCard";
}

/** Returns a tap played, as `act()` plays it, before the house card is left. */
function tapPlayed(game: Game, tap: Tap, rules: TapRules): Tapped | null {
  const { place } = game;
  if (tap.kind === "welcome") return actOnWelcome(game, tap.answer);
  if (isVisitTap(tap)) return actOnVisit(game, tap);
  if (isHouseTap(tap)) return actOnHouse(game, tap);
  if (isLooksTap(tap)) return actOnLooks(game, tap, rules.turn);
  if (tap.kind === "room") return enterRoom(game, tap.room);
  if (place.kind === "room") return actInRoom(game, place, tap, rules);
  if (place.kind === "dressingRoom") {
    return actInDressingRoom(game, place, tap, rules);
  }
  return null;
}
