import { stepsOf, withStep } from "@fz/core/undo";
import { decorOf } from "../../testing/rooms";
import { UNDO_DEPTH } from "../game/game";
import type { Decor } from "./decor";
import { undoRoom } from "./undo";

/** A room painted, on boards. */
const BARE = decorOf({ walls: "paint", floor: "boards" });

/** The bare room with a rug. */
const RUG = decorOf({ walls: "paint", floor: "boards", rug: "shag" });

/** The room with a rug and a lit lamp. */
const LIT = decorOf({
  walls: "paint",
  floor: "boards",
  rug: "shag",
  corner: { id: "floorLamp", lit: true },
});

describe("undoRoom", () => {
  it("steps a room back to the one before its last change, and keeps the steps before that", () => {
    const steps = withStep(withStep(stepsOf<Decor>(UNDO_DEPTH), BARE), RUG);

    expect(undoRoom(LIT, steps)).toStrictEqual({
      redecorated: {
        decor: RUG,
        change: { kind: "decor", how: "undo", was: LIT, is: RUG },
      },
      steps: withStep(stepsOf<Decor>(UNDO_DEPTH), BARE),
    });
  });

  it("changes nothing with no step to go back to", () => {
    expect(undoRoom(LIT, stepsOf<Decor>(UNDO_DEPTH))).toBeNull();
  });
});
