import { stepsOf, withStep } from "@fz/core/undo";
import { NO_TURN, type WishTurn } from "@fz/dress-up/rules/wishes";
import { lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import type { RoomId } from "../catalog/rooms";
import { ROOM_THINGS, ROOM_THING_IDS } from "../catalog/room_things";
import type { SpotId } from "../catalog/spots";
import { WARDROBE_IDS } from "../catalog/wardrobe";
import type { Decor, House } from "../house/decor";
import { NEW_HOUSE } from "../house/new_house";
import { surpriseRoom } from "../house/surprise";
import { type Tap, type TapRules, act, gameBegun } from "./act";
import { type Game, type Place, UNDO_DEPTH } from "./game";

/** A wish granted by a change, as a guest's rules say it. */
const GRANTED: WishTurn = { ticked: [0], unticked: [], minded: false };

/** The rules of a player who owns every tile and room thing, with no visit in play. */
const FREE: TapRules = {
  owned: new Set(WARDROBE_IDS),
  keeps: [],
  turn: () => NO_TURN,
  ownedRoomThings: new Set(ROOM_THING_IDS),
  random: () => 0.5,
  roomTurn: () => NO_TURN,
};

/** The rules of a guest in play whom every change of a room pleases. */
const PLEASED: TapRules = { ...FREE, roomTurn: () => GRANTED };

/** The house as a game finds it, its parlor's hanging lamp lit. */
const HOUSE: House = {
  ...NEW_HOUSE,
  parlor: { ...NEW_HOUSE.parlor, above: { id: "pendant", lit: true } },
};

/** Returns a game begun, in a room with a spot's shelf open. */
function inRoom(room: RoomId, part: SpotId = "big"): Game {
  return { ...gameBegun(HOUSE), place: { kind: "room", room, part } };
}

/** Returns a game in a room, with a guest staying. */
function withGuest(game: Game): Game {
  return {
    ...game,
    visit: { visit: "guest:first-guest", arrived: lookOf({}) },
  };
}

/** Returns a game with a room decorated as handed. */
function decorated(game: Game, room: RoomId, decor: Decor): Game {
  return { ...game, house: { ...game.house, [room]: decor } };
}

/** Returns the game each tap leads to, played in turn, one that changes nothing leaving it as it was. */
function played(game: Game, ...taps: readonly Tap[]): Game {
  return taps.reduce((at, tap) => act(at, tap, FREE)?.game ?? at, game);
}

describe("act, going into a room", () => {
  it("goes into a room from the house card, its furniture's shelf open", () => {
    const game: Game = { ...gameBegun(HOUSE), place: { kind: "houseCard" } };
    const to: Place = { kind: "room", room: "parlor", part: "big" };

    expect(act(game, { kind: "room", room: "parlor" }, FREE)).toEqual({
      game: { ...game, place: to },
      change: { kind: "moved", from: { kind: "houseCard" }, to },
    });
  });

  it("goes from one room into another", () => {
    const tapped = act(
      inRoom("bath", "rug"),
      { kind: "room", room: "kitchen" },
      FREE,
    );

    expect(tapped?.game.place).toEqual({
      kind: "room",
      room: "kitchen",
      part: "big",
    });
  });

  it("ends the visit in play", () => {
    const game: Game = {
      ...gameBegun(HOUSE),
      place: { kind: "houseCard" },
      visit: { visit: "request:first-customer", arrived: lookOf({}) },
    };

    const tapped = act(game, { kind: "room", room: "bedroom" }, FREE);

    expect(tapped?.game.visit).toBeUndefined();
  });

  it("gives back the look and the house left at home as it ends the visit in play", () => {
    const home = { look: lookOf({ hat: "beanie" }), house: NEW_HOUSE };
    const game: Game = {
      ...gameBegun(HOUSE),
      place: { kind: "houseCard" },
      visit: { visit: "request:first-customer", arrived: lookOf({}), home },
    };

    const tapped = act(game, { kind: "room", room: "bedroom" }, FREE);

    expect({ look: tapped?.game.look, house: tapped?.game.house }).toEqual(
      home,
    );
  });

  it("begins the room's steps for Undo afresh, and keeps the other rooms' and the look's", () => {
    const game = played(
      { ...gameBegun(HOUSE), place: { kind: "dressingRoom", part: "hat" } },
      { kind: "thing", id: "crown" },
      { kind: "room", room: "bath" },
      { kind: "roomThing", id: "sofa" },
      { kind: "room", room: "kitchen" },
      { kind: "roomThing", id: "bed" },
    );

    const tapped = act(game, { kind: "room", room: "bath" }, FREE);

    expect(tapped?.game.undo.rooms.bath).toEqual(stepsOf(UNDO_DEPTH));
    expect(tapped?.game.undo.rooms.kitchen).toEqual(game.undo.rooms.kitchen);
    expect(tapped?.game.undo.look).toEqual(game.undo.look);
  });

  it("changes nothing for the room the player is in", () => {
    expect(
      act(inRoom("bath"), { kind: "room", room: "bath" }, FREE),
    ).toBeNull();
  });
});

describe("act, in a room", () => {
  describe("a tile", () => {
    it("puts a thing in its spot, keeping a step for Undo and saying what it did to the guest's wishes", () => {
      const game = withGuest(inRoom("guestRoom"));

      expect(act(game, { kind: "roomThing", id: "sofa" }, PLEASED)).toEqual({
        game: {
          ...game,
          house: {
            ...HOUSE,
            guestRoom: decorOf({
              walls: "paint",
              floor: "boards",
              big: "sofa",
            }),
          },
          undo: {
            ...game.undo,
            rooms: {
              ...game.undo.rooms,
              guestRoom: withStep(game.undo.rooms.guestRoom, HOUSE.guestRoom),
            },
          },
        },
        change: {
          kind: "place",
          room: "guestRoom",
          spot: "big",
          was: undefined,
          is: { id: "sofa" },
          wishes: GRANTED,
        },
      });
    });

    it("hands the guest's rules the guest room before and after", () => {
      const turns: (readonly [Decor, Decor])[] = [];
      const rules: TapRules = {
        ...FREE,
        roomTurn: (was, is) => {
          turns.push([was, is]);
          return NO_TURN;
        },
      };

      act(
        withGuest(inRoom("guestRoom")),
        { kind: "roomThing", id: "bed" },
        rules,
      );

      expect(turns).toEqual([
        [
          HOUSE.guestRoom,
          decorOf({ walls: "paint", floor: "boards", big: "bed" }),
        ],
      ]);
    });

    it("says a change of any room but the guest room grants no wish", () => {
      const tapped = act(
        inRoom("bath"),
        { kind: "roomThing", id: "bed" },
        PLEASED,
      );

      expect(tapped?.change).toMatchObject({ wishes: NO_TURN });
    });

    it("refuses a room thing still locked, the game as it was", () => {
      const game = inRoom("bath");
      const rules: TapRules = {
        ...FREE,
        ownedRoomThings: new Set(ROOM_THING_IDS.filter((id) => id !== "goal")),
      };

      expect(act(game, { kind: "roomThing", id: "goal" }, rules)).toEqual({
        game,
        change: { kind: "refused", refusal: { why: "locked" } },
      });
    });

    it("changes nothing for the walls the room has", () => {
      const tapped = act(
        inRoom("bath"),
        { kind: "roomThing", id: "tilesWall" },
        FREE,
      );

      expect(tapped).toBeNull();
    });
  });

  describe("the open shelf", () => {
    it("empties its spot with Nothing", () => {
      const tapped = act(inRoom("bath", "rug"), { kind: "nothing" }, FREE);

      expect(tapped?.game.house.bath.rug).toBeUndefined();
      expect(tapped?.change).toEqual({
        kind: "place",
        room: "bath",
        spot: "rug",
        was: { id: "shag" },
        is: undefined,
        wishes: NO_TURN,
      });
    });

    it("dyes its spot's thing with a swatch", () => {
      const tapped = act(
        inRoom("bath", "big"),
        { kind: "swatch", dye: "gold" },
        FREE,
      );

      expect(tapped?.game.house.bath.big).toEqual({ id: "tub", dye: "gold" });
      expect(tapped?.change).toEqual({
        kind: "tint",
        room: "bath",
        spot: "big",
        was: ROOM_THINGS.tub.dye,
        is: "gold",
        wishes: NO_TURN,
      });
    });

    it("changes nothing for a swatch on a bare spot", () => {
      const tapped = act(
        inRoom("bath", "above"),
        { kind: "swatch", dye: "gold" },
        FREE,
      );

      expect(tapped).toBeNull();
    });
  });

  describe("Restart, Surprise me and Undo", () => {
    it("restarts the room, keeping a step for Undo", () => {
      const game = inRoom("kitchen");

      const tapped = act(game, { kind: "restart" }, FREE);

      expect(tapped?.game.house.kitchen).toEqual({
        walls: HOUSE.kitchen.walls,
        floor: HOUSE.kitchen.floor,
      });
      expect(tapped?.game.undo.rooms.kitchen).toEqual(
        withStep(game.undo.rooms.kitchen, HOUSE.kitchen),
      );
      expect(tapped?.change).toMatchObject({ kind: "decor", how: "restart" });
    });

    it("makes the room over by Surprise me, from the room things owned and the random handed", () => {
      const rules: TapRules = {
        ...FREE,
        ownedRoomThings: new Set(["paint", "boards", "bed", "cactus"]),
        random: () => 0.5,
      };
      const rolled = surpriseRoom(HOUSE.bath, rules.ownedRoomThings, () => 0.5);

      const tapped = act(inRoom("bath"), { kind: "surprise" }, rules);

      expect(tapped?.game.house.bath).toEqual(rolled.decor);
      expect(tapped?.change).toEqual({
        ...rolled.change,
        room: "bath",
        wishes: NO_TURN,
      });
    });

    it("steps the room back before its last change, keeping no step of its own", () => {
      const game = inRoom("bath", "rug");
      const changed = played(game, { kind: "nothing" });

      const tapped = act(changed, { kind: "undo" }, FREE);

      expect(tapped?.game).toEqual(game);
      expect(tapped?.change).toEqual({
        kind: "decor",
        how: "undo",
        room: "bath",
        was: changed.house.bath,
        is: HOUSE.bath,
        wishes: NO_TURN,
      });
    });

    it("changes nothing with no change to step back from", () => {
      expect(act(inRoom("bath"), { kind: "undo" }, FREE)).toBeNull();
    });

    it("steps back nothing of the look's in a room", () => {
      const game = played(
        { ...gameBegun(HOUSE), place: { kind: "dressingRoom", part: "hat" } },
        { kind: "thing", id: "crown" },
        { kind: "room", room: "bath" },
      );

      expect(act(game, { kind: "undo" }, FREE)).toBeNull();
    });
  });

  describe("a spot", () => {
    it("has its thing answer and opens its shelf", () => {
      const game = inRoom("parlor", "big");

      const tapped = act(game, { kind: "spot", spot: "hanging" }, FREE);

      expect(tapped).toEqual({
        game: {
          ...game,
          place: { kind: "room", room: "parlor", part: "hanging" },
        },
        change: {
          kind: "answer",
          room: "parlor",
          spot: "hanging",
          thing: "portrait",
          answer: ROOM_THINGS.portrait.answer,
          lit: undefined,
        },
      });
    });

    it("has the open shelf's thing answer", () => {
      const tapped = act(
        inRoom("parlor", "big"),
        { kind: "spot", spot: "big" },
        FREE,
      );

      expect(tapped?.change).toMatchObject({ kind: "answer", thing: "sofa" });
    });

    it("turns a lamp's light off, keeping a step for Undo", () => {
      const game = inRoom("parlor");

      const tapped = act(game, { kind: "spot", spot: "above" }, FREE);

      expect(tapped?.game.house.parlor.above).toEqual({ id: "pendant" });
      expect(tapped?.game.undo.rooms.parlor).toEqual(
        withStep(game.undo.rooms.parlor, HOUSE.parlor),
      );
      expect(tapped?.change).toMatchObject({
        kind: "answer",
        room: "parlor",
        thing: "pendant",
        lit: false,
      });
    });

    it("turns a lamp's light back off by Undo", () => {
      const game = played(
        inRoom("parlor", "corner"),
        { kind: "spot", spot: "corner" },
        { kind: "undo" },
      );

      expect(game.house.parlor.corner).toEqual({ id: "floorLamp" });
    });

    it("says no wish of a guest's turned by a lamp", () => {
      const game = withGuest(
        decorated(
          inRoom("guestRoom"),
          "guestRoom",
          decorOf({ walls: "paint", floor: "boards", corner: "floorLamp" }),
        ),
      );

      const tapped = act(game, { kind: "spot", spot: "corner" }, PLEASED);

      expect(tapped?.change).not.toHaveProperty("wishes");
    });

    it.each(["rug", "walls"] as const)(
      "opens the %s's shelf, where nothing answers",
      (spot) => {
        const game = inRoom("guestRoom");

        expect(act(game, { kind: "spot", spot }, FREE)).toEqual({
          game: {
            ...game,
            place: { kind: "room", room: "guestRoom", part: spot },
          },
          change: { kind: "shelf", part: spot },
        });
      },
    );

    it("changes nothing where nothing answers and its shelf is open", () => {
      const tapped = act(
        inRoom("guestRoom", "rug"),
        { kind: "spot", spot: "rug" },
        FREE,
      );

      expect(tapped).toBeNull();
    });
  });

  describe("a spot's tab", () => {
    it("opens its shelf", () => {
      const game = inRoom("bath");

      expect(act(game, { kind: "spotShelf", spot: "corner" }, FREE)).toEqual({
        game: {
          ...game,
          place: { kind: "room", room: "bath", part: "corner" },
        },
        change: { kind: "shelf", part: "corner" },
      });
    });

    it("changes nothing for the shelf already open", () => {
      const tapped = act(
        inRoom("bath", "rug"),
        { kind: "spotShelf", spot: "rug" },
        FREE,
      );

      expect(tapped).toBeNull();
    });
  });

  describe("the fuzzball", () => {
    it.each(["hop", "step"] as const)("hops for a %s", (kind) => {
      const game = inRoom("bath");

      expect(act(game, { kind }, FREE)).toEqual({
        game,
        change: { kind: "hop" },
      });
    });

    it.each([{ kind: "hold" }, { kind: "letGo", reached: 3 }] as const)(
      "charges nothing for %j",
      (tap) => {
        expect(act(inRoom("bath"), tap, FREE)).toBeNull();
      },
    );
  });

  describe("Dress up", () => {
    it("stands the look in the room and goes back to the dressing room, keeping a step for Undo", () => {
      const game: Game = {
        ...inRoom("parlor"),
        look: lookOf({ hat: "crown" }),
      };

      expect(act(game, { kind: "dressUp" }, FREE)).toEqual({
        game: {
          ...game,
          place: { kind: "dressingRoom", part: "hat" },
          look: lookOf({ hat: "crown", backdrop: "room:parlor" }),
          undo: { ...game.undo, look: withStep(game.undo.look, game.look) },
        },
        change: { kind: "dressedUp", room: "parlor", was: "plain" },
      });
    });

    it("goes back to the dressing room with no step where the look stands in the room already", () => {
      const game: Game = {
        ...inRoom("bath"),
        look: lookOf({ backdrop: "room:bath" }),
      };

      expect(act(game, { kind: "dressUp" }, FREE)).toEqual({
        game: { ...game, place: { kind: "dressingRoom", part: "hat" } },
        change: { kind: "dressedUp", room: "bath", was: "room:bath" },
      });
    });

    it("changes nothing while a guest stays", () => {
      const game = withGuest(inRoom("guestRoom"));

      expect(act(game, { kind: "dressUp" }, FREE)).toBeNull();
    });
  });

  it.each([
    { kind: "thing", id: "crown" },
    { kind: "cut", id: "mohawk" },
    { kind: "dye", id: "gold" },
    { kind: "pattern", id: "spots" },
    { kind: "charge", id: 3 },
    { kind: "backdrop", id: "space" },
    { kind: "shake" },
    { kind: "shelf", part: "glasses" },
  ] as const)("plays no tap of the dressing room's, such as %j", (tap) => {
    expect(act(inRoom("bath"), tap, FREE)).toBeNull();
  });

  it("leaves the game it is handed as it was", () => {
    const game = withGuest(inRoom("parlor", "rug"));
    const before = structuredClone(game);

    act(game, { kind: "roomThing", id: "starRug" }, FREE);
    act(game, { kind: "swatch", dye: "teal" }, FREE);
    act(game, { kind: "spot", spot: "above" }, FREE);
    act(game, { kind: "restart" }, FREE);
    act(game, { kind: "surprise" }, FREE);
    act(game, { kind: "room", room: "bath" }, FREE);

    expect(game).toEqual(before);
  });
});

describe("act, in the dressing room", () => {
  it.each([
    { kind: "spot", spot: "rug" },
    { kind: "spotShelf", spot: "rug" },
    { kind: "roomThing", id: "sofa" },
    { kind: "dressUp" },
  ] as const)("plays no tap of a room's, such as %j", (tap) => {
    const game: Game = {
      ...gameBegun(HOUSE),
      place: { kind: "dressingRoom", part: "hat" },
    };

    expect(act(game, tap, FREE)).toBeNull();
  });

  it("has a thing of the room the look stands in answer a tap on its spot, a lamp's light turned off, with no step for Undo", () => {
    const game: Game = {
      ...gameBegun(HOUSE),
      place: { kind: "dressingRoom", part: "hat" },
      look: lookOf({ backdrop: "room:parlor" }),
    };

    expect(act(game, { kind: "spot", spot: "above" }, FREE)).toEqual({
      game: {
        ...game,
        house: {
          ...HOUSE,
          parlor: { ...HOUSE.parlor, above: { id: "pendant" } },
        },
      },
      change: {
        kind: "answer",
        room: "parlor",
        spot: "above",
        thing: "pendant",
        answer: ROOM_THINGS.pendant.answer,
        lit: false,
      },
    });
  });

  it("leaves the game as it was as a thing with no light answers in the room the look stands in", () => {
    const game: Game = {
      ...gameBegun(HOUSE),
      place: { kind: "dressingRoom", part: "hat" },
      look: lookOf({ backdrop: "room:parlor" }),
    };

    expect(act(game, { kind: "spot", spot: "big" }, FREE)?.game).toBe(game);
  });

  it("changes nothing at a spot of the room the look stands in whose thing doesn't answer", () => {
    const game: Game = {
      ...gameBegun(HOUSE),
      place: { kind: "dressingRoom", part: "hat" },
      look: lookOf({ backdrop: "room:parlor" }),
    };

    expect(act(game, { kind: "spot", spot: "walls" }, FREE)).toBeNull();
  });

  it("goes into a room", () => {
    const game: Game = {
      ...gameBegun(HOUSE),
      place: { kind: "dressingRoom", part: "seat" },
    };

    const tapped = act(game, { kind: "room", room: "loomRoom" }, FREE);

    expect(tapped?.change).toEqual({
      kind: "moved",
      from: { kind: "dressingRoom", part: "seat" },
      to: { kind: "room", room: "loomRoom", part: "big" },
    });
  });
});

describe("act, at the house card", () => {
  it("plays no tap of a room's", () => {
    const game: Game = { ...gameBegun(HOUSE), place: { kind: "houseCard" } };

    expect(act(game, { kind: "spot", spot: "rug" }, FREE)).toBeNull();
  });
});
