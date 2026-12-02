import { gameBegun } from "../../rules/game/act";
import type { Game, Place } from "../../rules/game/game";
import { GUEST_ROOM } from "../../rules/house/guest_room";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { BARE } from "../../rules/look/look";
import type { VisitKey } from "../../rules/visits/visit";
import { lookOf } from "../../testing/looks";
import { visitPanel } from "./visit_panel";

/** The dressing room, its hats' shelf open. */
const DRESSING_ROOM: Place = { kind: "dressingRoom", part: "hat" };

/** Returns a game at a place with a visit in play, which arrived bare, and the fuzzball in a crown. */
function playing(visit: VisitKey, place: Place = DRESSING_ROOM): Game {
  return {
    ...gameBegun(NEW_HOUSE),
    place,
    look: lookOf({ hat: "crown" }),
    visit: { visit, arrived: BARE },
  };
}

describe("visitPanel", () => {
  it("says nothing of a visit where none is in play", () => {
    expect(visitPanel(gameBegun(NEW_HOUSE))).toBeNull();
  });

  it("says a request's line, name and words, and its wishes as the look grants them, in the dressing room", () => {
    const panel = visitPanel(playing("request:first-customer"));

    expect(panel).toEqual({
      line: "Request 1",
      name: "First customer",
      says: "Hello! I've never worn anything before. Can I try a hat? And glasses. And something for my neck.",
      wishes: [
        expect.objectContaining({ words: "A hat" }),
        expect.objectContaining({ words: "Glasses" }),
        expect.objectContaining({ words: "Something for the neck" }),
      ],
      granted: [true, false, false],
      keeps: null,
    });
  });

  it("says what a request keeps as it is", () => {
    expect(visitPanel(playing("request:my-lucky-hat"))?.keeps).toBe(
      "Keeps its hat.",
    );
  });

  it("says the request under the house card opened over the dressing room", () => {
    const panel = visitPanel(
      playing("request:first-customer", {
        kind: "houseCard",
        over: DRESSING_ROOM,
      }),
    );

    expect(panel?.name).toBe("First customer");
  });

  it("says a guest's line and name in the guest room, where it is played", () => {
    const panel = visitPanel(
      playing("guest:first-guest", {
        kind: "room",
        room: GUEST_ROOM,
        part: "big",
      }),
    );

    expect([panel?.line, panel?.name, panel?.keeps]).toEqual([
      "Guest 1",
      "First guest",
      null,
    ]);
  });

  it("says nothing of a guest in the dressing room, where it isn't played", () => {
    expect(visitPanel(playing("guest:first-guest"))).toBeNull();
  });
});
