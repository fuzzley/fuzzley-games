import {
  answered,
  designGuest,
  designRequest,
  designVisitIds,
  goldenLines,
  goldens,
  goldensOf,
  guestOf,
  lookIn,
  requestOf,
  roomIn,
} from "./golden";
import { lookOf } from "./looks";
import { decorOf } from "./rooms";

describe("goldens", () => {
  it("reads each request's goldens: 300 looks drawn, and its 3 wishes' edges", () => {
    const { requests } = goldens();

    expect(
      requests.map(({ drawn, edges }) => [drawn.length, edges.length]),
    ).toEqual(Array.from({ length: 36 }, () => [300, 3]));
  });

  it("reads each guest's goldens: 300 rooms drawn, and its 3 wishes' edges", () => {
    const { guests } = goldens();

    expect(
      guests.map(({ drawn, edges }) => [drawn.length, edges.length]),
    ).toEqual(Array.from({ length: 6 }, () => [300, 3]));
  });
});

describe("goldensOf", () => {
  /** A request's goldens as the file writes them. */
  const REQUEST = {
    id: "first-customer",
    looks: ["100 1 | round blue plain 1 | hat beanie | - | plain"],
    edges: [{ inside: "100 1 | …", outside: "000 0 | …" }],
  };

  /** A guest's goldens as the file writes them. */
  const GUEST = {
    id: "first-guest",
    rooms: ["000 0 | walls paint, floor boards"],
    edges: [],
  };

  it("reads a request's looks and a guest's rooms as those drawn", () => {
    expect(goldensOf({ requests: [REQUEST], guests: [GUEST] })).toStrictEqual({
      requests: [
        { id: REQUEST.id, drawn: REQUEST.looks, edges: REQUEST.edges },
      ],
      guests: [{ id: GUEST.id, drawn: GUEST.rooms, edges: [] }],
    });
  });

  it.each([
    ["a list", []],
    ["no guests", { requests: [REQUEST] }],
    ["a request with no id", { requests: [{ ...REQUEST, id: 1 }], guests: [] }],
    [
      "a request with rooms",
      { requests: [{ ...GUEST, looks: undefined }], guests: [] },
    ],
    [
      "an edge with nothing outside",
      {
        requests: [{ ...REQUEST, edges: [{ inside: "100 1 | …" }] }],
        guests: [],
      },
    ],
    ["a guest that is words", { requests: [], guests: ["first-guest"] }],
  ])("refuses %s", (_, file) => {
    expect(() => goldensOf(file)).toThrow(TypeError);
  });
});

describe("goldenLines", () => {
  it("lists a visit's lines drawn, then each wish's edge inside and then outside", () => {
    const lines = goldenLines({
      id: "first-guest",
      drawn: ["a", "b"],
      edges: [
        { inside: "c", outside: "d" },
        { inside: "e", outside: "f" },
      ],
    });

    expect(lines).toEqual(["a", "b", "c", "d", "e", "f"]);
  });
});

describe("answered", () => {
  it("writes a golden line with an answer in place of the sketch's", () => {
    const line = "101 2 | walls paint, floor boards, rug braided";

    expect(answered(line, { granted: [false, true, true], stars: 2 })).toBe(
      "011 2 | walls paint, floor boards, rug braided",
    );
  });

  it.each([
    "101 | walls paint, floor boards",
    "1012 3 | walls paint, floor boards",
    "101 2 walls paint, floor boards",
  ])("refuses %j", (line) => {
    expect(() =>
      answered(line, { granted: [true, true, true], stars: 3 }),
    ).toThrow(SyntaxError);
  });
});

describe("lookIn", () => {
  it("reads a look's fur, its things, its clingers and its backdrop", () => {
    const look = lookIn(
      "101 2 | curly pink tips/violet 3 | hat partyHat, face freckles/gold | bow, leaf/teal, bow | beach",
    );

    expect(look).toStrictEqual(
      lookOf({
        cut: "curly",
        dye: "pink",
        pattern: "tips",
        second: "violet",
        charge: 3,
        hat: "partyHat",
        face: { id: "freckles", dye: "gold" },
        clingers: ["bow", { id: "leaf", dye: "teal" }, "bow"],
        backdrop: "beach",
      }),
    );
  });

  it("reads a look that wears nothing, its pattern given no second dye", () => {
    const look = lookIn("000 0 | round blue spots 0 | - | - | plain");

    expect(look).toStrictEqual(
      lookOf({ cut: "round", dye: "blue", pattern: "spots", charge: 0 }),
    );
  });

  it.each([
    ["a cut the catalog lacks", "000 0 | bald blue plain 1 | - | - | plain"],
    ["a charge past Frizzy", "000 0 | round blue plain 4 | - | - | plain"],
    [
      "a slot that holds many",
      "000 0 | round blue plain 1 | clingers bow | - | plain",
    ],
    [
      "a thing in 2 dyes",
      "000 0 | round blue plain 1 | - | bow/teal/gold | plain",
    ],
    [
      "a thing with its slot twice",
      "000 0 | round blue plain 1 | hat hat beanie | - | plain",
    ],
    [
      "a slot named twice",
      "000 0 | round blue plain 1 | hat beanie, hat partyHat | - | plain",
    ],
    ["a room's thing", "000 0 | round blue plain 1 | hat sofa | - | plain"],
    ["a room for a backdrop", "000 0 | round blue plain 1 | - | - | room:bath"],
    ["a part left out", "000 0 | round blue plain 1 | - | plain"],
  ])("refuses %s", (_, line) => {
    expect(() => lookIn(line)).toThrow(SyntaxError);
  });
});

