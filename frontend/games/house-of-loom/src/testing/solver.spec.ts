import { isListOf, isRecord } from "@fz/core/json";
import { itemAt } from "@fz/core/records";
import { SIM_TIMEOUT_MS } from "@fz/core/testing";
import { DYE_IDS } from "../rules/catalog/dyes";
import type { RoomThingId } from "../rules/catalog/room_things";
import { START } from "../rules/catalog/start";
import type { Decor } from "../rules/house/decor";
import { judgeLook, judgeRoom } from "../rules/judge/judge";
import { type Visitor, visitorOf } from "../rules/judge/look_wishes";
import type { LookWish, RoomWish } from "../rules/judge/wishes";
import { CLING_SPOTS } from "../rules/look/look";
import { GUESTS } from "../rules/visits/guests";
import { REQUESTS } from "../rules/visits/requests";
import type { GuestVisit, RequestVisit } from "../rules/visits/visit";
import { designCall, designExport } from "./design_files";
import { type ShortLook, lookOf } from "./looks";
import { decorOf } from "./rooms";
import {
  type Wardrobe,
  fewestChanges,
  laidOut,
  lookNearness,
  oneChangeFrom,
  playGuest,
  randomDresser,
  roomNearness,
  roomThingsAt,
  tilesAt,
  wardrobeOf,
} from "./solver";

/** A wardrobe with nothing in it. */
const NOTHING: Wardrobe = wardrobeOf([]);

/** The fuzzball the specs' looks are judged for: plain, as it arrived, with no photo. */
const PLAIN: Visitor = visitorOf({}, lookOf({}));

/** The requests whose searches are quick enough for a spec of every change: a few of each set, those with what they keep among them. */
const QUICK_REQUESTS = [1, 3, 4, 9, 12, 18, 20, 24, 26, 35];

/** Returns a request of the game's, by its number. */
function request(number: number): RequestVisit {
  return itemAt(REQUESTS, number - 1).data;
}

/** Returns a guest of the game's, by its number. */
function guest(number: number): GuestVisit {
  return itemAt(GUESTS, number - 1).data;
}

/** Returns a request of the design's, by its number, as its sketch's solver takes it. */
async function designRequest(number: number): Promise<unknown> {
  const requests = await designExport("requests/requests.mjs", "REQUESTS");
  if (!isListOf(requests, isRecord)) {
    throw new TypeError("The design's requests aren't a list.");
  }
  return requests.find((entry) => entry["number"] === number)?.["request"];
}

/** Returns the wardrobe the design's solver dresses a request from, by the request's number. */
async function designWardrobe(number: number): Promise<unknown> {
  return designCall("sketch/solve.mjs", "wardrobeAt", number);
}

/** Returns each look of a list as its JSON, so two lists compare key order and all. */
function jsonOf(looks: unknown): readonly string[] {
  return isListOf(looks, isRecord)
    ? looks.map((look) => JSON.stringify(look))
    : [];
}

/** Returns a request's wish, as a request makes it, of no words. */
function wished(wish: LookWish): {
  readonly words: string;
  readonly wish: LookWish;
} {
  return { words: "", wish };
}

/** Returns how near a look written short is to granting a wish, for a visitor, the plain fuzzball's where none is handed. */
function nearness(
  wish: LookWish,
  short: ShortLook,
  visitor: Visitor = PLAIN,
): number {
  return lookNearness(wished(wish), lookOf(short), visitor);
}

/** Returns how near a room is to granting a guest's wish. */
function roomNear(wish: RoomWish, decor: Decor): number {
  return roomNearness({ words: "", wish }, decor);
}

/** A room painted, on boards, with nothing else. */
const BARE_ROOM = decorOf({ walls: "paint", floor: "boards" });

describe("tilesAt", () => {
  it("owns what a game starts with on reaching the first request", () => {
    expect(tilesAt(1)).toEqual(START.things);
  });

  it("owns the gift of each request before one, after what a game starts with, in the requests' order", () => {
    expect(tilesAt(3)).toEqual([...START.things, "monocle", "swimRing"]);
  });
});

describe("roomThingsAt", () => {
  it("owns what a game starts with on reaching the first guest", () => {
    expect([...roomThingsAt(1)]).toEqual(START.roomThings);
  });

  it("owns the gift of each guest before one, after what a game starts with, in the guests' order", () => {
    expect([...roomThingsAt(3)]).toEqual([
      ...START.roomThings,
      "flowerRug",
      "rockingHorse",
    ]);
  });
});

