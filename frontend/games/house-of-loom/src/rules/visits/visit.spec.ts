import guests from "./data/guests.json";
import set2 from "./data/set-2-static.json";
import set3 from "./data/set-3-picky-customers.json";
import set4 from "./data/set-4-the-fuzz-ball.json";
import {
  type GuestVisit,
  type RequestVisit,
  keyOf,
  kindOfKey,
  numberedIn,
} from "./visit";

/** A request that brings a pattern as its gift, and wishes for any pattern. */
const EARNING_MY_STRIPES: RequestVisit = {
  number: 13,
  id: "earning-my-stripes",
  name: "Earning my stripes",
  says: "A fuzzball on my street has spots. I want a pattern too. And a hat the same color as my fur.",
  wishes: [
    { words: "A pattern", wish: { kind: "pattern" } },
    { words: "A hat", wish: { kind: "slot", slot: "hat" } },
    { words: "A hat to match the fur", wish: { kind: "match", slot: "hat" } },
  ],
  gift: { kind: "pattern", id: "patch", name: "Patch pattern" },
  thanks: "Now I'm the talk of the street. Liana has a new pattern for you.",
  arrives: {
    cut: "round",
    dye: "orange",
    pattern: "plain",
    charge: 1,
    clingers: [],
    backdrop: "plain",
  },
};

/** A request that arrives with a clinger stuck in its fur and a thing on its face. */
const ANYTHING_BUT_PINK: RequestVisit = {
  number: 15,
  id: "anything-but-pink",
  name: "Anything but pink",
  says: "I am so tired of pink. No pink anywhere. I still want 2 clingers and something on my face.",
  wishes: [
    { words: "No pink at all", wish: { kind: "notDye", dye: "pink" } },
    { words: "2 clingers", wish: { kind: "clingers", count: 2 } },
    { words: "Something on the face", wish: { kind: "slot", slot: "face" } },
  ],
  gift: { kind: "item", id: "starPaint", name: "Star paint" },
  thanks: "Not a speck of pink! Liana mixed you some face paint. It's gold.",
  arrives: {
    cut: "round",
    dye: "pink",
    pattern: "plain",
    charge: 1,
    clingers: [{ id: "bow", at: -62, out: 0.98, turn: -14 }],
    backdrop: "plain",
    face: { id: "cheeks" },
  },
};

/** A request that keeps its hat, and brings a cut as its gift. */
const MY_LUCKY_HAT: RequestVisit = {
  number: 20,
  id: "my-lucky-hat",
  name: "My lucky hat",
  says: "The hat stays on. It's lucky. But I'm going to the beach, so make the rest of me sunny. And I'll need a seat.",
  keeps: ["hat"],
  wishes: [
    {
      words: "3 sunny things",
      wish: { kind: "style", style: "sunny", count: 3 },
    },
    { words: "A sunny backdrop", wish: { kind: "place", style: "sunny" } },
    { words: "A seat", wish: { kind: "slot", slot: "seat" } },
  ],
  gift: { kind: "cut", id: "bunches", name: "Bunches cut" },
  thanks: "The hat worked. It always does. Liana has a cut for a sunny day.",
  arrives: {
    cut: "curly",
    dye: "green",
    pattern: "plain",
    charge: 1,
    clingers: [],
    backdrop: "plain",
    hat: { id: "witchHat" },
  },
};

/** A request with a secret wish. */
const GUESS_WHAT_I_LIKE: RequestVisit = {
  number: 21,
  id: "guess-what-i-like",
  name: "Guess what I like",
  says: "Dress me cozy, with a hat. There's one more thing, but I'm too shy to say. I stay up late to look at the sky.",
  wishes: [
    {
      words: "2 cozy things",
      wish: { kind: "style", style: "cozy", count: 2 },
    },
    { words: "A hat", wish: { kind: "slot", slot: "hat" } },
    {
      words: "Something starry",
      secret: true,
      hint: "I stay up late to look at the sky.",
      wish: { kind: "style", style: "starry", count: 1 },
    },
  ],
  gift: { kind: "item", id: "nightcap", name: "Nightcap" },
  thanks: "You guessed! Liana wove a nightcap. I don't sleep much. Take it.",
  arrives: {
    cut: "topknot",
    dye: "violet",
    pattern: "plain",
    charge: 1,
    clingers: [],
    backdrop: "plain",
  },
};

