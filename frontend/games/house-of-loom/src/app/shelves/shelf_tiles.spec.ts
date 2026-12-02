import type { ShelfTile } from "@fz/dress-up/app/shelf";
import { START } from "../../rules/catalog/start";
import type { WardrobeId } from "../../rules/catalog/wardrobe";
import { FUR_PARTS, type Part } from "../../rules/game/game";
import { SLOT_IDS } from "../../rules/catalog/slots";
import type { Look } from "../../rules/look/look";
import { lookOf } from "../../testing/looks";
import { type ShelfOf, type TileId, tapOf, tilesOf } from "./shelf_tiles";

/** Every part of the dressing room's shelves. */
const PARTS: readonly Part[] = [
  ...FUR_PARTS,
  ...SLOT_IDS.filter((slot) => slot !== "fur"),
];

/** What a game owns as it starts. */
const STARTING: ReadonlySet<WardrobeId> = new Set(START.things);

/** Returns what a shelf's tiles are worked out from: a look, what a game starts with, and no marks, unless the spec says otherwise. */
function shelfOf(look: Look, more: Partial<ShelfOf> = {}): ShelfOf {
  return { look, owned: STARTING, marked: false, ...more };
}

/** Returns the names of a part's tiles, Nothing's as "Nothing". */
function namesOf(tiles: readonly ShelfTile<TileId>[]): readonly string[] {
  return tiles.map((tile) => (tile.kind === "nothing" ? "Nothing" : tile.name));
}

/** Returns the ids of a part's tiles that show as worn, Nothing's as null. */
function wornOf(
  tiles: readonly ShelfTile<TileId>[],
): readonly (TileId | null)[] {
  return tiles
    .filter((tile) => tile.worn)
    .map((tile) => (tile.kind === "nothing" ? null : tile.id));
}

/** Returns the names of a part's locked tiles. */
function lockedOf(tiles: readonly ShelfTile<TileId>[]): readonly string[] {
  return tiles.flatMap((tile) =>
    tile.kind === "thing" && tile.locked ? [tile.name] : [],
  );
}

