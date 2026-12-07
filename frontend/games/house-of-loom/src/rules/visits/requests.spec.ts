import { itemAt } from "@fz/core/records";
import { canonicalDigest } from "../../testing/digest";
import catalogs from "../../testing/fixtures/catalogs.json";
import { lookOf } from "../../testing/looks";
import { GUESTS } from "./guests";
import { NO_KEEPS, REQUESTS, keepsOf, photoOf, requestsIn } from "./requests";
import { REQUEST_SETS } from "./data/sets";
import type { Visit } from "./visit";

/** Returns a request of the game's by its number, from 1. */
function requestAt(number: number): Visit {
  return itemAt(REQUESTS, number - 1).data;
}

describe("REQUEST_SETS", () => {
  it("lists the four sets with their pinned metadata and request counts in play order", () => {
    expect(
      REQUEST_SETS.map(({ id, name, brings, requests }) => ({
        id,
        name,
        brings,
        count: requests.length,
      })),
    ).toEqual([
      {
        id: "opening-day",
        name: "Opening day",
        brings: "The shelves, the 8 styles, clingers, seats, backdrops and dye",
        count: 9,
      },
      {
        id: "static",
        name: "Static",
        brings: "The 4 charges of static, patterns, and colors that match",
        count: 9,
      },
      {
        id: "picky-customers",
        name: "Picky customers",
        brings:
          "Things a fuzzball won't wear, things it keeps on, and secret wishes",
        count: 9,
      },
      {
        id: "the-fuzz-ball",
        name: "The Fuzz Ball",
        brings: "A photo to copy, and wishes about a whole look",
        count: 9,
      },
    ]);
  });

  it("matches the pinned canonical digest of all four parsed request sets", () => {
    expect(canonicalDigest(REQUEST_SETS)).toBe(catalogs.requestSetsDigest);
  });
});

describe("REQUESTS", () => {
  it("number the requests 1 to 36 through their sets, in pinned order", () => {
    expect(
      REQUESTS.map(({ number, set, data }) => [number, set.id, data.id]),
    ).toEqual(catalogs.requests);
  });

  it("number each request as its set's file does", () => {
    expect(REQUESTS.map(({ data }) => data.number)).toEqual(
      REQUESTS.map(({ number }) => number),
    );
  });

  it("keep beside each request the set it is in, as read", () => {
    expect(REQUESTS.map(({ set }) => REQUEST_SETS.indexOf(set))).toEqual(
      Array.from({ length: 36 }, (_, place) => Math.floor(place / 9)),
    );
  });

  it("give each request an id of its own", () => {
    expect(new Set(REQUESTS.map(({ data }) => data.id)).size).toBe(36);
  });
});

describe("keepsOf", () => {
  it("returns the parts of its look a request keeps", () => {
    expect([20, 24, 26].map((number) => keepsOf(requestAt(number)))).toEqual([
      ["hat"],
      ["fur"],
      ["glasses"],
    ]);
  });

  it.each([
    ["a request that keeps nothing", requestAt(1)],
    ["a guest", itemAt(GUESTS, 0).data],
    ["no visit", undefined],
  ])("returns the one list of none for %s", (_, visit) => {
    expect(keepsOf(visit)).toBe(NO_KEEPS);
  });
});

describe("requestsIn", () => {
  it("returns a set's requests, in the order they are played", () => {
    expect(
      requestsIn(itemAt(REQUEST_SETS, 1)).map(({ number }) => number),
    ).toEqual([10, 11, 12, 13, 14, 15, 16, 17, 18]);
  });

  it("returns a set's requests from another list handed in", () => {
    const first = itemAt(REQUESTS, 0);
    const third = itemAt(REQUESTS, 2);

    expect(
      requestsIn(itemAt(REQUEST_SETS, 0), [itemAt(REQUESTS, 9), third, first]),
    ).toEqual([third, first]);
  });
});

describe("photoOf", () => {
  it("returns the look in the photo a request brings", () => {
    expect(photoOf(requestAt(28))).toEqual(
      lookOf({
        cut: "curly",
        dye: "coral",
        backdrop: "beach",
        hat: "sunHat",
        glasses: "shades",
        neck: "garland",
      }),
    );
  });

  it.each([
    ["a request that brings none", requestAt(27)],
    ["a guest", itemAt(GUESTS, 0).data],
    ["no visit", undefined],
  ])("returns none for %s", (_, visit) => {
    expect(photoOf(visit)).toBeUndefined();
  });
});
