import type { Wishes } from "@fz/dress-up/rules/wishes";
import { type ShortLook, lookOf } from "../../testing/looks";
import { thingsWorn } from "./look_things";
import {
  type Visitor,
  dyedCount,
  isNewIn,
  lookGranted,
  lookGrants,
  visitorOf,
} from "./look_wishes";
import type { LookWish, VisitWish } from "./wishes";

/** Describes a case of a wish judged: what it is called, the wish, the look written short and whether the look grants it. */
interface Case {
  readonly name: string;
  readonly wish: LookWish;
  readonly look: ShortLook;
  readonly granted: boolean;
}

/** A visitor that arrived as the plain fuzzball and brought no photo, for a wish that reads neither. */
const PLAIN = visitorOf({}, lookOf({}));

/** Cases of each wish that reads only the look. */
const LOOK_CASES: readonly Case[] = [
  {
    name: "a hat, worn",
    wish: { kind: "slot", slot: "hat" },
    look: { hat: "beanie" },
    granted: true,
  },
  {
    name: "a hat, with glasses alone",
    wish: { kind: "slot", slot: "hat" },
    look: { glasses: "shades" },
    granted: false,
  },
  {
    name: "nothing on the head or eyes, with a neck",
    wish: { kind: "bare", slots: ["hat", "glasses"] },
    look: { neck: "scarf" },
    granted: true,
  },
  {
    name: "nothing on the head or eyes, with glasses",
    wish: { kind: "bare", slots: ["hat", "glasses"] },
    look: { glasses: "shades" },
    granted: false,
  },
  {
    name: "a daisy, stuck in the fur",
    wish: { kind: "item", id: "daisy", words: "A daisy" },
    look: { clingers: ["leaf", "daisy"] },
    granted: true,
  },
  {
    name: "rosy cheeks, worn",
    wish: { kind: "item", id: "cheeks", words: "Rosy cheeks" },
    look: { face: "cheeks" },
    granted: true,
  },
  {
    name: "a daisy, with a leaf alone",
    wish: { kind: "item", id: "daisy", words: "A daisy" },
    look: { clingers: ["leaf"] },
    granted: false,
  },
  {
    name: "2 sunny things, with 2",
    wish: { kind: "style", style: "sunny", count: 2 },
    look: { hat: "sunHat", glasses: "shades" },
    granted: true,
  },
  {
    name: "2 sunny things, with 1",
    wish: { kind: "style", style: "sunny", count: 2 },
    look: { hat: "sunHat", neck: "scarf" },
    granted: false,
  },
  {
    name: "2 sunny things, with 2 daisies, a kind counted once",
    wish: { kind: "style", style: "sunny", count: 2 },
    look: { clingers: ["daisy", "daisy"] },
    granted: false,
  },
  {
    name: "something cozy and starry, in one thing",
    wish: { kind: "both", styles: ["cozy", "starry"] },
    look: { hat: "nightcap" },
    granted: true,
  },
  {
    name: "something cozy and starry, a thing each",
    wish: { kind: "both", styles: ["cozy", "starry"] },
    look: { hat: "beanie", glasses: "starSpecs" },
    granted: false,
  },
  {
    name: "something cozy and starry, with something starry alone",
    wish: { kind: "both", styles: ["cozy", "starry"] },
    look: { clingers: ["star"] },
    granted: false,
  },
  {
    name: "nothing silly, with nothing silly",
    wish: { kind: "notStyle", style: "silly" },
    look: { hat: "beanie" },
    granted: true,
  },
  {
    name: "nothing silly, with a silly clinger",
    wish: { kind: "notStyle", style: "silly" },
    look: { hat: "beanie", clingers: ["bow"] },
    granted: false,
  },
  {
    name: "only starry things, with 2",
    wish: { kind: "only", style: "starry" },
    look: { hat: "nightcap", glasses: "starSpecs" },
    granted: true,
  },
  {
    name: "only starry things, with nothing worn",
    wish: { kind: "only", style: "starry" },
    look: {},
    granted: false,
  },
  {
    name: "only starry things, with one that isn't",
    wish: { kind: "only", style: "starry" },
    look: { hat: "nightcap", neck: "scarf" },
    granted: false,
  },
  {
    name: "a sunny backdrop, on the beach",
    wish: { kind: "place", style: "sunny" },
    look: { backdrop: "beach" },
    granted: true,
  },
  {
    name: "a sunny backdrop, on the Plain one",
    wish: { kind: "place", style: "sunny" },
    look: { backdrop: "plain" },
    granted: false,
  },
  {
    name: "a sunny backdrop, on the snowy hill",
    wish: { kind: "place", style: "sunny" },
    look: { backdrop: "snow" },
    granted: false,
  },
  {
    name: "a sunny backdrop, in a room of the house",
    wish: { kind: "place", style: "sunny" },
    look: { backdrop: "room:parlor" },
    granted: false,
  },
  {
    name: "2 clingers, 2 of a kind",
    wish: { kind: "clingers", count: 2 },
    look: { clingers: ["bow", "bow"] },
    granted: true,
  },
  {
    name: "2 clingers, with 1",
    wish: { kind: "clingers", count: 2 },
    look: { clingers: ["bow"] },
    granted: false,
  },
  {
    name: "gold fur, gold",
    wish: { kind: "furDye", dye: "gold" },
    look: { dye: "gold" },
    granted: true,
  },
  {
    name: "gold fur, blue",
    wish: { kind: "furDye", dye: "gold" },
    look: { dye: "blue" },
    granted: false,
  },
  {
    name: "something gold, dyed gold",
    wish: { kind: "wornDye", dye: "gold", count: 1 },
    look: { hat: { id: "beanie", dye: "gold" } },
    granted: true,
  },
  {
    name: "something gold, gold as it comes",
    wish: { kind: "wornDye", dye: "gold", count: 1 },
    look: { clingers: ["star"] },
    granted: true,
  },
  {
    name: "something gold, with gold fur alone",
    wish: { kind: "wornDye", dye: "gold", count: 1 },
    look: { dye: "gold", hat: "beanie" },
    granted: false,
  },
  {
    name: "2 gold things, with 2 gold stars, a kind counted once",
    wish: { kind: "wornDye", dye: "gold", count: 2 },
    look: { clingers: ["star", "star"] },
    granted: false,
  },
  {
    name: "no pink at all, with none",
    wish: { kind: "notDye", dye: "pink" },
    look: { dye: "blue", hat: "beanie" },
    granted: true,
  },
  {
    name: "no pink at all, with pink fur",
    wish: { kind: "notDye", dye: "pink" },
    look: { dye: "pink" },
    granted: false,
  },
  {
    name: "no pink at all, with a pink hat",
    wish: { kind: "notDye", dye: "pink" },
    look: { hat: "partyHat" },
    granted: false,
  },
  {
    name: "no pink at all, with a second pink clinger",
    wish: { kind: "notDye", dye: "pink" },
    look: { clingers: ["leaf", { id: "leaf", dye: "pink" }] },
    granted: false,
  },
  {
    name: "no pink at all, with pink tips",
    wish: { kind: "notDye", dye: "pink" },
    look: { pattern: "tips", second: "pink" },
    granted: false,
  },
  {
    name: "no pink at all, with plain fur given a pink second dye",
    wish: { kind: "notDye", dye: "pink" },
    look: { pattern: "plain", second: "pink" },
    granted: true,
  },
  {
    name: "no white at all, with spots given no second dye",
    wish: { kind: "notDye", dye: "cotton" },
    look: { pattern: "spots" },
    granted: false,
  },
  {
    name: "a hat to match the fur, coral as it comes",
    wish: { kind: "match", slot: "hat" },
    look: { dye: "coral", hat: "beanie" },
    granted: true,
  },
  {
    name: "a hat to match the fur, dyed teal",
    wish: { kind: "match", slot: "hat" },
    look: { dye: "teal", hat: { id: "beanie", dye: "teal" } },
    granted: true,
  },
  {
    name: "a hat to match the fur, coral on blue",
    wish: { kind: "match", slot: "hat" },
    look: { dye: "blue", hat: "beanie" },
    granted: false,
  },
  {
    name: "a hat to match the fur, with no hat",
    wish: { kind: "match", slot: "hat" },
    look: { dye: "coral", neck: "scarf" },
    granted: false,
  },
  {
    name: "2 things in the fur's color, with 2",
    wish: { kind: "matchFur", count: 2 },
    look: { dye: "coral", hat: "beanie", clingers: ["ladybug"] },
    granted: true,
  },
  {
    name: "2 things in the fur's color, with 1 of 2",
    wish: { kind: "matchFur", count: 2 },
    look: { dye: "coral", hat: "beanie", neck: { id: "scarf", dye: "teal" } },
    granted: false,
  },
  {
    name: "2 things in the fur's color, with 1",
    wish: { kind: "matchFur", count: 2 },
    look: { dye: "coral", hat: "beanie" },
    granted: false,
  },
  {
    name: "2 things all one color, with 2",
    wish: { kind: "allSame", count: 2 },
    look: { hat: { id: "beanie", dye: "teal" }, clingers: ["pompom"] },
    granted: true,
  },
  {
    name: "2 things all one color, in 2 colors",
    wish: { kind: "allSame", count: 2 },
    look: { hat: { id: "beanie", dye: "teal" }, neck: "scarf" },
    granted: false,
  },
  {
    name: "2 things all one color, with 1",
    wish: { kind: "allSame", count: 2 },
    look: { hat: "beanie" },
    granted: false,
  },
  {
    name: "3 things with no color twice, with 3",
    wish: { kind: "rainbow", count: 3 },
    look: { hat: "cap", neck: "scarf", face: "starPaint" },
    granted: true,
  },
  {
    name: "3 things with no color twice, a color twice",
    wish: { kind: "rainbow", count: 3 },
    look: { hat: "cap", neck: "scarf", face: "starPaint", seat: "cushion" },
    granted: false,
  },
  {
    name: "3 things with no color twice, with 2",
    wish: { kind: "rainbow", count: 3 },
    look: { hat: "cap", neck: "scarf" },
    granted: false,
  },
  {
    name: "Fluffy fur, Fluffy",
    wish: { kind: "charge", is: 2 },
    look: { charge: 2 },
    granted: true,
  },
  {
    name: "Fluffy fur, Frizzy",
    wish: { kind: "charge", is: 2 },
    look: { charge: 3 },
    granted: false,
  },
  {
    name: "no frizz, Fluffy",
    wish: { kind: "notCharge", is: 3 },
    look: { charge: 2 },
    granted: true,
  },
  {
    name: "no frizz, Frizzy",
    wish: { kind: "notCharge", is: 3 },
    look: { charge: 3 },
    granted: false,
  },
  {
    name: "nothing Sleek, Soft",
    wish: { kind: "notCharge", is: 0 },
    look: { charge: 1 },
    granted: true,
  },
  {
    name: "a pattern, with tips",
    wish: { kind: "pattern" },
    look: { pattern: "tips" },
    granted: true,
  },
  {
    name: "a pattern, with plain fur",
    wish: { kind: "pattern" },
    look: { pattern: "plain" },
    granted: false,
  },
  {
    name: "tips, with tips",
    wish: { kind: "pattern", id: "tips" },
    look: { pattern: "tips" },
    granted: true,
  },
  {
    name: "tips, with stripes",
    wish: { kind: "pattern", id: "tips" },
    look: { pattern: "stripes" },
    granted: false,
  },
  {
    name: "2 things at most, with 2 and a clinger's kind twice",
    wish: { kind: "atMost", count: 2 },
    look: { hat: "beanie", clingers: ["bow", "bow"] },
    granted: true,
  },
  {
    name: "2 things at most, with 3",
    wish: { kind: "atMost", count: 2 },
    look: { hat: "beanie", clingers: ["bow", "leaf"] },
    granted: false,
  },
  {
    name: "2 things or more, with 2",
    wish: { kind: "atLeast", count: 2 },
    look: { hat: "beanie", seat: "cushion" },
    granted: true,
  },
  {
    name: "2 things or more, with 1 a clinger's kind twice",
    wish: { kind: "atLeast", count: 2 },
    look: { clingers: ["bow", "bow"] },
    granted: false,
  },
  {
    name: "one thing in every place, with all",
    wish: { kind: "full" },
    look: {
      hat: "beanie",
      glasses: "shades",
      neck: "scarf",
      face: "cheeks",
      seat: "cushion",
      clingers: ["bow"],
    },
    granted: true,
  },
  {
    name: "one thing in every place, with no clinger",
    wish: { kind: "full" },
    look: {
      hat: "beanie",
      glasses: "shades",
      neck: "scarf",
      face: "cheeks",
      seat: "cushion",
    },
    granted: false,
  },
  {
    name: "one thing in every place, with no seat",
    wish: { kind: "full" },
    look: {
      hat: "beanie",
      glasses: "shades",
      neck: "scarf",
      face: "cheeks",
      clingers: ["bow"],
    },
    granted: false,
  },
];