describe("wardrobeOf", () => {
  it("lays out the tiles of each kind, and the things of each slot, in the order owned", () => {
    expect(
      wardrobeOf([
        "backdrop:beach",
        "cut:curly",
        "scarf",
        "pattern:spots",
        "cut:round",
        "crown",
        "star",
        "beanie",
      ]),
    ).toEqual({
      cuts: ["curly", "round"],
      patterns: ["spots"],
      backdrops: ["beach"],
      things: {
        hat: ["crown", "beanie"],
        glasses: [],
        neck: ["scarf"],
        face: [],
        seat: [],
        clingers: ["star"],
      },
    });
  });

  it("lays out what a player owns on reaching the last request as the design's wardrobeAt() does", async () => {
    const design = await designWardrobe(36);

    const { cuts, patterns, backdrops, things } = wardrobeOf(tilesAt(36));
    const { hat, glasses, neck, face, seat, clingers } = things;

    expect({
      cuts,
      patterns,
      backdrops,
      items: { hat, glasses, neck, face, seat, clinger: clingers },
    }).toEqual(design);
  });
});

describe("laidOut", () => {
  it.each(REQUESTS)(
    "lays out request $number's arrival as the design's lookOf() does, key for key",
    async ({ number, data }) => {
      const design = await designRequest(number);
      const arrives = isRecord(design) ? design["arrives"] : undefined;

      expect(JSON.stringify(laidOut(data.arrives))).toBe(
        JSON.stringify(arrives),
      );
    },
  );

  it("lays out a pattern's second dye after the backdrop, then the things in their slots' order", () => {
    const look = lookOf({
      seat: "cushion",
      hat: "beanie",
      pattern: "spots",
      second: "gold",
    });

    expect(Object.keys(laidOut(look))).toEqual([
      "cut",
      "dye",
      "pattern",
      "charge",
      "clingers",
      "backdrop",
      "second",
      "hat",
      "seat",
    ]);
  });
});

describe("oneChangeFrom", () => {
  it.each(REQUESTS)(
    "changes request $number's arrival as the design's oneChangeFrom() does, look for look, keeping what it keeps",
    async ({ number, data }) => {
      const arrived = laidOut(data.arrives);
      const design = await designCall(
        "sketch/solve.mjs",
        "oneChangeFrom",
        arrived,
        await designWardrobe(number),
        await designRequest(number),
      );

      const changed = oneChangeFrom(
        arrived,
        wardrobeOf(tilesAt(number)),
        data.keeps ?? [],
      );

      expect(changed.map((look) => JSON.stringify(look))).toEqual(
        jsonOf(design),
      );
    },
  );

  it.each(QUICK_REQUESTS)(
    "changes every 9th look a change from request %i's arrival as the design's oneChangeFrom() does, look for look",
    async (number) => {
      const { arrives, keeps = [] } = request(number);
      const wardrobe = wardrobeOf(tilesAt(number));
      const looks = oneChangeFrom(laidOut(arrives), wardrobe, keeps).filter(
        (_, at) => at % 9 === 0,
      );
      const design = await Promise.all(
        looks.map(async (look) =>
          jsonOf(
            await designCall(
              "sketch/solve.mjs",
              "oneChangeFrom",
              look,
              await designWardrobe(number),
              await designRequest(number),
            ),
          ),
        ),
      );

      const changed = looks.map((look) =>
        oneChangeFrom(look, wardrobe, keeps).map((each) =>
          JSON.stringify(each),
        ),
      );

      expect(changed).toEqual(design);
    },
  );

  it("changes a look with every place in the fur filled as the design's oneChangeFrom() does, sticking in no more", async () => {
    const look = laidOut(
      lookOf({
        pattern: "stripes",
        clingers: CLING_SPOTS.map(() => ({ id: "star", dye: "teal" })),
      }),
    );
    const design = await designCall(
      "sketch/solve.mjs",
      "oneChangeFrom",
      look,
      await designWardrobe(36),
      {},
    );

    const changed = oneChangeFrom(look, wardrobeOf(tilesAt(36)), []);

    expect(changed.map((each) => JSON.stringify(each))).toEqual(jsonOf(design));
  });

  it("makes no change where the wardrobe holds nothing and the request keeps everything", () => {
    expect(
      oneChangeFrom(lookOf({ hat: "beanie" }), NOTHING, [
        "fur",
        "hat",
        "glasses",
        "neck",
        "face",
        "seat",
      ]),
    ).toEqual([]);
  });
});