describe("roomIn", () => {
  it("reads a room's things by their spots, a thing's dye where it was given one", () => {
    const room = roomIn(
      "011 2 | walls paint/blue, floor boards, rug braided, corner plant",
    );

    expect(room).toStrictEqual(
      decorOf({
        walls: { id: "paint", dye: "blue" },
        floor: "boards",
        rug: "braided",
        corner: "plant",
      }),
    );
  });

  it.each([
    ["a room with no floor", "000 0 | walls paint, rug braided"],
    ["a room with no walls", "000 0 | floor boards"],
    ["a spot a room hasn't", "000 0 | walls paint, floor boards, roof flags"],
    ["a thing worn", "000 0 | walls paint, floor boards, rug beanie"],
    ["a spot named twice in a row", "000 0 | walls walls paint, floor boards"],
    ["a spot named twice", "000 0 | walls paint, floor boards, walls stripes"],
  ])("refuses %s", (_, line) => {
    expect(() => roomIn(line)).toThrow(SyntaxError);
  });
});

describe("designVisitIds", () => {
  it("lists the design's 36 requests, its sets in turn", () => {
    const ids = designVisitIds("requests");

    expect([ids.length, ids[0], ids[35]]).toEqual([
      36,
      "first-customer",
      "the-fuzz-ball",
    ]);
  });

  it("lists the design's 6 guests", () => {
    const ids = designVisitIds("guests");

    expect([ids.length, ids[0]]).toEqual([6, "first-guest"]);
  });
});

describe("designRequest", () => {
  it("judges a request that brings a photo for that photo", () => {
    const { visitor } = designRequest("like-my-cousin");

    expect(visitor.photo).toStrictEqual(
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

  it("judges a request against the look it arrives in, its photo where it brings none", () => {
    const { visitor } = designRequest("anything-but-pink");

    expect(visitor).toStrictEqual({
      arrived: lookOf({ dye: "pink", face: "cheeks", clingers: ["bow"] }),
      photo: lookOf({ dye: "pink", face: "cheeks", clingers: ["bow"] }),
    });
  });

  it("reads a request's wishes, a secret one with its hint", () => {
    const { wishes } = designRequest("guess-what-i-like");

    expect(wishes[2]).toStrictEqual({
      words: "Something starry",
      secret: true,
      hint: "I stay up late to look at the sky.",
      wish: { kind: "style", style: "starry", count: 1 },
    });
  });

  it("throws for a request the design hasn't", () => {
    expect(() => designRequest("nobody")).toThrow(RangeError);
  });
});

describe("requestOf", () => {
  /** A request's visit as the design's file writes it. */
  const VISIT = {
    id: "a-hat",
    arrives: {},
    wishes: [
      { words: "A hat", wish: { kind: "slot", slot: "hat" } },
      { words: "Glasses", wish: { kind: "slot", slot: "glasses" } },
      { words: "Rosy cheeks", wish: { kind: "slot", slot: "face" } },
    ],
  };

  it("judges a request against the look it arrives in where it brings no photo", () => {
    const { visitor } = requestOf(VISIT);

    expect(visitor.photo).toStrictEqual(lookOf({}));
  });

  it.each([
    ["2 wishes", { ...VISIT, wishes: VISIT.wishes.slice(1) }],
    ["a look it arrives in that doesn't read", { ...VISIT, arrives: "round" }],
    ["a photo that doesn't read", { ...VISIT, photo: [] }],
  ])("throws for a visit with %s", (_, visit) => {
    expect(() => requestOf(visit)).toThrow(TypeError);
  });
});

describe("guestOf", () => {
  it("throws for a visit whose wishes don't read", () => {
    const visit = { id: "a-guest", wishes: [{ words: "A rug" }] };

    expect(() => guestOf(visit)).toThrow(TypeError);
  });
});

describe("designGuest", () => {
  it("reads a guest's wishes", () => {
    expect(designGuest("first-guest")).toStrictEqual([
      { words: "A bed", wish: { ask: "thing", id: "bed" } },
      { words: "A rug", wish: { ask: "spot", spot: "rug" } },
      { words: "A window", wish: { ask: "spot", spot: "window" } },
    ]);
  });

  it("throws for a guest the design hasn't", () => {
    expect(() => designGuest("nobody")).toThrow(RangeError);
  });
});