/**
 * A visitor that arrived round, blue and Soft on the Plain backdrop, in a
 * beanie and a scarf, with a photo of a curly gold fuzzball on the beach in
 * a party hat and a bow tie, which a wish for something new doesn't read.
 */
const ARRIVED_DRESSED = visitorOf(
  {
    photo: lookOf({
      cut: "curly",
      dye: "gold",
      backdrop: "beach",
      hat: "partyHat",
      neck: "bowTie",
    }),
  },
  lookOf({ cut: "round", dye: "blue", hat: "beanie", neck: "scarf" }),
);

/** Cases of each wish for something other than the visitor arrived in, each judged for {@link ARRIVED_DRESSED}. */
const NEW_CASES: readonly Case[] = [
  {
    name: "a new cut, curly",
    wish: { kind: "newCut" },
    look: { cut: "curly" },
    granted: true,
  },
  {
    name: "a new cut, round",
    wish: { kind: "newCut" },
    look: { cut: "round", dye: "gold" },
    granted: false,
  },
  {
    name: "a new fur color, gold",
    wish: { kind: "newDye" },
    look: { dye: "gold" },
    granted: true,
  },
  {
    name: "a new fur color, blue",
    wish: { kind: "newDye" },
    look: { dye: "blue", cut: "curly" },
    granted: false,
  },
  {
    name: "a new cut, color and static, all 3",
    wish: { kind: "newFur" },
    look: { cut: "curly", dye: "gold", charge: 2 },
    granted: true,
  },
  {
    name: "a new cut, color and static, the static as it was",
    wish: { kind: "newFur" },
    look: { cut: "curly", dye: "gold", charge: 1 },
    granted: false,
  },
  {
    name: "a new cut, color and static, the color as it was",
    wish: { kind: "newFur" },
    look: { cut: "curly", dye: "blue", charge: 2 },
    granted: false,
  },
  {
    name: "a new cut, color and static, the cut as it was",
    wish: { kind: "newFur" },
    look: { cut: "round", dye: "gold", charge: 2 },
    granted: false,
  },
  {
    name: "nothing it came in, in a party hat",
    wish: { kind: "dropped" },
    look: { hat: "partyHat" },
    granted: true,
  },
  {
    name: "nothing it came in, its scarf dyed",
    wish: { kind: "dropped" },
    look: { hat: "partyHat", neck: { id: "scarf", dye: "gold" } },
    granted: false,
  },
  {
    name: "something new in each place, a hat and a neck",
    wish: { kind: "allNew" },
    look: { hat: "partyHat", neck: "bowTie" },
    granted: true,
  },
  {
    name: "something new in each place, its neck bare",
    wish: { kind: "allNew" },
    look: { hat: "partyHat", glasses: "shades" },
    granted: false,
  },
  {
    name: "something new in each place, its scarf kept",
    wish: { kind: "allNew" },
    look: { hat: "partyHat", neck: { id: "scarf", dye: "gold" } },
    granted: false,
  },
  {
    name: "a new backdrop, the beach",
    wish: { kind: "newPlace" },
    look: { backdrop: "beach" },
    granted: true,
  },
  {
    name: "a new backdrop, the Plain one",
    wish: { kind: "newPlace" },
    look: { backdrop: "plain", dye: "gold" },
    granted: false,
  },
];

