import { isListOf, isRecord } from "@fz/core/json";
import { itemAt } from "@fz/core/records";
import { lookOf } from "../../testing/looks";
import {
  designExport,
  designFiles,
  designJson,
} from "../../testing/design_files";
import { GUESTS } from "./guests";
import { NO_KEEPS, REQUESTS, keepsOf, photoOf, requestsIn } from "./requests";
import { REQUEST_SETS } from "./sets";
import type { Visit } from "./visit";
import { requestSetOf } from "./visit_files";

/** The design's sets' files, in the order the sets are played. */
const DESIGN_SETS = designFiles("requests").filter((name) =>
  /^set-.*\.json$/.test(name),
);

/** Returns a request of the game's by its number, from 1. */
function requestAt(number: number): Visit {
  return itemAt(REQUESTS, number - 1).data;
}

/** Returns each request the design's requests.mjs numbers, as its number, its set's id and its id. */
async function designNumbers(): Promise<readonly unknown[]> {
  const requests = await designExport("requests/requests.mjs", "REQUESTS");
  return isListOf(requests, isRecord)
    ? requests.map(({ number, set, request }) => [
        number,
        set,
        isRecord(request) ? request["id"] : undefined,
      ])
    : [];
}

describe("REQUEST_SETS", () => {
  it("are the design's four sets, each as its file reads, in the order they are played", () => {
    expect(REQUEST_SETS).toEqual(
      DESIGN_SETS.map((name) => requestSetOf(designJson(`requests/${name}`))),
    );
  });
});

describe("REQUESTS", () => {
  it("number the requests 1 to 36 through their sets, as the design's requests.mjs does", async () => {
    const numbers = await designNumbers();

    expect(
      REQUESTS.map(({ number, set, data }) => [number, set.id, data.id]),
    ).toEqual(numbers);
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
