// The dressing room's half of the game's rules: a game begun, and a tap in
// the dressing room played to the next game and what it changed. A tile
// still locked is refused, then a tap on a shelf the request in play
// keeps; each change of the look keeps a step for Undo, and says what it
// did to the visit's wishes; and a thing in the room the look stands in
// answers a tap, as in its room. The rooms' half beside it: a room gone into,
// and a tap in a room played on its decor as the house's rules have it,
// each change keeping a step in the room's own Undo, and saying what it
// did to the wishes of a guest staying in the guest room. The visits' half,
// in act_visits.ts, begins, judges and moves on from a visit, the house
// card's, in act_house.ts, opens and closes the card, the looks', in
// act_looks.ts, keeps, puts on and deletes the album's looks, and the
// welcome's, in act_welcome.ts, answers Liana's welcome; and a tap that
// leaves the house card lets go of the gift Liana told of there.

import { type UndoSteps, withStep } from "@fz/core/undo";
import { NO_TURN, type WishTurn } from "@fz/dress-up/rules/wishes";
import { isBackdropId } from "../catalog/backdrops";
import type { Charge } from "../catalog/charges";
import type { CutId } from "../catalog/cuts";
import type { DyeId } from "../catalog/dyes";
import type { PatternId } from "../catalog/patterns";
import type { RoomId } from "../catalog/rooms";
import type { RoomThingId } from "../catalog/room_things";
import { isWornSlot } from "../catalog/slots";
import type { SpotId } from "../catalog/spots";
import { type ThingId, WARDROBE, type WardrobeId } from "../catalog/wardrobe";
import type { Decor, House } from "../house/decor";
import { answerTap, clearSpot, placeThing, tintSpot } from "../house/decorate";
import { GUEST_ROOM, guestInPlay } from "../house/guest_room";
import type { Redecorated } from "../house/redecorated";
import { restartRoom } from "../house/restart";
import { roomStoodIn } from "../house/room_backdrop";
import { surpriseRoom } from "../house/surprise";
import { undoRoom } from "../house/undo";
import { standOn } from "../look/backdrop";
import {
  chargeFur,
  cutFur,
  dyeFur,
  patternFur,
  springCharge,
  stepCharge,
} from "../look/fur";
import { refusedIfKept } from "../look/keeps";
import { BARE, type Look, type Setting, roomSetting } from "../look/look";
import { restart } from "../look/restart";
import { type Restyled, refused } from "../look/restyled";
import { ownedByKind, surpriseLook } from "../look/surprise";
import { undoLook } from "../look/undo";
import { shakeOffAll, swatch, takeOff, wear } from "../look/wear";
import { NO_PROGRESS, cardLeft } from "../visits/progress";
import type { Kept } from "../visits/visit";
import { type HouseTap, actOnHouse, isHouseTap } from "./act_house";
import { type LooksTap, actOnLooks, isLooksTap } from "./act_looks";
import { type VisitTap, actOnVisit, isVisitTap, visitLeft } from "./act_visits";
import { type WelcomeTap, actOnWelcome } from "./act_welcome";
import type { Tapped } from "./change";
import { type Game, type Part, type Place, requestInPlay } from "./game";
import { DRESSING_ROOM, movedTo, roomEntered } from "./places";
import { NO_STEPS, roomStepsLetGo } from "./undo_steps";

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
  const { place, look } = game;
  if (tap.kind === "welcome") return actOnWelcome(game, tap.answer);
  if (isVisitTap(tap)) return actOnVisit(game, tap);
  if (isHouseTap(tap)) return actOnHouse(game, tap);
  if (isLooksTap(tap)) return actOnLooks(game, tap, rules.turn);
  if (tap.kind === "room") return enterRoom(game, tap.room);
  if (place.kind === "room") return actInRoom(game, place, tap, rules);
  if (place.kind !== "dressingRoom") return null;
  switch (tap.kind) {
    case "shelf":
      if (tap.part === place.part) return null;
      return {
        game: { ...game, place: { ...place, part: tap.part } },
        change: { kind: "shelf", part: tap.part },
      };
    case "hold": {
      const kept = refusedIfKept(look, "charge", rules.keeps);
      if (kept !== null) return restyled(game, kept, rules);
      return { game, change: { kind: "hold", from: look.charge } };
    }
    case "letGo": {
      // Kept fur refused the hold, so its let go changes nothing.
      const kept = refusedIfKept(look, "charge", rules.keeps);
      const sprung = kept === null ? springCharge(look, tap.reached) : null;
      if (sprung === null) return { game, change: { kind: "letGo" } };
      return restyled(game, sprung, rules);
    }
    case "hop": {
      // Kept fur refused the hold, so its tap changes nothing.
      const kept = refusedIfKept(look, "charge", rules.keeps);
      return kept === null ? { game, change: { kind: "hop" } } : null;
    }
    case "undo": {
      const undone = undoLook(look, game.undo.look);
      if (undone === null) return null;
      const undo = { ...game.undo, look: undone.steps };
      return restyled(game, undone.restyled, rules, undo);
    }
    case "spot":
      return backdropAnswered(game, tap.spot);
    // A room's taps.
    case "spotShelf":
    case "roomThing":
    case "dressUp":
      return null;
    default: {
      const played = restyle(look, place.part, tap, rules, arrivedOf(game));
      return played === null ? null : restyled(game, played, rules);
    }
  }
}

