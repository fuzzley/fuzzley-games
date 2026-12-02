import { gameBegun } from "../../rules/game/act";
import { DRESSING_ROOM } from "../../rules/game/places";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { lookOf } from "../../testing/looks";
import { playing } from "../../testing/visits";
import { visitPanel } from "./visit_panel";

describe("visitPanel", () => {
  it("says nothing of a visit where none is in play", () => {
    expect(visitPanel(gameBegun(NEW_HOUSE))).toBeNull();
  });

  it("says a request's line, name and words, and its wishes as the look grants them, in the dressing room", () => {
    const panel = visitPanel({
      ...playing("request:first-customer"),
      look: lookOf({ hat: "crown" }),
    });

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
    const panel = visitPanel({
      ...playing("request:first-customer"),
      place: { kind: "houseCard", over: DRESSING_ROOM },
    });

    expect(panel?.name).toBe("First customer");
  });

  it("says a guest's line and name in the guest room, where it is played", () => {
    const panel = visitPanel(playing("guest:first-guest"));

    expect([panel?.line, panel?.name, panel?.keeps]).toEqual([
      "Guest 1",
      "First guest",
      null,
    ]);
  });

  it("says nothing of a guest in the dressing room, where it isn't played", () => {
    const game = { ...playing("guest:first-guest"), place: DRESSING_ROOM };

    expect(visitPanel(game)).toBeNull();
  });
});