describe("lookNearness", () => {
  it("counts a wish granted as 1", () => {
    expect(nearness({ kind: "slot", slot: "hat" }, { hat: "crown" })).toBe(1);
  });

  it.each([
    [
      "style",
      { kind: "style", style: "sunny", count: 2 },
      { hat: "sunHat" },
      0.45,
    ],
    ["only, nothing worn", { kind: "only", style: "starry" }, {}, 0.2],
    [
      "only",
      { kind: "only", style: "starry" },
      { hat: "nightcap", neck: "scarf", face: "cheeks" },
      0.3,
    ],
    [
      "notStyle",
      { kind: "notStyle", style: "silly" },
      { hat: "partyHat", neck: "bowTie" },
      0.3,
    ],
    [
      "notDye",
      { kind: "notDye", dye: "pink" },
      { dye: "pink", hat: "partyHat" },
      0.3,
    ],
    [
      "atLeast",
      { kind: "atLeast", count: 4 },
      { hat: "crown", neck: "scarf" },
      0.45,
    ],
    ["clingers", { kind: "clingers", count: 2 }, { clingers: ["star"] }, 0.45],
    [
      "wornDye",
      { kind: "wornDye", dye: "gold", count: 2 },
      { hat: "crown" },
      0.45,
    ],
    [
      "matchFur",
      { kind: "matchFur", count: 3 },
      { dye: "coral", hat: "beanie", neck: "scarf", face: "cheeks" },
      0.3,
    ],
    [
      "allSame",
      { kind: "allSame", count: 3 },
      { hat: "beanie", neck: "scarf", face: "cheeks" },
      0.3,
    ],
    ["allSame, nothing worn", { kind: "allSame", count: 3 }, {}, 0],
    [
      "rainbow",
      { kind: "rainbow", count: 3 },
      { hat: "beanie", neck: "scarf", face: "cheeks" },
      0.3,
    ],
    ["full", { kind: "full" }, { hat: "crown", glasses: "monocle" }, 0.3],
    [
      "full, with a clinger",
      { kind: "full" },
      { hat: "crown", clingers: ["star"] },
      0.3,
    ],
    [
      "bare",
      { kind: "bare", slots: ["hat", "glasses", "neck"] },
      { hat: "crown", neck: "scarf" },
      0.3,
    ],
  ] satisfies readonly (readonly [string, LookWish, ShortLook, number])[])(
    "counts a wish of the kind %s not yet granted as the share of it a look has",
    (_, wish, short, near) => {
      expect(nearness(wish, short)).toBeCloseTo(near, 12);
    },
  );

  it.each([
    ["allNew", { kind: "allNew" }, { hat: "crown", neck: "scarf" }, 0.72],
    ["newFur", { kind: "newFur" }, { cut: "curly", hat: "beanie" }, 0.3],
    ["dropped", { kind: "dropped" }, { hat: "beanie" }, 0.45],
  ] satisfies readonly (readonly [string, LookWish, ShortLook, number])[])(
    "counts a wish of the kind %s not yet granted by the look the visitor arrived in",
    (_, wish, short, near) => {
      const visitor = visitorOf({}, lookOf({ hat: "beanie", neck: "scarf" }));

      expect(nearness(wish, short, visitor)).toBeCloseTo(near, 12);
    },
  );

  it.each([
    ["copyThings", { kind: "copyThings" }, { hat: "sunHat" }, 0.3],
    ["copyFur", { kind: "copyFur" }, { cut: "curly" }, 0.45],
  ] satisfies readonly (readonly [string, LookWish, ShortLook, number])[])(
    "counts a wish of the kind %s not yet granted by the photo the visitor brings",
    (_, wish, short, near) => {
      const photo = lookOf({
        cut: "curly",
        dye: "coral",
        hat: "sunHat",
        glasses: "shades",
        neck: "garland",
      });

      expect(
        nearness(wish, short, visitorOf({ photo }, lookOf({}))),
      ).toBeCloseTo(near, 12);
    },
  );

  it.each([
    { kind: "slot", slot: "glasses" },
    { kind: "item", id: "crown", words: "A crown" },
    { kind: "both", styles: ["cozy", "starry"] },
    { kind: "place", style: "sunny" },
    { kind: "furDye", dye: "gold" },
    { kind: "match", slot: "hat" },
    { kind: "charge", is: 3 },
    { kind: "notCharge", is: 1 },
    { kind: "pattern" },
    { kind: "newCut" },
    { kind: "newDye" },
    { kind: "newPlace" },
    { kind: "atMost", count: 1 },
    { kind: "copyPlace" },
  ] satisfies readonly LookWish[])(
    "counts a wish of the kind $kind not yet granted as 0, since it counts nothing",
    (wish) => {
      const visitor = visitorOf(
        { photo: lookOf({ backdrop: "beach" }) },
        lookOf({}),
      );

      expect(nearness(wish, { hat: "beanie", neck: "scarf" }, visitor)).toBe(0);
    },
  );
});