/** Returns a tap that changes the look played on it, refused where its tile is locked or its shelf kept, or null where it changes nothing. */
function restyle(
  look: Look,
  open: Part,
  tap: Exclude<
    Tap,
    | WelcomeTap
    | VisitTap
    | HouseTap
    | LooksTap
    | {
        readonly kind:
          | "shelf"
          | "hold"
          | "letGo"
          | "hop"
          | "undo"
          | "room"
          | "spot"
          | "spotShelf"
          | "roomThing"
          | "dressUp";
      }
  >,
  rules: TapRules,
  arrived: Look | undefined,
): Restyled | null {
  const { owned, keeps } = rules;
  if (isLocked(tap, owned)) return refused(look, { why: "locked" });
  switch (tap.kind) {
    case "thing":
      return (
        refusedIfKept(look, WARDROBE[tap.id].slot, keeps) ?? wear(look, tap.id)
      );
    case "cut":
      return refusedIfKept(look, "cut", keeps) ?? cutFur(look, tap.id);
    case "dye":
      return refusedIfKept(look, "dye", keeps) ?? dyeFur(look, tap.id);
    case "pattern":
      return refusedIfKept(look, "pattern", keeps) ?? patternFur(look, tap.id);
    case "charge":
      return refusedIfKept(look, "charge", keeps) ?? chargeFur(look, tap.id);
    case "step":
      return refusedIfKept(look, "charge", keeps) ?? stepCharge(look);
    case "backdrop":
      return standOn(look, tap.id);
    case "nothing":
      return isWornSlot(open)
        ? (refusedIfKept(look, open, keeps) ?? takeOff(look, open))
        : null;
    case "swatch":
      return refusedIfKept(look, open, keeps) ?? swatch(look, open, tap.dye);
    case "shake":
      return shakeOffAll(look);
    case "restart":
      return restart(look, arrived);
    case "surprise":
      // A roll that lands on the look shown plays all the same, keeping a
      // step for Undo, as the design's act() does.
      return surpriseLook(look, {
        owned: ownedByKind(owned),
        arrived,
        keeps,
        random: rules.random,
      });
  }
}

/** Returns the look the request in play arrived in, or none where no request is in play. */
function arrivedOf(game: Game): Look | undefined {
  return requestInPlay(game)?.arrived;
}