/** A visitor that arrived as the plain fuzzball with a photo of a curly coral fuzzball on the beach, in a sun hat, shades and a garland. */
const WITH_PHOTO = visitorOf(
  {
    photo: lookOf({
      cut: "curly",
      dye: "coral",
      backdrop: "beach",
      hat: "sunHat",
      glasses: "shades",
      neck: "garland",
    }),
  },
  lookOf({}),
);

/** Cases of each wish to copy the photo, each judged for {@link WITH_PHOTO}. */
const PHOTO_CASES: readonly Case[] = [
  {
    name: "the photo's hat, glasses and neck, dyed",
    wish: { kind: "copyThings" },
    look: {
      hat: { id: "sunHat", dye: "blue" },
      glasses: "shades",
      neck: "garland",
      face: "cheeks",
    },
    granted: true,
  },
  {
    name: "the photo's hat, glasses and neck, its neck bare",
    wish: { kind: "copyThings" },
    look: { hat: "sunHat", glasses: "shades" },
    granted: false,
  },
  {
    name: "the photo's hat, glasses and neck, other glasses",
    wish: { kind: "copyThings" },
    look: { hat: "sunHat", glasses: "goggles", neck: "garland" },
    granted: false,
  },
  {
    name: "the photo's fur, curly and coral",
    wish: { kind: "copyFur" },
    look: { cut: "curly", dye: "coral", charge: 3 },
    granted: true,
  },
  {
    name: "the photo's fur, curly and gold",
    wish: { kind: "copyFur" },
    look: { cut: "curly", dye: "gold" },
    granted: false,
  },
  {
    name: "the photo's fur, round and coral",
    wish: { kind: "copyFur" },
    look: { cut: "round", dye: "coral" },
    granted: false,
  },
  {
    name: "the photo's backdrop, the beach",
    wish: { kind: "copyPlace" },
    look: { backdrop: "beach" },
    granted: true,
  },
  {
    name: "the photo's backdrop, the Plain one",
    wish: { kind: "copyPlace" },
    look: { backdrop: "plain" },
    granted: false,
  },
];