describe("fewestChanges", () => {
  it.each(QUICK_REQUESTS)(
    "finds the look the design's search finds for request %i, in as many changes",
    async (number) => {
      const found = await designCall(
        "sketch/solve.mjs",
        "fewestChanges",
        await designRequest(number),
        await designWardrobe(number),
      );
      const design = isRecord(found)
        ? { changes: found["changes"], look: JSON.stringify(found["look"]) }
        : found;

      const look = fewestChanges(request(number), wardrobeOf(tilesAt(number)));

      expect(
        look && { changes: look.changes, look: JSON.stringify(look.look) },
      ).toEqual(design);
    },
  );

  it("finds what the design's search finds with another width and depth", async () => {
    const limits = { width: 2, depth: 6 };
    const found = await designCall(
      "sketch/solve.mjs",
      "fewestChanges",
      await designRequest(5),
      await designWardrobe(5),
      limits,
    );
    const design = isRecord(found)
      ? { changes: found["changes"], look: JSON.stringify(found["look"]) }
      : found;

    const look = fewestChanges(request(5), wardrobeOf(tilesAt(5)), limits);

    expect(
      look && { changes: look.changes, look: JSON.stringify(look.look) },
    ).toEqual(design);
  });

  it("finds a look that grants all 3 wishes, judged by the game's judge", () => {
    const { wishes, arrives } = request(9);

    const found = fewestChanges(request(9), wardrobeOf(tilesAt(9)));

    expect(
      found && judgeLook(wishes, found.look, visitorOf({}, arrives)).stars,
    ).toBe(3);
  });

  it("finds no change needed where the look arrived in grants all 3 wishes", () => {
    const arrives = lookOf({ hat: "beanie", glasses: "shades", neck: "scarf" });

    expect(fewestChanges({ ...request(1), arrives }, NOTHING)).toEqual({
      changes: 0,
      look: laidOut(arrives),
    });
  });

  it("finds none within fewer changes than all 3 wishes need", () => {
    expect(
      fewestChanges(request(1), wardrobeOf(tilesAt(1)), { depth: 2 }),
    ).toBeUndefined();
  });

  it("finds none where no change can be made", () => {
    const kept = {
      ...request(1),
      keeps: ["fur", "hat", "glasses", "neck", "face", "seat"],
    } as const;

    expect(fewestChanges(kept, NOTHING)).toBeUndefined();
  });
});

describe("randomDresser", () => {
  it.each([1, 15, 20, 24, 28])(
    "earns request %i each star as often as the design's random dresser does, drawing its looks",
    async (number) => {
      const design = await designCall(
        "sketch/solve.mjs",
        "randomDresser",
        await designRequest(number),
        await designWardrobe(number),
        300,
      );

      expect(randomDresser(request(number), tilesAt(number), 300)).toEqual(
        design,
      );
    },
  );

  it("throws where it is told to draw no looks, which no share can be taken of", () => {
    expect(() => randomDresser(request(1), tilesAt(1), 0)).toThrow(RangeError);
  });

  // 4,000 looks, drawn by the design and by the port, each one call no
  // batch can split: it stays in `pure`, whose coverage reaches the number
  // drawn where none is given, which slows it two or three times over.
  it(
    "draws 4,000 looks where it is told no number, as the design's report does",
    { timeout: SIM_TIMEOUT_MS },
    async () => {
      const design = await designCall(
        "sketch/solve.mjs",
        "randomDresser",
        await designRequest(3),
        await designWardrobe(3),
      );

      expect(randomDresser(request(3), tilesAt(3))).toEqual(design);
    },
  );
});

