// The rooms' half of the game's rules: a room gone into, and a tap in a
// room played on its decor as the house's rules have it, each change
// keeping a step in the room's own Undo, and saying what it did to the
// wishes of a guest staying in the guest room.

import { type UndoSteps, withStep } from "@fz/core/undo";
import type { RoomId } from "../catalog/rooms";
import type { SpotId } from "../catalog/spots";
import type { Decor } from "../house/decor";
import { answerTap, clearSpot, placeThing, tintSpot } from "../house/decorate";
import { GUEST_ROOM, guestInPlay } from "../house/guest_room";
import type { Redecorated } from "../house/redecorated";
import { restartRoom } from "../house/restart";
import { surpriseRoom } from "../house/surprise";
import { undoRoom } from "../house/undo";
import { NO_TURN } from "../judge/judged";
import { standOn } from "../look/backdrop";
import { roomSetting } from "../look/look";
import type { PlaceTap, TapRules } from "./act";
import { visitLeft } from "./act_visits";
import type { Tapped } from "./change";
import type { Game, Place } from "./game";
import { DRESSING_ROOM, movedTo, roomEntered } from "./places";
import { roomStepsLetGo } from "./undo_steps";

/** Describes the player in a room, with the part whose shelf is open. */
export type InRoom = Extract<Place, { readonly kind: "room" }>;

/**
 * Returns the player gone into a room from wherever they are, the
 * furniture's shelf open, the room's steps for Undo begun afresh and any
 * visit in play ended, giving back the look and the house the player left
 * at home, or null where they are in that room already, not under the
 * house card, where the card's tile for the room they are in closes it
 * instead.
 */
export function enterRoom(game: Game, room: RoomId): Tapped | null {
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
export function actInRoom(
  game: Game,
  place: InRoom,
  tap: PlaceTap,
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
