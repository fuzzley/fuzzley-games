import { recordOf } from "@fz/core/records";
import { lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import { ROOM_IDS } from "../catalog/rooms";
import { START } from "../catalog/start";
import type { Look } from "../look/look";
import type { VisitKey } from "../visits/visit";
import { NO_WISHES, gameBegun } from "./act";
import type { Game } from "./game";
import { tapRulesOf } from "./tap_rules";

/** A house each of whose rooms is painted, on boards. */
const HOUSE = recordOf(ROOM_IDS, () =>
  decorOf({ walls: "paint", floor: "boards" }),
);

/** The guest room as a guest finds it. */
const BARE_ROOM = decorOf({ walls: "paint", floor: "boards" });

/** The random a spec hands in. */
function random(): number {
  return 0.25;
}

/** Returns a game begun with a visit in play, arrived in a look. */
function playing(visit: VisitKey, arrived: Look = lookOf({})): Game {
  return { ...gameBegun(HOUSE), visit: { visit, arrived } };
}

describe("tapRulesOf", () => {
  it("hands a game with no visit in play what a game starts with, the random handed in, and no wishes to turn", () => {
    const rules = tapRulesOf(gameBegun(HOUSE), random);

    expect([
      [...rules.owned],
      [...rules.ownedRoomThings],
      rules.keeps,
      rules.random,
      rules.turn(lookOf({}), lookOf({ hat: "crown" })),
      rules.roomTurn(BARE_ROOM, decorOf({ ...BARE_ROOM, big: "bed" })),
    ]).toEqual([
      START.things,
      START.roomThings,
      [],
      random,
      NO_WISHES,
      NO_WISHES,
    ]);
  });

  it("hands on what the player owns by the progress: each gift of a visit with a star", () => {
    const game: Game = {
      ...gameBegun(HOUSE),
      progress: {
        stars: { "request:first-customer": 1, "guest:first-guest": 2 },
        woven: undefined,
      },
    };

    const rules = tapRulesOf(game, random);

    expect([
      rules.owned.has("monocle"),
      rules.ownedRoomThings.has("flowerRug"),
    ]).toEqual([true, true]);
  });

  it("hands on what the request in play keeps", () => {
    expect(tapRulesOf(playing("request:my-lucky-hat"), random).keeps).toEqual([
      "hat",
    ]);
  });

  it("turns the request in play's wishes as the look changes", () => {
    const rules = tapRulesOf(playing("request:first-customer"), random);

    expect(rules.turn(lookOf({}), lookOf({ hat: "crown" }))).toEqual({
      ticked: [0],
      unticked: [],
      minded: false,
    });
  });

  it("turns a request's wish for something new against the look it was kept arriving in", () => {
    const rules = tapRulesOf(
      playing("request:new-look", lookOf({ cut: "round" })),
      random,
    );

    expect(
      rules.turn(lookOf({ cut: "round" }), lookOf({ cut: "curly" })).ticked,
    ).toEqual([0]);
  });

  it("turns the guest in play's wishes as the guest room changes, and none as the look does", () => {
    const rules = tapRulesOf(playing("guest:first-guest"), random);

    expect([
      rules.roomTurn(BARE_ROOM, decorOf({ ...BARE_ROOM, big: "bed" })),
      rules.turn(lookOf({}), lookOf({ hat: "crown" })),
    ]).toEqual([{ ticked: [0], unticked: [], minded: false }, NO_WISHES]);
  });

  it("hands a visit the game has no longer nothing to keep and no wishes to turn", () => {
    const rules = tapRulesOf(playing("request:gone"), random);

    expect([
      rules.keeps,
      rules.turn(lookOf({}), lookOf({ hat: "crown" })),
    ]).toEqual([[], NO_WISHES]);
  });
});