/** Returns whether a tap is on a tile the player doesn't own yet: a thing's, a cut's, a pattern's or a backdrop's, since a dye, a charge and a room are never locked. */
export function isLocked(tap: Tap, owned: ReadonlySet<WardrobeId>): boolean {
  const tile = wardrobeTileOf(tap);
  return tile !== null && !owned.has(tile);
}

/** Returns the wardrobe's tile a tap is on, or null for a tap on none. */
function wardrobeTileOf(tap: Tap): WardrobeId | null {
  switch (tap.kind) {
    case "thing":
      return tap.id;
    case "cut":
      return `cut:${tap.id}`;
    case "pattern":
      return `pattern:${tap.id}`;
    case "backdrop":
      return isBackdropId(tap.id) ? `backdrop:${tap.id}` : null;
    default:
      return null;
  }
}

/**
 * Returns a game with a tap on its look played: refused, the game as it
 * was, or the look changed, with what the change did to the visit's
 * wishes and Undo's steps, which keep the look it changed from but for
 * Undo's own.
 */
function restyled(
  game: Game,
  { look, change }: Restyled,
  rules: TapRules,
  undo?: Game["undo"],
): Tapped {
  if (change.kind === "refused") return { game, change };
  const steps = undo ?? {
    ...game.undo,
    look: withStep(game.undo.look, game.look),
  };
  return {
    game: { ...game, look, undo: steps },
    change: { ...change, wishes: rules.turn(game.look, look) },
  };
}

/** Describes the player in a room, with the part whose shelf is open. */
type InRoom = Extract<Place, { readonly kind: "room" }>;

/**
 * Returns the player gone into a room from wherever they are, the
 * furniture's shelf open, the room's steps for Undo begun afresh and any
 * visit in play ended, giving back the look and the house the player left
 * at home, or null where they are in that room already, not under the
 * house card, where the card's tile for the room they are in closes it
 * instead.
 */
function enterRoom(game: Game, room: RoomId): Tapped | null {
  const { place } = game;
  if (place.kind === "room" && place.room === room) return null;
  const left = visitLeft(game);
  return movedTo(
    { ...left, undo: roomStepsLetGo(left.undo, room) },
    roomEntered(room),
  );
}

/**
 * Returns a tap in a room played: the game it leads to and what it
 * changed, the game as it was where a locked tile was refused, or null
 * where the tap changes nothing or is the dressing room's.
 */
function actInRoom(
  game: Game,
  place: InRoom,
  tap: Exclude<
    Tap,
    WelcomeTap | VisitTap | HouseTap | LooksTap | { readonly kind: "room" }
  >,
  rules: TapRules,
): Tapped | null {
  const { room, part } = place;
  const decor = game.house[room];
  switch (tap.kind) {
    case "spotShelf":
      if (tap.spot === part) return null;
      return {
        game: { ...game, place: { ...place, part: tap.spot } },
        change: { kind: "shelf", part: tap.spot },
      };
    case "spot":
      return spotTapped(game, place, tap.spot, rules);
    case "roomThing":
      if (!rules.ownedRoomThings.has(tap.id)) {
        return {
          game,
          change: { kind: "refused", refusal: { why: "locked" } },
        };
      }
      return roomTapped(game, room, placeThing(decor, tap.id), rules);
    case "nothing":
      return roomTapped(game, room, clearSpot(decor, part), rules);
    case "swatch":
      return roomTapped(game, room, tintSpot(decor, part, tap.dye), rules);
    case "restart":
      return roomTapped(game, room, restartRoom(decor), rules);
    case "surprise": {
      const rolled = surpriseRoom(decor, rules.ownedRoomThings, rules.random);
      return roomTapped(game, room, rolled, rules);
    }
    case "undo": {
      const undone = undoRoom(decor, game.undo.rooms[room]);
      if (undone === null) return null;
      return redecorated(game, room, undone.redecorated, rules, undone.steps);
    }
    case "hop":
    case "step":
      // Static is charged in the dressing room only: the fuzzball hops.
      return { game, change: { kind: "hop" } };
    case "dressUp":
      return dressedUp(game, room);
    case "thing":
    case "cut":
    case "dye":
    case "pattern":
    case "charge":
    case "backdrop":
    case "shake":
    case "hold":
    case "letGo":
    case "shelf":
      return null;
  }
}

