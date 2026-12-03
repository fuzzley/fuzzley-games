import { NO_TURN } from "@fz/dress-up/rules/wishes";
import type { Change } from "../../rules/game/change";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { lookOf } from "../../testing/looks";
import { tapOn } from "../../testing/taps";
import type { Showing, StageAtTap } from "./build";
import { movesNothing } from "./aside";

/** The fuzzball in a crown, on its backdrop in the dressing room. */
const CROWNED: Showing = { look: lookOf({ hat: "crown" }), decor: undefined };

/** Returns the stage as a tap lands, showing one thing before it and another after. */
function stageFrom(was: Showing, is: Showing): StageAtTap {
  return { ...tapOn({}, {}), was, is };
}

describe("movesNothing", () => {
  it.each<Change>([
    { kind: "shelf", part: "glasses" },
    { kind: "kept" },
    { kind: "deleted" },
    { kind: "unshown" },
    { kind: "welcomed" },
    { kind: "refused", refusal: { why: "albumFull" } },
  ])("holds for $kind, which leaves the stage as it stood", (change) => {
    expect(movesNothing(change, stageFrom(CROWNED, CROWNED))).toBe(true);
  });

  it("holds for a move that leaves the stage showing what it showed", () => {
    const change: Change = {
      kind: "moved",
      from: { kind: "dressingRoom", part: "hat" },
      to: { kind: "frontDoor" },
    };

    expect(movesNothing(change, stageFrom(CROWNED, CROWNED))).toBe(true);
  });

  it("fails for a move into a room, which the stage then shows", () => {
    const change: Change = {
      kind: "moved",
      from: { kind: "dressingRoom", part: "hat" },
      to: { kind: "room", room: "parlor", part: "big" },
    };
    const inParlor = { look: CROWNED.look, decor: NEW_HOUSE.parlor };

    expect(movesNothing(change, stageFrom(CROWNED, inParlor))).toBe(false);
  });

  it.each<Change>([
    {
      kind: "wear",
      slot: "hat",
      was: undefined,
      is: { id: "crown" },
      wishes: NO_TURN,
    },
    { kind: "hold", from: 1 },
    { kind: "letGo" },
    { kind: "hop" },
    { kind: "picture" },
    { kind: "refused", refusal: { why: "locked" } },
  ])("fails for $kind, which plays a moment of its own", (change) => {
    expect(movesNothing(change, stageFrom(CROWNED, CROWNED))).toBe(false);
  });
});
