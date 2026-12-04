import { recordOf } from "@fz/core/records";
import { stepsOf, withStep } from "@fz/core/undo";
import { NO_TURN } from "@fz/dress-up/rules/wishes";
import { type ShortLook, lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import { visitNamed } from "../../testing/visits";
import { ROOMS, ROOM_IDS } from "../catalog/rooms";
import { ROOM_THING_IDS } from "../catalog/room_things";
import { WARDROBE_IDS } from "../catalog/wardrobe";
import type { Decor } from "../house/decor";
import type { Look } from "../look/look";
import type { Gift, VisitKey } from "../visits/visit";
import { visitEntry } from "../visits/visits";
import { type Tap, type TapRules, act, gameBegun } from "./act";
import { playsIn, visitLeft, visiting } from "./act_visits";
import { type Game, type Place, type Progress, UNDO_DEPTH } from "./game";

/** A house each of whose rooms is painted, on boards, but the guest room, done up for the guest before. */
const HOUSE = {
  ...recordOf(ROOM_IDS, () => decorOf({ walls: "paint", floor: "boards" })),
  guestRoom: decorOf({ walls: "starsWall", floor: "carpet", big: "bed" }),
};

/** The rules of a player who owns every tile; a visit's own play no tap's rules. */
const FREE: TapRules = {
  owned: new Set(WARDROBE_IDS),
  keeps: [],
  turn: () => NO_TURN,
  ownedRoomThings: new Set(ROOM_THING_IDS),
  random: () => 0.5,
  roomTurn: () => NO_TURN,
};

/** The monocle, the first request's gift. */
const MONOCLE: Gift = { kind: "item", id: "monocle", name: "Monocle" };

/** The flower rug, the first guest's gift. */
const FLOWER_RUG: Gift = { kind: "room", id: "flowerRug", name: "Flower rug" };

/** The look the first request arrives in. */
const FIRST_CUSTOMER = lookOf({});

/** The look the first guest arrives in. */
const FIRST_GUEST = lookOf({ cut: "curly", dye: "teal", hat: "nightcap" });

/** Returns a game at a place, its look written short, with a step for Undo of the look and of the parlor. */
function gameAt(place: Place, look: ShortLook = { hat: "crown" }): Game {
  const begun = gameBegun(HOUSE);
  return {
    ...begun,
    place,
    look: lookOf(look),
    undo: {
      look: withStep(begun.undo.look, lookOf({})),
      rooms: {
        ...begun.undo.rooms,
        parlor: withStep(begun.undo.rooms.parlor, HOUSE.parlor),
      },
    },
  };
}

/** Returns a game with a visit in play, arrived in a look. */
function withVisit(game: Game, visit: VisitKey, arrived: Look): Game {
  return { ...game, visit: { visit, arrived } };
}

/** Returns a game with progress made. */
function withProgress(game: Game, progress: Progress): Game {
  return { ...game, progress };
}

/** Returns the game a tap leads to, or the game as it was where it changes nothing. */
function after(game: Game, tap: Tap): Game {
  return act(game, tap, FREE)?.game ?? game;
}

/** The dressing room with the necks' shelf open. */
const DRESSING_ROOM: Place = { kind: "dressingRoom", part: "neck" };

/** The front door. */
const FRONT_DOOR: Place = { kind: "frontDoor" };

/** The guest room with its furniture's shelf open. */
const GUEST_ROOM: Place = { kind: "room", room: "guestRoom", part: "big" };

describe("act, choosing a visit", () => {
  it("begins the first request at the front door: in the dressing room, the hats' shelf open, the fuzzball as it arrives, Undo's steps for the look let go", () => {
    const game = gameAt(FRONT_DOOR);
    const visit = visitEntry("request:first-customer")?.data;

    expect(
      act(game, { kind: "visit", visit: "request:first-customer" }, FREE),
    ).toEqual({
      game: {
        ...game,
        place: { kind: "dressingRoom", part: "hat" },
        look: FIRST_CUSTOMER,
        visit: {
          visit: "request:first-customer",
          arrived: FIRST_CUSTOMER,
          home: { look: game.look, house: game.house },
        },
        undo: { ...game.undo, look: stepsOf(UNDO_DEPTH) },
      },
      change: { kind: "begin", visit, left: undefined },
    });
  });

  it("leaves the shelf open where the front door was come to over the dressing room", () => {
    const tapped = act(
      gameAt({ kind: "frontDoor", over: DRESSING_ROOM }),
      { kind: "visit", visit: "request:first-customer" },
      FREE,
    );

    expect(tapped?.game.place).toEqual(DRESSING_ROOM);
  });

  it("leaves the shelf open where the player is in the dressing room", () => {
    const tapped = act(
      gameAt(DRESSING_ROOM),
      { kind: "visit", visit: "request:first-customer" },
      FREE,
    );

    expect(tapped?.game.place).toEqual(DRESSING_ROOM);
  });

  it("has the visitor before it hop off, the look it was dressed in", () => {
    const game = withVisit(
      gameAt(FRONT_DOOR, { hat: "beanie" }),
      "guest:first-guest",
      FIRST_GUEST,
    );

    const tapped = act(
      game,
      { kind: "visit", visit: "request:first-customer" },
      FREE,
    );

    expect(tapped?.change).toMatchObject({
      kind: "begin",
      left: lookOf({ hat: "beanie" }),
    });
  });

  it("begins a guest in the guest room, stripped for it, the furniture's shelf open, its steps for Undo let go", () => {
    const game = gameAt(FRONT_DOOR);
    const guestRoom: Decor = ROOMS.guestRoom.decor;

    const tapped = act(
      game,
      { kind: "visit", visit: "guest:first-guest" },
      FREE,
    );

    expect(tapped?.game).toEqual({
      ...game,
      place: GUEST_ROOM,
      look: FIRST_GUEST,
      house: { ...game.house, guestRoom },
      visit: {
        visit: "guest:first-guest",
        arrived: FIRST_GUEST,
        home: { look: game.look, house: game.house },
      },
      undo: {
        look: stepsOf(UNDO_DEPTH),
        rooms: { ...game.undo.rooms, guestRoom: stepsOf(UNDO_DEPTH) },
      },
    });
  });

  it("begins a visit from what the player left at home for the visit before it, and keeps it for the next to give back", () => {
    const home = { look: lookOf({ hat: "crown" }), house: HOUSE };
    const game: Game = {
      ...gameAt(FRONT_DOOR, { cut: "curly", dye: "teal", hat: "nightcap" }),
      house: {
        ...HOUSE,
        guestRoom: decorOf({ walls: "paint", floor: "boards", rug: "starRug" }),
      },
      visit: { visit: "guest:first-guest", arrived: FIRST_GUEST, home },
    };

    const begun = after(game, {
      kind: "visit",
      visit: "request:first-customer",
    });

    expect({ house: begun.house, home: begun.visit?.home }).toEqual({
      house: HOUSE,
      home,
    });
  });

  it("begins a request once the one before has a star", () => {
    const game = withProgress(gameAt(FRONT_DOOR), {
      stars: { "request:first-customer": 1 },
      woven: undefined,
    });

    const tapped = act(
      game,
      { kind: "visit", visit: "request:beach-day" },
      FREE,
    );

    expect(tapped?.game.visit?.visit).toBe("request:beach-day");
  });

  it.each([
    ["a request still locked", "request:beach-day"],
    ["a guest still locked", "guest:tea-for-two"],
    ["a visit the game has no longer", "request:gone"],
  ] as const)("changes nothing for %s", (_, visit) => {
    expect(act(gameAt(FRONT_DOOR), { kind: "visit", visit }, FREE)).toBeNull();
  });

  it("leaves the game it is handed as it was", () => {
    const game = gameAt(FRONT_DOOR);
    const before = structuredClone(game);

    act(game, { kind: "visit", visit: "guest:first-guest" }, FREE);

    expect(game).toEqual(before);
  });
});

describe("act, Done", () => {
  it("judges a request in the dressing room against the look, keeps its stars, and weaves its gift with its first star", () => {
    const game = withVisit(
      gameAt(DRESSING_ROOM, { hat: "crown", glasses: "shades" }),
      "request:first-customer",
      FIRST_CUSTOMER,
    );
    const visit = visitEntry("request:first-customer")?.data;

    expect(act(game, { kind: "done" }, FREE)).toEqual({
      game: {
        ...game,
        progress: {
          stars: { "request:first-customer": 2 },
          woven: MONOCLE,
        },
      },
      change: {
        kind: "judged",
        visit,
        judged: { granted: [true, true, false], stars: 2 },
        gift: { gift: MONOCLE, isNew: true },
      },
    });
  });

  it("judges a request's wish for something new against the look it was kept arriving in, not its file's", () => {
    const game = withVisit(
      gameAt(DRESSING_ROOM, { cut: "curly", dye: "green" }),
      "request:new-look",
      lookOf({ cut: "round", dye: "blue" }),
    );

    const tapped = act(game, { kind: "done" }, FREE);

    expect(tapped?.change).toMatchObject({
      judged: { granted: [true, true, true], stars: 3 },
    });
  });

  it("judges a guest in the guest room against the room, and weaves its room thing", () => {
    const game = withVisit(
      {
        ...gameAt(GUEST_ROOM),
        house: {
          ...HOUSE,
          guestRoom: decorOf({
            walls: "paint",
            floor: "boards",
            big: "bed",
            window: "squareWindow",
          }),
        },
      },
      "guest:first-guest",
      FIRST_GUEST,
    );

    const tapped = act(game, { kind: "done" }, FREE);

    expect(tapped?.game.progress).toEqual({
      stars: { "guest:first-guest": 2 },
      woven: FLOWER_RUG,
    });
  });

  it("keeps the visit in play, and the most stars it gave before, showing its gift again as the player's with every wish granted", () => {
    const game = withProgress(
      withVisit(
        gameAt(DRESSING_ROOM, {
          hat: "crown",
          glasses: "shades",
          neck: "scarf",
        }),
        "request:first-customer",
        FIRST_CUSTOMER,
      ),
      { stars: { "request:first-customer": 1 }, woven: undefined },
    );

    const tapped = act(game, { kind: "done" }, FREE);

    expect([tapped?.game.visit, tapped?.game.progress]).toEqual([
      game.visit,
      { stars: { "request:first-customer": 3 }, woven: undefined },
    ]);
    expect(tapped?.change).toMatchObject({
      gift: { gift: MONOCLE, isNew: false },
    });
  });

  it("leaves the game it is handed as it was", () => {
    const game = withVisit(
      gameAt(DRESSING_ROOM, { hat: "crown" }),
      "request:first-customer",
      FIRST_CUSTOMER,
    );
    const before = structuredClone(game);

    act(game, { kind: "done" }, FREE);

    expect(game).toEqual(before);
  });

  it.each([
    [
      "a request away from the dressing room",
      withVisit(gameAt(FRONT_DOOR), "request:first-customer", FIRST_CUSTOMER),
    ],
    [
      "a guest away from the guest room",
      withVisit(gameAt(DRESSING_ROOM), "guest:first-guest", FIRST_GUEST),
    ],
    [
      "a guest in another room",
      withVisit(
        gameAt({ kind: "room", room: "parlor", part: "big" }),
        "guest:first-guest",
        FIRST_GUEST,
      ),
    ],
    ["no visit in play", gameAt(DRESSING_ROOM)],
    [
      "a visit the game has no longer",
      withVisit(gameAt(DRESSING_ROOM), "request:gone", FIRST_CUSTOMER),
    ],
  ])("changes nothing for %s", (_, game) => {
    expect(act(game, { kind: "done" }, FREE)).toBeNull();
  });
});

describe("act, Next", () => {
  it("begins the request after the one in play once it has a star", () => {
    const game = after(
      withVisit(
        gameAt(DRESSING_ROOM, { hat: "crown" }),
        "request:first-customer",
        FIRST_CUSTOMER,
      ),
      { kind: "done" },
    );
    const visit = visitEntry("request:beach-day")?.data;

    const tapped = act(game, { kind: "next" }, FREE);

    expect(tapped?.change).toEqual({
      kind: "begin",
      visit,
      left: lookOf({ hat: "crown" }),
    });
  });

  it("begins the guest after the one in play once it has a star", () => {
    const game = withProgress(
      withVisit(gameAt(GUEST_ROOM), "guest:first-guest", FIRST_GUEST),
      { stars: { "guest:first-guest": 1 }, woven: undefined },
    );

    const tapped = act(game, { kind: "next" }, FREE);

    expect(tapped?.game.visit?.visit).toBe("guest:tea-for-two");
  });

  it.each([
    [
      "a visit with no star",
      withVisit(
        gameAt(DRESSING_ROOM),
        "request:first-customer",
        FIRST_CUSTOMER,
      ),
    ],
    [
      "the last request",
      withProgress(
        withVisit(
          gameAt(DRESSING_ROOM),
          "request:the-fuzz-ball",
          FIRST_CUSTOMER,
        ),
        { stars: { "request:the-fuzz-ball": 3 }, woven: undefined },
      ),
    ],
    ["no visit in play", gameAt(DRESSING_ROOM)],
  ])("changes nothing after %s", (_, game) => {
    expect(act(game, { kind: "next" }, FREE)).toBeNull();
  });
});

describe("act, the front door", () => {
  it("goes to the front door over the place the player is at, the visit kept in play", () => {
    const game = withVisit(
      gameAt(DRESSING_ROOM),
      "request:first-customer",
      FIRST_CUSTOMER,
    );
    const to: Place = { kind: "frontDoor", over: DRESSING_ROOM };

    expect(act(game, { kind: "frontDoor" }, FREE)).toEqual({
      game: { ...game, place: to },
      change: { kind: "moved", from: DRESSING_ROOM, to },
    });
  });

  it("goes to the front door from the house card over the place the card was opened over", () => {
    const card: Place = { kind: "houseCard", over: GUEST_ROOM };

    expect(after(gameAt(card), { kind: "frontDoor" }).place).toEqual({
      kind: "frontDoor",
      over: GUEST_ROOM,
    });
  });

  it("changes nothing at the front door", () => {
    expect(act(gameAt(FRONT_DOOR), { kind: "frontDoor" }, FREE)).toBeNull();
  });
});

describe("act, leaving the house card", () => {
  /** A game on the house card, a gift woven since it was last shown. */
  const ON_CARD = withProgress(gameAt({ kind: "houseCard" }), {
    stars: { "request:first-customer": 1 },
    woven: MONOCLE,
  });

  it.each([
    ["the front door", { kind: "frontDoor" }],
    ["a room", { kind: "room", room: "parlor" }],
    ["a visit", { kind: "visit", visit: "request:beach-day" }],
  ] as const)(
    "lets go of the gift woven as the player goes to %s",
    (_, tap) => {
      expect(after(ON_CARD, tap).progress).toEqual({
        stars: { "request:first-customer": 1 },
        woven: undefined,
      });
    },
  );

  it("leaves the game it is handed as it was", () => {
    const before = structuredClone(ON_CARD);

    act(ON_CARD, { kind: "frontDoor" }, FREE);

    expect(ON_CARD).toEqual(before);
  });

  it("keeps the gift woven as the player goes from elsewhere", () => {
    const game = { ...ON_CARD, place: DRESSING_ROOM };

    expect(after(game, { kind: "frontDoor" }).progress).toEqual(
      ON_CARD.progress,
    );
  });
});

describe("visitLeft", () => {
  it("ends the visit in play, giving back the look and the house left at home, and lets go of Undo's steps for the look and the guest room", () => {
    const home = { look: lookOf({ hat: "crown" }), house: HOUSE };
    const begun = gameAt(GUEST_ROOM, {
      cut: "curly",
      dye: "teal",
      hat: "nightcap",
    });
    const game: Game = {
      ...begun,
      house: {
        ...HOUSE,
        guestRoom: decorOf({ walls: "paint", floor: "boards", rug: "starRug" }),
      },
      visit: { visit: "guest:first-guest", arrived: FIRST_GUEST, home },
      undo: {
        look: withStep(begun.undo.look, lookOf({})),
        rooms: {
          ...begun.undo.rooms,
          guestRoom: withStep(begun.undo.rooms.guestRoom, HOUSE.guestRoom),
        },
      },
    };

    expect(visitLeft(game)).toEqual({
      ...game,
      look: home.look,
      house: HOUSE,
      visit: undefined,
      undo: {
        look: stepsOf(UNDO_DEPTH),
        rooms: { ...game.undo.rooms, guestRoom: stepsOf(UNDO_DEPTH) },
      },
    });
  });

  it("ends a visit kept with nothing left at home, the look and the house left as they are", () => {
    const game = withVisit(
      gameAt(DRESSING_ROOM, { hat: "beanie" }),
      "request:first-customer",
      FIRST_CUSTOMER,
    );

    expect(visitLeft(game)).toEqual({ ...game, visit: undefined });
  });

  it("leaves a game with no visit in play as it is", () => {
    const game = gameAt(DRESSING_ROOM);

    expect(visitLeft(game)).toBe(game);
  });
});

describe("visiting", () => {
  it("has no visit while none is in play", () => {
    expect(visiting(gameAt(DRESSING_ROOM))).toBeUndefined();
  });

  it("has no visit for one the visits' files no longer have", () => {
    const game = withVisit(
      gameAt(DRESSING_ROOM),
      "request:long-gone",
      FIRST_CUSTOMER,
    );

    expect(visiting(game)).toBeUndefined();
  });

  it("judges a request against the look wherever the player is, the look it arrived in kept", () => {
    const game = withVisit(
      gameAt(GUEST_ROOM, { hat: "crown" }),
      "request:first-customer",
      FIRST_CUSTOMER,
    );

    const shown = visiting(game);

    expect([shown?.entry.number, shown?.judged.granted]).toEqual([
      1,
      [true, false, false],
    ]);
  });

  it("judges a guest against the guest room wherever the player is", () => {
    const game = withVisit(
      gameAt(DRESSING_ROOM),
      "guest:first-guest",
      FIRST_GUEST,
    );

    expect(visiting(game)?.judged.granted).toEqual([true, false, false]);
  });
});

describe("playsIn", () => {
  it.each<[string, Place, boolean]>([
    ["the dressing room", DRESSING_ROOM, true],
    ["the guest room", GUEST_ROOM, false],
    ["the front door", FRONT_DOOR, false],
  ])("plays a request in %s: %s", (_, place, here) => {
    expect(playsIn(place, visitNamed("request:first-customer"))).toBe(here);
  });

  it.each<[string, Place, boolean]>([
    ["the guest room", GUEST_ROOM, true],
    ["the parlor", { kind: "room", room: "parlor", part: "big" }, false],
    ["the dressing room", DRESSING_ROOM, false],
  ])("plays a guest in %s: %s", (_, place, here) => {
    expect(playsIn(place, visitNamed("guest:first-guest"))).toBe(here);
  });
});
