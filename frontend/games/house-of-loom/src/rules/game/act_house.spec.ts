import { stepsOf, withStep } from "@fz/core/undo";
import { NO_TURN } from "@fz/dress-up/rules/wishes";
import { lookOf } from "../../testing/looks";
import { ROOM_THING_IDS } from "../catalog/room_things";
import { WARDROBE_IDS } from "../catalog/wardrobe";
import { NEW_HOUSE } from "../house/new_house";
import { BARE } from "../look/look";
import { type TapRules, act, gameBegun } from "./act";
import {
  type Away,
  type Game,
  type Place,
  type ShelfPlace,
  UNDO_DEPTH,
} from "./game";

/** The rules of a player who owns everything, with no visit in play. */
const FREE: TapRules = {
  owned: new Set(WARDROBE_IDS),
  keeps: [],
  turn: () => NO_TURN,
  ownedRoomThings: new Set(ROOM_THING_IDS),
  random: () => 0.5,
  roomTurn: () => NO_TURN,
};

/** The parlor, with its rug's shelf open. */
const PARLOR: ShelfPlace = { kind: "room", room: "parlor", part: "rug" };

/** The dressing room, with the neck's shelf open. */
const NECKS: ShelfPlace = { kind: "dressingRoom", part: "neck" };

/** A game played a while: a crown on, a step kept for Undo, the first request in play and a gift woven. */
const PLAYED: Game = {
  ...gameBegun(NEW_HOUSE),
  look: lookOf({ hat: "crown" }),
  visit: { visit: "request:first-customer", arrived: BARE },
  undo: {
    ...gameBegun(NEW_HOUSE).undo,
    look: withStep(stepsOf(UNDO_DEPTH), BARE),
  },
  progress: {
    stars: { "request:first-customer": 1 },
    woven: { kind: "item", id: "nightcap", name: "Nightcap" },
  },
};

/** Returns the game played, at a place. */
function at(place: Place): Game {
  return { ...PLAYED, place };
}

describe("act, on the house card", () => {
  it.each<Away>([NECKS, PARLOR, { kind: "frontDoor" }])(
    "opens the house card over %j",
    (place) => {
      const to: Place = { kind: "houseCard", over: place };

      expect(act(at(place), { kind: "house" }, FREE)).toEqual({
        game: at(to),
        change: { kind: "moved", from: place, to },
      });
    },
  );

  it("does nothing at House while the house card is open", () => {
    expect(
      act(at({ kind: "houseCard", over: NECKS }), { kind: "house" }, FREE),
    ).toBeNull();
  });

  it.each<Away>([NECKS, PARLOR])(
    "closes the house card, back to %j as it was, the gift Liana told of let go",
    (over) => {
      const card: Place = { kind: "houseCard", over };

      expect(act(at(card), { kind: "close" }, FREE)).toEqual({
        game: {
          ...at(over),
          progress: { ...PLAYED.progress, woven: undefined },
        },
        change: { kind: "moved", from: card, to: over },
      });
    },
  );

  it("goes back where a house card that couldn't be shown was opened, the gift Liana would tell of kept", () => {
    const card: Place = { kind: "houseCard", over: PARLOR };

    expect(act(at(card), { kind: "unshown" }, FREE)).toEqual({
      game: at(PARLOR),
      change: { kind: "unshown" },
    });
  });

  it("closes a house card over no place into the dressing room with the hats' shelf open", () => {
    const tapped = act(at({ kind: "houseCard" }), { kind: "close" }, FREE);

    expect(tapped?.game.place).toEqual({ kind: "dressingRoom", part: "hat" });
  });

  it("goes to the dressing room with its shelf as it was, the visit ended and the look's Undo begun afresh", () => {
    const card: Place = { kind: "houseCard", over: NECKS };

    expect(act(at(card), { kind: "dressingRoom" }, FREE)).toEqual({
      game: {
        ...at(NECKS),
        visit: undefined,
        undo: gameBegun(NEW_HOUSE).undo,
        progress: { ...PLAYED.progress, woven: undefined },
      },
      change: { kind: "moved", from: card, to: NECKS },
    });
  });

  it("gives back the look and the house left at home as it ends the visit", () => {
    const home = { look: lookOf({ hat: "beanie" }), house: NEW_HOUSE };
    const game: Game = {
      ...at({ kind: "houseCard", over: NECKS }),
      house: { ...NEW_HOUSE, guestRoom: NEW_HOUSE.parlor },
      visit: { visit: "request:first-customer", arrived: BARE, home },
    };

    const tapped = act(game, { kind: "dressingRoom" }, FREE);

    expect({ look: tapped?.game.look, house: tapped?.game.house }).toEqual(
      home,
    );
  });

  it.each<Place>([
    { kind: "houseCard", over: PARLOR },
    { kind: "houseCard", over: { kind: "frontDoor" } },
    { kind: "houseCard" },
  ])(
    "goes to the dressing room with the hats' shelf open from the card %j",
    (card) => {
      const tapped = act(at(card), { kind: "dressingRoom" }, FREE);

      expect(tapped?.game.place).toEqual({ kind: "dressingRoom", part: "hat" });
    },
  );

  it.each([
    ["Close", { kind: "close" }],
    ["a card unshown", { kind: "unshown" }],
    ["the Dressing room", { kind: "dressingRoom" }],
  ] as const)(
    "does nothing at %s away from the house card and the front door",
    (_, tap) => {
      expect(act(at(PARLOR), tap, FREE)).toBeNull();
    },
  );

  it("closes the house card opened over the front door back at the front door", () => {
    const door: Place = { kind: "frontDoor", over: PARLOR };

    expect(
      act(at({ kind: "houseCard", over: door }), { kind: "close" }, FREE)?.game
        .place,
    ).toEqual(door);
  });
});

describe("act, leaving the front door", () => {
  it.each<ShelfPlace>([NECKS, PARLOR])(
    "closes the front door, back to %j as it was, the visit kept in play",
    (over) => {
      const door: Place = { kind: "frontDoor", over };

      expect(act(at(door), { kind: "close" }, FREE)).toEqual({
        game: at(over),
        change: { kind: "moved", from: door, to: over },
      });
    },
  );

  it("closes a front door come to over no place into the dressing room with the hats' shelf open", () => {
    const tapped = act(at({ kind: "frontDoor" }), { kind: "close" }, FREE);

    expect(tapped?.game.place).toEqual({ kind: "dressingRoom", part: "hat" });
  });

  it("goes to the dressing room with its shelf as it was, the visit ended and the look's Undo begun afresh", () => {
    const door: Place = { kind: "frontDoor", over: NECKS };

    expect(act(at(door), { kind: "dressingRoom" }, FREE)).toEqual({
      game: { ...at(NECKS), visit: undefined, undo: gameBegun(NEW_HOUSE).undo },
      change: { kind: "moved", from: door, to: NECKS },
    });
  });

  it("goes to the dressing room with the hats' shelf open from a front door come to over a room", () => {
    const door: Place = { kind: "frontDoor", over: PARLOR };

    const tapped = act(at(door), { kind: "dressingRoom" }, FREE);

    expect(tapped?.game.place).toEqual({ kind: "dressingRoom", part: "hat" });
  });

  it("does nothing at a card unshown, which only the house card is", () => {
    expect(
      act(at({ kind: "frontDoor", over: NECKS }), { kind: "unshown" }, FREE),
    ).toBeNull();
  });
});
