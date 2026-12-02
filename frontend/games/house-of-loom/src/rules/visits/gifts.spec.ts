import { designCall } from "../../testing/design_files";
import { START } from "../catalog/start";
import { WARDROBE, type WardrobeId, isThingId } from "../catalog/wardrobe";
import type { Progress } from "../game/game";
import { ownedRoomThings, ownedTiles, tileOf } from "./gifts";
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

/** Returns the ids of the tiles of a kind, as `cut:` or `backdrop:`, in order. */
function idsOf(tiles: readonly WardrobeId[], kind: string): readonly string[] {
  return tiles
    .filter((tile) => tile.startsWith(`${kind}:`))
    .map((tile) => tile.slice(kind.length + 1));
}

/** Returns the things of the tiles that go in a slot, in order. */
function thingsIn(
  tiles: readonly WardrobeId[],
  slot: string,
): readonly string[] {
  return tiles.filter(
    (tile) => isThingId(tile) && WARDROBE[tile].slot === slot,
  );
}

/** Returns the tiles a player owns as the design's solve.mjs lays out a wardrobe, each kind in order. */
function asDesignWardrobe(tiles: ReadonlySet<WardrobeId>): unknown {
  const listed = [...tiles];
  return {
    cuts: idsOf(listed, "cut"),
    patterns: idsOf(listed, "pattern"),
    backdrops: idsOf(listed, "backdrop"),
    items: {
      hat: thingsIn(listed, "hat"),
      glasses: thingsIn(listed, "glasses"),
      neck: thingsIn(listed, "neck"),
      face: thingsIn(listed, "face"),
      seat: thingsIn(listed, "seat"),
      clinger: thingsIn(listed, "clingers"),
    },
  };
}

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
    "owns what the design's wardrobeAt() gives on reaching request %i, each kind in its order",
    async (number) => {
      const wardrobe = await designCall(
        "sketch/solve.mjs",
        "wardrobeAt",
        number,
      );

      expect(asDesignWardrobe(ownedTiles(requestsBefore(number)))).toEqual(
        wardrobe,
      );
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
    "owns what the design's decorHave() gives on reaching guest %i",
    async (number) => {
      const stars = GUESTS.map((entry) => (entry.number < number ? 2 : 0));
      const owned = await designCall("sketch/house.mjs", "decorHave", stars);

      expect(ownedRoomThings(guestsBefore(number))).toEqual(owned);
    },
  );
});