/**
 * Returns a spot in the room tapped: its thing answers, a lamp's light
 * switched with a step kept for Undo, and its shelf opens; where nothing
 * answers, its shelf opens alone, or null where it is open already.
 */
function spotTapped(
  game: Game,
  place: InRoom,
  spot: SpotId,
  rules: TapRules,
): Tapped | null {
  const { room } = place;
  const opened: Game = { ...game, place: { ...place, part: spot } };
  const answered = answerTap(game.house[room], spot);
  if (answered !== null) return redecorated(opened, room, answered, rules);
  if (spot === place.part) return null;
  return { game: opened, change: { kind: "shelf", part: spot } };
}

/**
 * Returns a thing in the room the look stands in, behind the fuzzball in
 * the dressing room, tapped: it answers, as it does in its room, and where
 * it has a light, the light is turned on or off and kept with the room, no
 * step kept for Undo, which goes back through the look's, and the game as
 * it was where it has none; or null where the look stands on a backdrop,
 * or the spot holds nothing that answers.
 */
function backdropAnswered(game: Game, spot: SpotId): Tapped | null {
  const room = roomStoodIn(game.look);
  const answered = room === null ? null : answerTap(game.house[room], spot);
  if (room === null || answered === null) return null;
  const { decor, change } = answered;
  const house = { ...game.house, [room]: decor };
  return {
    game: decor === game.house[room] ? game : { ...game, house },
    change: { ...change, room },
  };
}

/** Returns the look stood in the room the player is in, and the player back in the dressing room with the hats' shelf open, a step kept for Undo where the look moved, or null while a guest stays, who is there to have the room decorated. */
function dressedUp(game: Game, room: RoomId): Tapped | null {
  if (guestInPlay(game)) return null;
  const { look, undo } = game;
  const change = { kind: "dressedUp", room, was: look.backdrop } as const;
  const stood = standOn(look, roomSetting(room));
  if (stood === null) {
    return { game: { ...game, place: DRESSING_ROOM }, change };
  }
  return {
    game: {
      ...game,
      place: DRESSING_ROOM,
      look: stood.look,
      undo: { ...undo, look: withStep(undo.look, look) },
    },
    change,
  };
}

/** Returns a game with a tap on a room played, or null where it changes nothing. */
function roomTapped(
  game: Game,
  room: RoomId,
  tapped: Redecorated | null,
  rules: TapRules,
): Tapped | null {
  return tapped === null ? null : redecorated(game, room, tapped, rules);
}

/**
 * Returns a game with a tap on a room played: its decor changed, with
 * Undo's steps, which keep the room it changed from but for Undo's own,
 * and what the change did to the wishes of a guest in the guest room; or,
 * for a thing that answers with no light to switch, the game as it was.
 */
function redecorated(
  game: Game,
  room: RoomId,
  { decor, change }: Redecorated,
  rules: TapRules,
  steps: UndoSteps<Decor> = withStep(game.undo.rooms[room], game.house[room]),
): Tapped {
  const was = game.house[room];
  const next: Game = {
    ...game,
    house: { ...game.house, [room]: decor },
    undo: { ...game.undo, rooms: { ...game.undo.rooms, [room]: steps } },
  };
  if (change.kind === "answer") {
    // A thing with no light answers in the room as it was, keeping no step.
    return { game: decor === was ? game : next, change: { ...change, room } };
  }
  const wishes = room === GUEST_ROOM ? rules.roomTurn(was, decor) : NO_TURN;
  return { game: next, change: { ...change, room, wishes } };
}
