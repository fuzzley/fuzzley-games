import { START } from "../rules/catalog/start";
import solverFixture from "./fixtures/solver.json";
import { roomThingsAt, tilesAt, wardrobeOf } from "./owned_at";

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

  it("lays out what a player owns on reaching the last request as pinned", () => {
    const { cuts, patterns, backdrops, things } = wardrobeOf(tilesAt(36));
    const { hat, glasses, neck, face, seat, clingers } = things;

    expect({
      cuts,
      patterns,
      backdrops,
      items: { hat, glasses, neck, face, seat, clinger: clingers },
    }).toEqual(solverFixture.wardrobe36);
  });
});