describe("lookGrants", () => {
  it.each(LOOK_CASES)(
    "judges $name as granted: $granted",
    ({ wish, look, granted }) => {
      expect(lookGrants(wish, lookOf(look), PLAIN)).toBe(granted);
    },
  );

  it.each(NEW_CASES)(
    "judges $name, against the look it arrived in, as granted: $granted",
    ({ wish, look, granted }) => {
      expect(lookGrants(wish, lookOf(look), ARRIVED_DRESSED)).toBe(granted);
    },
  );

  it.each(PHOTO_CASES)(
    "judges $name, against the photo, as granted: $granted",
    ({ wish, look, granted }) => {
      expect(lookGrants(wish, lookOf(look), WITH_PHOTO)).toBe(granted);
    },
  );

  it("grants a visitor arrived with nothing worn the wish for nothing it came in, whatever is worn", () => {
    const look = lookOf({ hat: "beanie", clingers: ["bow"] });

    expect(lookGrants({ kind: "dropped" }, look, PLAIN)).toBe(true);
  });

  it("grants a visitor arrived with nothing worn the wish for something new in each place, with nothing worn", () => {
    expect(lookGrants({ kind: "allNew" }, lookOf({}), PLAIN)).toBe(true);
  });

  it("grants the wish to copy a photo without glasses a look without glasses", () => {
    const visitor: Visitor = {
      arrived: lookOf({}),
      photo: lookOf({ hat: "sunHat", neck: "garland" }),
    };
    const look = lookOf({ hat: "sunHat", neck: "garland", seat: "cloud" });

    expect(lookGrants({ kind: "copyThings" }, look, visitor)).toBe(true);
  });
});