describe("tilesOf", () => {
  it.each<[Part, readonly string[]]>([
    [
      "cut",
      [
        "Round",
        "Spiky",
        "Top-knot",
        "Curly",
        "Fringe",
        "Two tufts",
        "Mohawk",
        "Shaggy",
        "Bunches",
        "Smooth",
        "Star",
        "Swirl",
      ],
    ],
    [
      "dye",
      [
        "Blue",
        "Coral",
        "Gold",
        "Green",
        "Violet",
        "Pink",
        "Teal",
        "Orange",
        "Lime",
        "Cocoa",
        "Lint gray",
        "Cotton white",
      ],
    ],
    ["pattern", ["Plain", "Tips", "Stripes", "Spots", "Patch", "Dipped"]],
    ["charge", ["Sleek", "Soft", "Fluffy", "Frizzy"]],
    [
      "face",
      [
        "Nothing",
        "Rosy cheeks",
        "Freckles",
        "Lashes",
        "Mustache",
        "Star paint",
        "Fangs",
        "Big brows",
      ],
    ],
    [
      "backdrop",
      [
        "Plain",
        "Beach",
        "Snowy hill",
        "On stage",
        "Moonlit night",
        "Playing field",
        "Party",
        "Outer space",
        "Meadow",
        "Loom room",
        "Bedroom",
        "Bath",
        "Guest room",
        "Parlor",
        "Kitchen",
      ],
    ],
  ])("lists the %s shelf's tiles in the design's order", (part, names) => {
    expect(namesOf(tilesOf(part, shelfOf(lookOf({}))))).toEqual(names);
  });

  it.each(["hat", "glasses", "neck", "face", "seat"] as const)(
    "leads the %s shelf with Nothing, and none of the clingers'",
    (part) => {
      expect(tilesOf(part, shelfOf(lookOf({})))[0]?.kind).toBe("nothing");
    },
  );

  it("leads the clingers' shelf with a thing, as the fur can hold several", () => {
    expect(namesOf(tilesOf("clingers", shelfOf(lookOf({}))))[0]).toBe("Daisy");
  });

  it("shows Nothing worn on a bare slot's shelf", () => {
    expect(wornOf(tilesOf("hat", shelfOf(lookOf({}))))).toEqual([null]);
  });

  it.each<[Part, Look, readonly TileId[]]>([
    ["hat", lookOf({ hat: "crown" }), ["crown"]],
    ["seat", lookOf({ seat: { id: "cushion", dye: "gold" } }), ["cushion"]],
    [
      "clingers",
      lookOf({ clingers: ["star", "daisy", "star"] }),
      ["daisy", "star"],
    ],
    ["cut", lookOf({ cut: "curly" }), ["cut:curly"]],
    ["dye", lookOf({ dye: "gold" }), ["dye:gold"]],
    ["pattern", lookOf({ pattern: "tips" }), ["pattern:tips"]],
    ["charge", lookOf({ charge: 3 }), ["charge:3"]],
    ["backdrop", lookOf({ backdrop: "beach" }), ["backdrop:beach"]],
    ["backdrop", lookOf({ backdrop: "room:bedroom" }), ["room:bedroom"]],
  ])(
    "shows what the look has on as worn on the %s shelf",
    (part, look, worn) => {
      expect(wornOf(tilesOf(part, shelfOf(look)))).toEqual(worn);
    },
  );

  it.each<[Part, readonly string[]]>([
    ["cut", ["Mohawk", "Shaggy", "Bunches", "Star", "Swirl"]],
    ["pattern", ["Patch", "Dipped"]],
    [
      "hat",
      [
        "Nightcap",
        "Propeller cap",
        "Top hat",
        "Beret",
        "Pumpkin hat",
        "Sprout",
        "Antennae",
      ],
    ],
    ["backdrop", ["On stage", "Moonlit night", "Outer space"]],
  ])("locks the %s shelf's gifts to come as a game starts", (part, locked) => {
    expect(lockedOf(tilesOf(part, shelfOf(lookOf({}))))).toEqual(locked);
  });

  it.each(["dye", "charge"] as const)(
    "locks none of the %s shelf's tiles",
    (part) => {
      expect(
        lockedOf(tilesOf(part, shelfOf(lookOf({}), { owned: new Set() }))),
      ).toEqual([]);
    },
  );

  it("locks none of the rooms on the backdrop's shelf, but each backdrop not owned", () => {
    const tiles = tilesOf(
      "backdrop",
      shelfOf(lookOf({}), { owned: new Set() }),
    );

    expect(lockedOf(tiles)).toEqual(namesOf(tiles).slice(0, 9));
  });

  it("opens a gift once it is owned", () => {
    const owned = new Set<WardrobeId>([...START.things, "topHat"]);

    expect(
      lockedOf(tilesOf("hat", shelfOf(lookOf({}), { owned }))),
    ).not.toContain("Top hat");
  });

  it("shows no style's mark while no visit is in play", () => {
    const tiles = tilesOf("hat", shelfOf(lookOf({})));

    expect(
      tiles.flatMap((tile) => (tile.kind === "thing" ? tile.marks : [])),
    ).toEqual([]);
  });

  it("marks a thing's first 2 styles while a visit is in play", () => {
    const tiles = tilesOf("hat", shelfOf(lookOf({}), { marked: true }));

    expect(
      tiles.find((tile) => tile.kind === "thing" && tile.id === "beanie"),
    ).toMatchObject({
      marks: [
        { icon: "style-cozy", word: "Cozy" },
        { icon: "style-sporty", word: "Sporty" },
      ],
    });
  });

  it("marks a backdrop's style while a visit is in play", () => {
    const tiles = tilesOf("backdrop", shelfOf(lookOf({}), { marked: true }));

    expect(
      tiles.find(
        (tile) => tile.kind === "thing" && tile.id === "backdrop:beach",
      ),
    ).toMatchObject({
      marks: [{ icon: "style-sunny", word: "Sunny" }],
    });
  });
});

describe("tapOf", () => {
  it.each(PARTS)("gives each tile of the %s shelf a tap", (part) => {
    const ids = tilesOf(part, shelfOf(lookOf({}))).map((tile) =>
      tile.kind === "nothing" ? null : tile.id,
    );

    expect(() => ids.map(tapOf)).not.toThrow();
  });

  it.each<[TileId | null, ReturnType<typeof tapOf>]>([
    [null, { kind: "nothing" }],
    ["crown", { kind: "thing", id: "crown" }],
    ["cut:curly", { kind: "cut", id: "curly" }],
    ["dye:teal", { kind: "dye", id: "teal" }],
    ["pattern:spots", { kind: "pattern", id: "spots" }],
    ["charge:2", { kind: "charge", id: 2 }],
    ["backdrop:meadow", { kind: "backdrop", id: "meadow" }],
    ["room:parlor", { kind: "backdrop", id: "room:parlor" }],
  ])("plays %s as its tap", (id, tap) => {
    expect(tapOf(id)).toEqual(tap);
  });

  it("refuses an id no tile has", () => {
    expect(() => tapOf("hat:crown" as TileId)).toThrow(
      new RangeError("No tile is hat:crown."),
    );
  });
});
