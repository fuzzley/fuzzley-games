// Undo's steps as a game keeps them: none as a game begins, the look's or
// a room's let go as a visit or a room starts afresh, and whether Undo has
// a step to go back through where the player is.

import { recordOf } from "@fz/core/records";
import { stepsOf } from "@fz/core/undo";
import { ROOM_IDS, type RoomId } from "../catalog/rooms";
import { type Game, UNDO_DEPTH, type Undo } from "./game";

/** Undo's steps as a game begins: none for the look, and none for any room. */
export const NO_STEPS: Undo = {
  look: stepsOf(UNDO_DEPTH),
  rooms: recordOf(ROOM_IDS, () => stepsOf(UNDO_DEPTH)),
};

/** Returns Undo's steps with the look's let go, so Undo can't bring back a look from before. */
export function lookStepsLetGo(undo: Undo): Undo {
  return { ...undo, look: NO_STEPS.look };
}

/** Returns Undo's steps with a room's let go, so Undo can't bring back what the room held before. */
export function roomStepsLetGo(undo: Undo, room: RoomId): Undo {
  return { ...undo, rooms: { ...undo.rooms, [room]: NO_STEPS.rooms[room] } };
}

/** Returns whether Undo has a step to go back through where the player is: the look's in the dressing room, the room's being decorated, and none elsewhere, the house card and the front door among them. */
export function canUndo({ place, undo }: Game): boolean {
  switch (place.kind) {
    case "dressingRoom":
      return undo.look.states.length > 0;
    case "room":
      return undo.rooms[place.room].states.length > 0;
    case "houseCard":
    case "frontDoor":
      return false;
  }
}