describe("roomNearness", () => {
  it("counts a wish granted as 1", () => {
    expect(
      roomNear(
        { ask: "spot", spot: "rug" },
        { ...BARE_ROOM, rug: { id: "braided" } },
      ),
    ).toBe(1);
  });

  it("counts a wish for things of a style not yet granted as the share of them a room has", () => {
    const decor = decorOf({
      walls: "woven",
      floor: "boards",
      big: "sofa",
      corner: "plant",
    });

    expect(roomNear({ ask: "style", style: "cozy", count: 3 }, decor)).toBe(
      2 / 3,
    );
  });

  it("counts a wish for things in a dye not yet granted as the share of them a room has, each thing's dye its own where it was given none", () => {
    const decor = decorOf({
      walls: { id: "paint", dye: "blue" },
      floor: "boards",
      rug: "runner",
      corner: { id: "vase", dye: "gold" },
    });

    expect(roomNear({ ask: "dye", dye: "blue", count: 3 }, decor)).toBe(2 / 3);
  });

  it("counts a wish for every spot filled not yet granted as the share of the spots that may be bare a room fills", () => {
    const decor = decorOf({
      walls: "paint",
      floor: "boards",
      rug: "braided",
      big: "sofa",
    });

    expect(roomNear({ ask: "full" }, decor)).toBe(2 / 6);
  });

  it.each([
    { ask: "spot", spot: "window" },
    { ask: "bare", spot: "big" },
    { ask: "thing", id: "loom" },
    { ask: "noStyle", style: "cozy" },
    { ask: "sameDye", spots: ["walls", "rug"] },
  ] satisfies readonly RoomWish[])(
    "counts a wish of the kind $ask not yet granted as 0, since it counts nothing",
    (wish) => {
      const decor = decorOf({ walls: "woven", floor: "boards", big: "sofa" });

      expect(roomNear(wish, decor)).toBe(0);
    },
  );
});

describe("playGuest", () => {
  it.each([1, 3])(
    "plays guest %i as the design's playGuest() does, its decorator's rooms and its search's alike",
    async (number) => {
      const played = await designCall(
        "sketch/house.mjs",
        "playGuest",
        number - 1,
        DYE_IDS,
        200,
      );

      const { atLeast, fewest } = playGuest(
        guest(number),
        roomThingsAt(number),
        { rooms: 200 },
      );

      expect({ atLeast, fewest: fewest?.things }).toEqual(played);
    },
  );

  it("finds a room with as many things as it says, which grants all 3 wishes", () => {
    const { fewest } = playGuest(guest(1), roomThingsAt(1), {
      rooms: 1,
      climbs: 4,
      steps: 200,
    });

    expect(
      fewest && {
        things: Object.keys(fewest.decor).length - 2,
        stars: judgeRoom(guest(1).wishes, fewest.decor).stars,
      },
    ).toEqual({ things: fewest?.things, stars: 3 });
  });

  it("throws where it is told to try no rooms at random, which no share can be taken of", () => {
    expect(() =>
      playGuest(guest(1), roomThingsAt(1), { rooms: 0, climbs: 0 }),
    ).toThrow(RangeError);
  });

  it("finds no room where the player owns none that grants all 3 wishes", () => {
    const owned: ReadonlySet<RoomThingId> = new Set(
      [...roomThingsAt(6)].filter((id) => id !== "loom"),
    );

    expect(
      playGuest(guest(6), owned, { rooms: 10, climbs: 2, steps: 100 }).fewest,
    ).toBeUndefined();
  });

  // 4,000 rooms, played by the design and by the port, one search no batch
  // can split, which takes a second alone: it stays in `pure`, whose
  // coverage reaches the number played where none is given, which slows it
  // two or three times over.
  it(
    "plays 4,000 rooms where it is told no number, as the design's report does",
    { timeout: SIM_TIMEOUT_MS },
    async () => {
      const played = await designCall(
        "sketch/house.mjs",
        "playGuest",
        3,
        DYE_IDS,
      );

      const { atLeast, fewest } = playGuest(guest(4), roomThingsAt(4));

      expect({ atLeast, fewest: fewest?.things }).toEqual(played);
    },
  );
});
