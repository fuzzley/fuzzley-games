import { recordOf } from "@fz/core/records";
import { withStep } from "@fz/core/undo";
import { ROOM_IDS } from "../catalog/rooms";
import { NEW_HOUSE } from "../house/new_house";
import { BARE } from "../look/look";
import { gameBegun } from "./act";
import { UNDO_DEPTH, type Game, type Undo } from "./game";
import {
  NO_STEPS,
  canUndo,
  lookStepsLetGo,
  roomStepsLetGo,
} from "./undo_steps";

/** Undo's steps with one for the look, one for the parlor and one for the bath. */
const STEPPED: Undo = {
  look: withStep(NO_STEPS.look, BARE),
  rooms: {
    ...NO_STEPS.rooms,
    parlor: withStep(NO_STEPS.rooms.parlor, NEW_HOUSE.parlor),
    bath: withStep(NO_STEPS.rooms.bath, NEW_HOUSE.bath),
  },
};

/** Returns a game begun at a place, with a step for Undo in the look and in the parlor. */
function steppedAt(place: Game["place"]): Game {
  return { ...gameBegun(NEW_HOUSE), place, undo: STEPPED };
}

describe("NO_STEPS", () => {
  it("holds no step for the look, as deep as the game's Undo", () => {
    expect(NO_STEPS.look).toEqual({ depth: UNDO_DEPTH, states: [] });
  });

  it("holds no step for any room, each as deep as the game's Undo", () => {
    expect(NO_STEPS.rooms).toEqual(
      recordOf(ROOM_IDS, () => ({ depth: UNDO_DEPTH, states: [] })),
    );
  });
});

describe("lookStepsLetGo", () => {
  it("lets go of the look's steps, keeping each room's", () => {
    expect(lookStepsLetGo(STEPPED)).toEqual({
      look: NO_STEPS.look,
      rooms: STEPPED.rooms,
    });
  });
});

describe("roomStepsLetGo", () => {
  it("lets go of a room's steps, keeping the look's and the other rooms'", () => {
    expect(roomStepsLetGo(STEPPED, "parlor")).toEqual({
      look: STEPPED.look,
      rooms: { ...STEPPED.rooms, parlor: NO_STEPS.rooms.parlor },
    });
  });
});

describe("canUndo", () => {
  it("goes back through the look's steps in the dressing room", () => {
    expect(canUndo(steppedAt({ kind: "dressingRoom", part: "hat" }))).toBe(
      true,
    );
  });

  it("goes back through the room's steps in a room", () => {
    expect([
      canUndo(steppedAt({ kind: "room", room: "parlor", part: "big" })),
      canUndo(steppedAt({ kind: "room", room: "kitchen", part: "big" })),
    ]).toEqual([true, false]);
  });

  it("has nothing to go back through with no steps", () => {
    expect(canUndo(gameBegun(NEW_HOUSE))).toBe(false);
  });

  it.each<Game["place"]>([{ kind: "houseCard" }, { kind: "frontDoor" }])(
    "has nothing to go back through at %j",
    (place) => {
      expect(canUndo(steppedAt(place))).toBe(false);
    },
  );
});
