import { ROOMS } from "../rules/catalog/rooms";
import { visiting } from "../rules/game/act_visits";
import { DRESSING_ROOM } from "../rules/game/places";
import { GUEST_ROOM } from "../rules/house/guest_room";
import { BARE } from "../rules/look/look";
import { designVisit } from "./design_files";
import {
  BEACH_DAY,
  FIRST_GUEST,
  GAME_DAY,
  playing,
  visitNamed,
} from "./visits";

describe("visitNamed", () => {
  it("finds a visit of the game's by its key", () => {
    expect([
      visitNamed("request:first-customer").name,
      visitNamed("guest:stargazer").name,
    ]).toEqual(["First customer", "Stargazer"]);
  });

  it("throws for a key the game has no visit of", () => {
    expect(() => visitNamed("request:gone")).toThrow(RangeError);
  });
});

describe("the storyboards' visits", () => {
  it.each([
    ["beach-day", "set-1-opening-day", "requests", "request", BEACH_DAY],
    ["game-day", "set-1-opening-day", "requests", "request", GAME_DAY],
    ["first-guest", "guests", "guests", "guest", FIRST_GUEST],
  ] as const)(
    "are the game's %s, as %s's file writes it, tagged by its list",
    (id, file, list, tagged, visit) => {
      const { kind, ...written } = visit;

      expect([kind, written]).toEqual([tagged, designVisit(file, list, id)]);
    },
  );
});

describe("playing", () => {
  it("has a request in play in the dressing room, the hats' shelf open, as it arrived bare", () => {
    const { place, visit } = playing("request:first-customer");

    expect([place, visit]).toEqual([
      DRESSING_ROOM,
      { visit: "request:first-customer", arrived: BARE },
    ]);
  });

  it("has a guest in play in the guest room, the furniture's shelf open", () => {
    const { place, visit } = playing("guest:stargazer");

    expect([place, visit?.visit]).toEqual([
      { kind: "room", room: GUEST_ROOM, part: "big" },
      "guest:stargazer",
    ]);
  });

  it("has the guest room as it starts, so none of the first guest's wishes is granted", () => {
    const game = playing("guest:first-guest");

    expect([game.house[GUEST_ROOM], visiting(game)?.judged.granted]).toEqual([
      ROOMS[GUEST_ROOM].decor,
      [false, false, false],
    ]);
  });
});
