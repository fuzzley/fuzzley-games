import { BARE } from "../../rules/look/look";
import { NEW_HOUSE } from "../../rules/house/new_house";
import type { Game, Place } from "../../rules/game/game";
import { gameBegun } from "../../rules/game/act";
import { placeHere, placeTap } from "./house_places";

/** A game begun, no visit in play. */
const BEGUN: Game = gameBegun(NEW_HOUSE);

/** Returns the game begun at a place, a visit in play or not. */
function at(place: Place, visiting = false): Game {
  return {
    ...BEGUN,
    place,
    visit: visiting
      ? { visit: "request:first-customer", arrived: BARE }
      : undefined,
  };
}

describe("placeTap", () => {
  it("goes into a room at its tile", () => {
    expect(placeTap("kitchen")).toEqual({ kind: "room", room: "kitchen" });
  });

  it("goes to the dressing room at its tile", () => {
    expect(placeTap("dressingRoom")).toEqual({ kind: "dressingRoom" });
  });

  it("goes to the front door at its tile", () => {
    expect(placeTap("frontDoor")).toEqual({ kind: "frontDoor" });
  });
});

describe("placeHere", () => {
  it.each<[string, Game, ReturnType<typeof placeHere>]>([
    [
      "the room the card was opened over",
      at({
        kind: "houseCard",
        over: { kind: "room", room: "loomRoom", part: "rug" },
      }),
      "loomRoom",
    ],
    [
      "the dressing room the card was opened over",
      at({ kind: "houseCard", over: { kind: "dressingRoom", part: "neck" } }),
      "dressingRoom",
    ],
    [
      "the front door the card was opened over",
      at({ kind: "houseCard", over: { kind: "frontDoor" } }),
      "frontDoor",
    ],
    [
      "the front door the card was opened over, come to over a room",
      at({
        kind: "houseCard",
        over: {
          kind: "frontDoor",
          over: { kind: "room", room: "bath", part: "rug" },
        },
      }),
      "frontDoor",
    ],
    [
      "the front door where a visit is in play",
      at(
        { kind: "houseCard", over: { kind: "dressingRoom", part: "hat" } },
        true,
      ),
      "frontDoor",
    ],
    [
      "the dressing room where the card was opened over no place",
      at({ kind: "houseCard" }),
      "dressingRoom",
    ],
    [
      "the room being decorated, a visit in play or not",
      at({ kind: "room", room: "parlor", part: "walls" }, true),
      "parlor",
    ],
  ])("marks %s", (_, game, here) => {
    expect(placeHere(game)).toBe(here);
  });
});