/** A request that brings a photo to copy, and a backdrop as its gift. */
const LIKE_MY_COUSIN: RequestVisit = {
  number: 28,
  id: "like-my-cousin",
  name: "Like my cousin",
  says: "My cousin always looks great. Dress me just like the photo: the things, the fur and the backdrop.",
  wishes: [
    {
      words: "The photo's hat, glasses and neck",
      wish: { kind: "copyThings" },
    },
    { words: "The photo's fur", wish: { kind: "copyFur" } },
    { words: "The photo's backdrop", wish: { kind: "copyPlace" } },
  ],
  gift: { kind: "backdrop", id: "space", name: "Outer space backdrop" },
  thanks: "Nobody can tell us apart! Liana wove you somewhere far away.",
  arrives: {
    cut: "round",
    dye: "blue",
    pattern: "plain",
    charge: 1,
    clingers: [],
    backdrop: "plain",
  },
  photo: {
    cut: "curly",
    dye: "coral",
    pattern: "plain",
    charge: 1,
    clingers: [],
    backdrop: "beach",
    hat: { id: "sunHat" },
    glasses: { id: "shades" },
    neck: { id: "garland" },
  },
};

/** A guest, whose wishes are for its room and whose gift is a room thing. */
const STARGAZER: GuestVisit = {
  number: 4,
  id: "stargazer",
  name: "Stargazer",
  says: "I sleep all day and watch the sky all night. 3 starry things, a window, and walls to match the rug.",
  arrives: {
    cut: "star",
    dye: "violet",
    pattern: "plain",
    charge: 1,
    clingers: [
      { id: "star", at: -62, out: 0.98, turn: -14 },
      { id: "moon", at: 64, out: 0.96, turn: 12 },
    ],
    backdrop: "plain",
    glasses: { id: "starSpecs" },
  },
  thanks: "I counted them all. Liana wove you a telescope. Mine is bigger.",
  wishes: [
    {
      words: "3 starry things",
      wish: { ask: "style", style: "starry", count: 3 },
    },
    { words: "A window", wish: { ask: "spot", spot: "window" } },
    {
      words: "Walls and rug in one color",
      wish: { ask: "sameDye", spots: ["walls", "rug"] },
    },
  ],
  gift: { kind: "room", id: "telescope", name: "Telescope" },
};

describe("RequestVisit", () => {
  it.each([
    { file: "set-2-static", list: set2.requests, request: EARNING_MY_STRIPES },
    { file: "set-2-static", list: set2.requests, request: ANYTHING_BUT_PINK },
    {
      file: "set-3-picky-customers",
      list: set3.requests,
      request: MY_LUCKY_HAT,
    },
    {
      file: "set-3-picky-customers",
      list: set3.requests,
      request: GUESS_WHAT_I_LIKE,
    },
    {
      file: "set-4-the-fuzz-ball",
      list: set4.requests,
      request: LIKE_MY_COUSIN,
    },
  ])("reads $request.id as $file writes it", ({ list, request }) => {
    expect(list.find((entry) => entry.id === request.id)).toEqual(request);
  });
});

describe("GuestVisit", () => {
  it("reads a guest as guests.json writes it", () => {
    expect(guests.guests.find((entry) => entry.id === STARGAZER.id)).toEqual(
      STARGAZER,
    );
  });
});

describe("keyOf", () => {
  it.each([
    {
      visit: { ...MY_LUCKY_HAT, kind: "request" },
      key: "request:my-lucky-hat",
    },
    { visit: { ...STARGAZER, kind: "guest" }, key: "guest:stargazer" },
  ] as const)("keys a visit as $key", ({ visit, key }) => {
    expect(keyOf(visit)).toBe(key);
  });
});

describe("kindOfKey", () => {
  it.each([
    ["request:my-lucky-hat", "request"],
    ["guest:stargazer", "guest"],
    ["request:guest:stargazer", "request"],
  ] as const)("reads %s as a %s's key", (key, kind) => {
    expect(kindOfKey(key)).toBe(kind);
  });
});

describe("numberedIn", () => {
  it("numbers the visits of sets from 1 through the sets in their order, each beside the set it is in, as handed", () => {
    const first = { name: "First", visits: ["a", "b"] };
    const second = { name: "Second", visits: ["c"] };

    const numbered = numberedIn([first, second], (set) => set.visits);

    expect(numbered).toEqual([
      { number: 1, set: first, data: "a" },
      { number: 2, set: first, data: "b" },
      { number: 3, set: second, data: "c" },
    ]);
    expect(numbered.map(({ set }) => set)).toStrictEqual([
      first,
      first,
      second,
    ]);
  });
});