describe("lookGranted", () => {
  /** A request's wishes: a hat, glasses, and a secret one for something starry. */
  const WISHES: Wishes<VisitWish<LookWish>> = [
    { words: "A hat", wish: { kind: "slot", slot: "hat" } },
    { words: "Glasses", wish: { kind: "slot", slot: "glasses" } },
    {
      words: "Something starry",
      secret: true,
      hint: "I stay up late to look at the sky.",
      wish: { kind: "style", style: "starry", count: 1 },
    },
  ];

  it("judges each of a request's wishes, in their order", () => {
    const look = lookOf({ glasses: "shades" });

    expect(lookGranted(WISHES, look, PLAIN)).toStrictEqual([
      false,
      true,
      false,
    ]);
  });

  it("judges a secret wish by the wish it keeps", () => {
    const look = lookOf({ hat: "nightcap" });

    expect(lookGranted(WISHES, look, PLAIN)).toStrictEqual([true, false, true]);
  });
});

describe("visitorOf", () => {
  it("keeps the look a request arrived in and its photo", () => {
    const arrived = lookOf({ hat: "beanie" });
    const photo = lookOf({ cut: "curly" });

    expect(visitorOf({ photo }, arrived)).toStrictEqual({ arrived, photo });
  });

  it("takes the look it arrived in for the photo of a request that brings none", () => {
    const arrived = lookOf({ hat: "beanie" });

    expect(visitorOf({}, arrived)).toStrictEqual({ arrived, photo: arrived });
  });
});

describe("dyedCount", () => {
  it("counts the things a look wears that show a dye", () => {
    const things = thingsWorn(
      lookOf({
        hat: { id: "beanie", dye: "gold" },
        neck: { id: "scarf", dye: "gold" },
        glasses: { id: "shades", dye: "teal" },
      }),
    );

    expect(dyedCount(things, "gold")).toBe(2);
  });
});

describe("isNewIn", () => {
  /** The look a visitor arrived in: a beanie, and nothing else worn. */
  const ARRIVED = lookOf({ hat: "beanie" });

  it.each([
    ["another thing where it held one", { hat: "sunHat" }, "hat", true],
    ["the same thing where it held one", { hat: "beanie" }, "hat", false],
    ["nothing where it held something", {}, "hat", false],
    ["nothing where it held nothing", {}, "glasses", true],
  ] as const)(
    "says whether a look with %s is new there",
    (_, look, slot, isNew) => {
      expect(isNewIn(lookOf(look), ARRIVED, slot)).toBe(isNew);
    },
  );
});
