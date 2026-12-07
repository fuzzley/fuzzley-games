import { canonicalDigest } from "../../../testing/digest";
import catalogs from "../../../testing/fixtures/catalogs.json";
import guests from "./guests.json";
import set1 from "./set-1-opening-day.json";
import set2 from "./set-2-static.json";
import set3 from "./set-3-picky-customers.json";
import set4 from "./set-4-the-fuzz-ball.json";
import { guestListOf, requestSetOf } from "./visit_files";

/** Each set's file as the game keeps it, by its file name. */
const SETS = [
  ["set-1-opening-day", set1],
  ["set-2-static", set2],
  ["set-3-picky-customers", set3],
  ["set-4-the-fuzz-ball", set4],
] as const;

/** A request as a set's file writes it, which keeps its hat and brings a photo. */
const REQUEST = {
  number: 20,
  id: "my-lucky-hat",
  name: "My lucky hat",
  says: "The hat stays on.",
  keeps: ["hat", "fur"],
  wishes: [
    { words: "A seat", wish: { kind: "slot", slot: "seat" } },
    { words: "A hat", wish: { kind: "slot", slot: "hat" } },
    { words: "Glasses", wish: { kind: "slot", slot: "glasses" } },
  ],
  gift: { kind: "cut", id: "bunches", name: "Bunches cut" },
  thanks: "The hat worked.",
  arrives: {
    cut: "curly",
    dye: "green",
    pattern: "plain",
    charge: 1,
    clingers: [{ id: "bow", at: -62, out: 0.98, turn: -14 }],
    backdrop: "plain",
    hat: { id: "witchHat", dye: "gold" },
  },
  photo: {
    cut: "round",
    dye: "coral",
    pattern: "spots",
    second: "gold",
    charge: 2,
    clingers: [],
    backdrop: "room:parlor",
  },
} as const;

/** A guest as the guests' file writes it. */
const GUEST = {
  number: 1,
  id: "first-guest",
  name: "First guest",
  says: "I'm staying the night.",
  arrives: {
    cut: "curly",
    dye: "teal",
    pattern: "plain",
    charge: 1,
    clingers: [],
    backdrop: "plain",
  },
  thanks: "I slept like a ball of wool.",
  wishes: [
    { words: "A bed", wish: { ask: "thing", id: "bed" } },
    { words: "A rug", wish: { ask: "spot", spot: "rug" } },
    { words: "A window", wish: { ask: "spot", spot: "window" } },
  ],
  gift: { kind: "room", id: "flowerRug", name: "Flower rug" },
} as const;

/** Returns a set's file holding one request. */
function setWith(request: unknown): Readonly<Record<string, unknown>> {
  return {
    id: "picky-customers",
    name: "Picky customers",
    brings: "Things it keeps on",
    requests: [request],
  };
}

/** Returns the guests' file holding one guest. */
function guestsWith(guest: unknown): Readonly<Record<string, unknown>> {
  return {
    room: "guestRoom",
    startsAs: { walls: { id: "paint" }, floor: { id: "boards" } },
    guests: [guest],
  };
}

describe("the sets' files", () => {
  it.each(SETS)(
    "keep %s matching its pinned canonical digest",
    (name, file) => {
      expect(canonicalDigest([file])).toBe(catalogs.setDigests[name]);
    },
  );
});

describe("guests.json", () => {
  it("matches its pinned canonical digest", () => {
    expect(canonicalDigest([guests])).toBe(catalogs.guestsDigest);
  });
});

