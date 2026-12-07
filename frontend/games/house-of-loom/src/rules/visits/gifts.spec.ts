import catalogs from "../../testing/fixtures/catalogs.json";
import { START } from "../catalog/start";
import type { ThingId } from "../catalog/wardrobe";
import type { Progress } from "../game/game";
import {
  type GiftOf,
  ownedOf,
  ownedRoomThings,
  ownedTiles,
  tileOf,
} from "./gifts";
import { GUESTS } from "./guests";
import { REQUESTS } from "./requests";

/** Returns the most stars each request has given in a game in which each before a number has given one. */
function requestsBefore(number: number): Progress["stars"] {
  return Object.fromEntries(
    REQUESTS.filter((entry) => entry.number < number).map(({ data }) => [
      `request:${data.id}`,
      1,
    ]),
  );
}

/** Returns the most stars each guest has given in a game in which each before a number has given 2. */
function guestsBefore(number: number): Progress["stars"] {
  return Object.fromEntries(
    GUESTS.filter((entry) => entry.number < number).map(({ data }) => [
      `guest:${data.id}`,
      2,
    ]),
  );
}

describe("ownedOf", () => {
  const start: readonly ThingId[] = ["beanie", "scarf", "crown", "daisy"];

  it("returns what a game starts with where no visit has given a star", () => {
    const visits: readonly GiftOf<ThingId>[] = [
      { gift: "monocle", stars: 0 },
      { gift: "medal", stars: 0 },
    ];

    expect([...ownedOf(start, visits)]).toStrictEqual(start);
  });

  it("adds the gift of each visit that has given a star, after what a game starts with, in the visits' order", () => {
    const visits: readonly GiftOf<ThingId>[] = [
      { gift: "topHat", stars: 1 },
      { gift: "medal", stars: 0 },
      { gift: "monocle", stars: 3 },
    ];

    expect([...ownedOf(start, visits)]).toStrictEqual([
      ...start,
      "topHat",
      "monocle",
    ]);
  });

  it("keeps a gift a game starts with in its place", () => {
    const visits: readonly GiftOf<ThingId>[] = [
      { gift: "scarf", stars: 2 },
      { gift: "leaf", stars: 1 },
    ];

    expect([...ownedOf(start, visits)]).toStrictEqual([...start, "leaf"]);
  });
});

describe("tileOf", () => {
  it.each([
    [{ kind: "item", id: "monocle", name: "Monocle" }, "monocle"],
    [{ kind: "cut", id: "bunches", name: "Bunches cut" }, "cut:bunches"],
    [{ kind: "pattern", id: "patch", name: "Patch pattern" }, "pattern:patch"],
    [
      { kind: "backdrop", id: "space", name: "Outer space backdrop" },
      "backdrop:space",
    ],
  ] as const)("names the gift %j as the tile %s", (gift, tile) => {
    expect(tileOf(gift)).toBe(tile);
  });
});

describe("ownedTiles", () => {
  it("owns what a game starts with, in start.json's order, where no request has given a star", () => {
    expect([...ownedTiles({})]).toEqual(START.things);
  });

  it("owns the gift of each request with a star after what a game starts with, in the requests' order, whatever order they were judged in", () => {
    const stars: Progress["stars"] = {
      "request:game-day": 2,
      "request:first-customer": 1,
    };

    expect([...ownedTiles(stars)]).toEqual([
      ...START.things,
      "monocle",
      "medal",
    ]);
  });

  it("owns no gift of a request judged with no star", () => {
    expect(ownedTiles({ "request:first-customer": 0 }).has("monocle")).toBe(
      false,
    );
  });

  it.each(Array.from({ length: 37 }, (_, place) => place + 1))(
    "owns the pinned tiles in order on reaching request %i",
    (number) => {
      const expected = [
        ...catalogs.start.things,
        ...catalogs.requestGifts.slice(0, number - 1),
      ];

      expect([...ownedTiles(requestsBefore(number))]).toEqual(expected);
    },
  );
});

describe("ownedRoomThings", () => {
  it("owns what a game starts with, in start.json's order, where no guest has given a star", () => {
    expect([...ownedRoomThings({})]).toEqual(START.roomThings);
  });

  it("owns the gift of each guest with a star after what a game starts with, in the guests' order, whatever order they were judged in", () => {
    const stars: Progress["stars"] = {
      "guest:team-colors": 1,
      "guest:first-guest": 3,
    };

    expect([...ownedRoomThings(stars)]).toEqual([
      ...START.roomThings,
      "flowerRug",
      "goal",
    ]);
  });

  it.each(Array.from({ length: 7 }, (_, place) => place + 1))(
    "owns the pinned room things in order on reaching guest %i",
    (number) => {
      const expected = [
        ...catalogs.start.roomThings,
        ...catalogs.guestGifts.slice(0, number - 1),
      ];

      expect([...ownedRoomThings(guestsBefore(number))]).toEqual(expected);
    },
  );
});
