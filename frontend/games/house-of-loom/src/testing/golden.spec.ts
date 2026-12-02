import {
  answered,
  goldenLines,
  goldenOf,
  goldens,
  goldensOf,
  lookIn,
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

describe("goldenOf", () => {
  /** A guest's goldens and another's. */
  const VISITS = [
    { id: "first-guest", drawn: ["a"], edges: [] },
    { id: "stargazer", drawn: ["b"], edges: [] },
  ];

  it("returns a visit's goldens by its id", () => {
    expect(goldenOf(VISITS, "stargazer")).toBe(VISITS[1]);
  });

  it("throws for a visit the list holds none of", () => {
    expect(() => goldenOf(VISITS, "nobody")).toThrow(RangeError);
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