describe("requestSetOf", () => {
  it.each(SETS)("reads %s as its file writes it", (_, file) => {
    expect(requestSetOf(file)).toEqual({
      ...file,
      requests: file.requests.map((request) => ({
        ...request,
        kind: "request",
      })),
    });
  });

  it("reads a request that keeps parts of its look and brings a photo, tagged as a request", () => {
    expect(requestSetOf(setWith(REQUEST)).requests).toEqual([
      { ...REQUEST, kind: "request" },
    ]);
  });

  it.each([
    ["a file that isn't a record", []],
    ["a key it reads none of", { ...setWith(REQUEST), more: 1 }],
    ["a set whose id isn't a slug", { ...setWith(REQUEST), id: "Set 3" }],
    ["a set with no id", { ...setWith(REQUEST), id: undefined }],
    ["a set with no name", { ...setWith(REQUEST), name: "" }],
    ["a set that brings nothing", { ...setWith(REQUEST), brings: 3 }],
    ["requests that aren't a list", { ...setWith(REQUEST), requests: {} }],
    ["a set with no requests", { ...setWith(REQUEST), requests: [] }],
    [
      "2 requests with one id",
      { ...setWith(REQUEST), requests: [REQUEST, { ...REQUEST, number: 21 }] },
    ],
    ["a request that isn't a record", setWith("my-lucky-hat")],
    ["a key a request has none of", setWith({ ...REQUEST, room: "bath" })],
    ["the number 0", setWith({ ...REQUEST, number: 0 })],
    ["a number that isn't whole", setWith({ ...REQUEST, number: 2.5 })],
    ["an id with a space", setWith({ ...REQUEST, id: "my lucky-hat" })],
    ["no id", setWith({ ...REQUEST, id: undefined })],
    ["no name", setWith({ ...REQUEST, name: "" })],
    ["nothing said", setWith({ ...REQUEST, says: undefined })],
    ["no thanks", setWith({ ...REQUEST, thanks: [] })],
    [
      "an arrival with a part it would drop",
      setWith({
        ...REQUEST,
        arrives: { ...REQUEST.arrives, hat: { id: "cape" } },
      }),
    ],
    [
      "an arrival with a key no look has",
      setWith({ ...REQUEST, arrives: { ...REQUEST.arrives, eyes: "wide" } }),
    ],
    ["2 wishes", setWith({ ...REQUEST, wishes: REQUEST.wishes.slice(1) })],
    [
      "a room's wish",
      setWith({
        ...REQUEST,
        wishes: [...REQUEST.wishes.slice(1), GUEST.wishes[0]],
      }),
    ],
    ["a room thing as its gift", setWith({ ...REQUEST, gift: GUEST.gift })],
    [
      "a gift the catalogs lack",
      setWith({
        ...REQUEST,
        gift: { kind: "cut", id: "beanie", name: "Beanie" },
      }),
    ],
    [
      "a gift of a kind there is none of",
      setWith({ ...REQUEST, gift: { kind: "dye", id: "gold", name: "Gold" } }),
    ],
    [
      "a gift of a kind named for what every object has",
      setWith({
        ...REQUEST,
        gift: { kind: "toString", id: "beanie", name: "Beanie" },
      }),
    ],
    [
      "a gift with no name",
      setWith({ ...REQUEST, gift: { kind: "item", id: "beanie" } }),
    ],
    [
      "a gift with a key it reads none of",
      setWith({ ...REQUEST, gift: { ...REQUEST.gift, dye: "gold" } }),
    ],
    [
      "a gift that isn't a record",
      setWith({ ...REQUEST, gift: "cut:bunches" }),
    ],
    [
      "a part it keeps that no look has",
      setWith({ ...REQUEST, keeps: ["eyes"] }),
    ],
    ["what it keeps not a list", setWith({ ...REQUEST, keeps: "hat" })],
    [
      "a photo with a part it would drop",
      setWith({
        ...REQUEST,
        photo: { ...REQUEST.photo, backdrop: "room:attic" },
      }),
    ],
  ])("throws for %s", (_, file) => {
    expect(() => requestSetOf(file)).toThrow(Error);
  });

  it("names the request that doesn't read, and what is wrong with it", () => {
    expect(() =>
      requestSetOf(setWith({ ...REQUEST, says: undefined })),
    ).toThrow('The request "my-lucky-hat": it says nothing.');
  });

  it("names the id 2 requests share", () => {
    expect(() =>
      requestSetOf({ ...setWith(REQUEST), requests: [REQUEST, REQUEST] }),
    ).toThrow('A set of requests: 2 of its visits have the id "my-lucky-hat".');
  });

  it("reads 2 requests with ids of their own", () => {
    const other = { ...REQUEST, number: 21, id: "my-other-hat" };

    expect(
      requestSetOf({ ...setWith(REQUEST), requests: [REQUEST, other] })
        .requests,
    ).toEqual([
      { ...REQUEST, kind: "request" },
      { ...other, kind: "request" },
    ]);
  });

  it("names a request with no id by saying so", () => {
    expect(() => requestSetOf(setWith({ ...REQUEST, id: undefined }))).toThrow(
      "The request with no id: its id isn't one.",
    );
  });
});

describe("guestListOf", () => {
  it("reads guests.json as its file writes it", () => {
    expect(guestListOf(guests)).toEqual({
      ...guests,
      guests: guests.guests.map((guest) => ({ ...guest, kind: "guest" })),
    });
  });

  it("reads the guest room as the game starts it", () => {
    expect(guestListOf(guestsWith(GUEST))).toEqual({
      room: "guestRoom",
      startsAs: { walls: { id: "paint" }, floor: { id: "boards" } },
      guests: [{ ...GUEST, kind: "guest" }],
    });
  });

  it.each([
    ["a file that isn't a record", "guests"],
    ["a key it reads none of", { ...guestsWith(GUEST), set: 5 }],
    [
      "guests who stay in another room",
      { ...guestsWith(GUEST), room: "parlor" },
    ],
    [
      "a room that starts other than the guest room",
      {
        ...guestsWith(GUEST),
        startsAs: { walls: { id: "paint" }, floor: { id: "checkers" } },
      },
    ],
    ["guests that aren't a list", { ...guestsWith(GUEST), guests: GUEST }],
    ["no guests", { ...guestsWith(GUEST), guests: [] }],
    ["2 guests with one id", { ...guestsWith(GUEST), guests: [GUEST, GUEST] }],
    ["a guest that isn't a record", guestsWith(null)],
    ["a key a guest has none of", guestsWith({ ...GUEST, keeps: ["hat"] })],
    ["a guest with no name", guestsWith({ ...GUEST, name: undefined })],
    [
      "a look's wish",
      guestsWith({
        ...GUEST,
        wishes: [...GUEST.wishes.slice(1), REQUEST.wishes[0]],
      }),
    ],
    ["a thing worn as its gift", guestsWith({ ...GUEST, gift: REQUEST.gift })],
  ])("throws for %s", (_, file) => {
    expect(() => guestListOf(file)).toThrow(Error);
  });
});
