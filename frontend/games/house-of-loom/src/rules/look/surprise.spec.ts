import { createRandom } from "@fz/core/random";
import { itemAt } from "@fz/core/records";
import { canonicalDigest } from "../../testing/digest";
import surprise from "../../testing/fixtures/surprise.json";
import { lookOf } from "../../testing/looks";
import { WORN_SLOTS } from "../catalog/slots";
import { START } from "../catalog/start";
import type { WardrobeId } from "../catalog/wardrobe";
import { ownedOf } from "../visits/owned";
import { REQUESTS } from "../visits/requests";
import { tileOf } from "../visits/gifts";
import type { Kept } from "../visits/visit";
import { BARE } from "./look";
import { type LookRoll, ownedByKind, surpriseLook } from "./surprise";

/** Describes numbers handed out as a random's, in turn, and how many are left. */
interface Dice {
  readonly random: () => number;
  readonly left: () => number;
}

/** Every part of a look a request may keep. */
const KEPT: readonly Kept[] = ["fur", ...WORN_SLOTS];

/** The seeds rolled in the pinned surprise-look fixtures. */
const SEEDS = Array.from({ length: 60 }, (_, at) => 7919 * at + 13);

/** What the specs' player owns, in the order owned: two cuts, two patterns, two hats, a scarf, a star and two backdrops. */
const FEW: readonly WardrobeId[] = [
  "cut:curly",
  "cut:mohawk",
  "pattern:plain",
  "pattern:spots",
  "crown",
  "beanie",
  "scarf",
  "star",
  "backdrop:space",
  "backdrop:beach",
];

/** The draws of a roll from {@link FEW} that leave each of the 5 slots bare, stick no clinger and stand the look on Space. */
const NOTHING_ON = [0.9, 0.9, 0.9, 0.9, 0.9, 0, 0] as const;

/** The draws of a roll from {@link FEW} that give the fur the first cut, Blue, plain, Coral and Soft. */
const PLAIN_FUR = [0, 0, 0.49, 0.1, 0.25] as const;

/** Returns dice that hand out the numbers given, in turn, and throw once every one is drawn. */
function diceOf(...numbers: number[]): Dice {
  let drawn = 0;
  return {
    random: () => itemAt(numbers, drawn++),
    left: () => numbers.length - drawn,
  };
}

/** Returns a roll from {@link FEW} with no request in play, by a random. */
function freeRoll(random: () => number): LookRoll {
  return { owned: ownedByKind(FEW), arrived: undefined, keeps: [], random };
}

/** Returns what a game owns as a request arrives, by its number: what it starts with and the gift of each request before it, in the order `ownedOf()` keeps them. */
function ownedAt(number: number): ReadonlySet<WardrobeId> {
  return ownedOf(
    START.things,
    REQUESTS.map((entry) => ({
      gift: tileOf(entry.data.gift),
      stars: entry.number < number ? 1 : 0,
    })),
  );
}

describe("surpriseLook", () => {
  it.each([
    ["request 1", 0, surprise.look.sampleRequest1Seed0],
    ["request 20 (with keeps)", 19, surprise.look.sampleRequest20Seed0],
  ] as const)(
    "rolls concrete %s look at the first seed as pinned",
    (_, index, expected) => {
      const request = itemAt(REQUESTS, index);
      const seed = itemAt(SEEDS, 0);

      expect(
        surpriseLook(BARE, {
          owned: ownedByKind(ownedAt(request.number)),
          arrived: request.data.arrives,
          keeps: request.data.keeps ?? [],
          random: createRandom(seed),
        }).look,
      ).toStrictEqual(expected);
    },
  );

  it("rolls all 36 requests across 60 seeds to the pinned digest, what each keeps and all, from what is owned as it arrives", () => {
    const rolled = REQUESTS.flatMap(({ number, data }) =>
      SEEDS.map(
        (seed) =>
          surpriseLook(BARE, {
            owned: ownedByKind(ownedAt(number)),
            arrived: data.arrives,
            keeps: data.keeps ?? [],
            random: createRandom(seed),
          }).look,
      ),
    );

    expect({ count: rolled.length, sha256: canonicalDigest(rolled) }).toEqual(
      surprise.look.allRequests60,
    );
  });

  it.each([
    { label: "fur", keeps: ["fur"] },
    { label: "hat", keeps: ["hat"] },
    { label: "glasses", keeps: ["glasses"] },
    { label: "neck", keeps: ["neck"] },
    { label: "face", keeps: ["face"] },
    { label: "seat", keeps: ["seat"] },
    { label: "all", keeps: KEPT },
  ] as const)(
    "rolls all 36 requests across 10 seeds to the pinned digest, keeping $keeps",
    ({ label, keeps }) => {
      const seeds = SEEDS.slice(0, 10);

      const rolled = REQUESTS.flatMap(({ number, data }) =>
        seeds.map(
          (seed) =>
            surpriseLook(BARE, {
              owned: ownedByKind(ownedAt(number)),
              arrived: data.arrives,
              keeps,
              random: createRandom(seed),
            }).look,
        ),
      );

      expect({ count: rolled.length, sha256: canonicalDigest(rolled) }).toEqual(
        surprise.look.keeps10[label],
      );
    },
  );

  it("rolls free-play looks across 20 seeds to the pinned digest, from every gift owned", () => {
    const seeds = SEEDS.slice(0, 20);
    const everything = REQUESTS.length + 1;

    const rolled = REQUESTS.flatMap(({ data }) =>
      seeds.map(
        (seed) =>
          surpriseLook(data.arrives, {
            owned: ownedByKind(ownedAt(everything)),
            arrived: undefined,
            keeps: [],
            random: createRandom(seed),
          }).look,
      ),
    );

    expect({ count: rolled.length, sha256: canonicalDigest(rolled) }).toEqual(
      surprise.look.freePlay20,
    );
  });

  it("rolls the fur from what is owned: a cut, a dye, a pattern owned from the half up, a second dye and a charge", () => {
    const dice = diceOf(0.5, 0, 0.5, 0.5, 0.1, 0.75, ...NOTHING_ON);

    const rolled = surpriseLook(BARE, freeRoll(dice.random));

    expect([rolled.look, dice.left()]).toStrictEqual([
      lookOf({
        cut: "mohawk",
        pattern: "spots",
        second: "coral",
        charge: 3,
        backdrop: "space",
      }),
      0,
    ]);
  });

  it("rolls plain fur below the half, drawing no pattern", () => {
    const dice = diceOf(...PLAIN_FUR, ...NOTHING_ON);

    const rolled = surpriseLook(
      lookOf({ pattern: "spots" }),
      freeRoll(dice.random),
    );

    expect([rolled.look.pattern, dice.left()]).toStrictEqual(["plain", 0]);
  });

  it("leaves out a second dye drawn that is Cotton white, the look's own dropped", () => {
    const dice = diceOf(0, 0, 0.5, 0.5, 0.99, 0.25, ...NOTHING_ON);

    const rolled = surpriseLook(
      lookOf({ pattern: "spots", second: "pink" }),
      freeRoll(dice.random),
    );

    expect(rolled.look).toStrictEqual(
      lookOf({ cut: "curly", pattern: "spots", backdrop: "space" }),
    );
  });

  it("fills a slot below its share with a thing owned of it, given a dye below its share", () => {
    const dice = diceOf(
      ...PLAIN_FUR,
      ...[0.59, 0, 0.29, 0.25],
      ...[0.9, 0.6, 0.9, 0.9],
      ...[0, 0],
    );

    const rolled = surpriseLook(BARE, freeRoll(dice.random));

    expect([rolled.look.hat, rolled.look.neck, dice.left()]).toStrictEqual([
      { id: "crown", dye: "green" },
      undefined,
      0,
    ]);
  });

  it("sticks up to 4 clingers owned, each in the next place in the fur, then stands the look on a backdrop owned", () => {
    const dice = diceOf(
      ...PLAIN_FUR,
      ...[0.9, 0.9, 0.9, 0.9, 0.9],
      ...[0.99, 0, 0.9, 0, 0.9, 0, 0.9, 0, 0.9],
      0.5,
    );

    const rolled = surpriseLook(BARE, freeRoll(dice.random));

    expect([rolled.look, dice.left()]).toStrictEqual([
      lookOf({
        cut: "curly",
        second: "coral",
        clingers: ["star", "star", "star", "star"],
        backdrop: "beach",
      }),
      0,
    ]);
  });

  it("leaves the fur as the request arrived where it keeps the fur, drawing none for it", () => {
    const arrived = lookOf({
      cut: "fringe",
      dye: "lint",
      pattern: "tips",
      second: "pink",
      charge: 3,
    });
    const dice = diceOf(...NOTHING_ON);

    const rolled = surpriseLook(arrived, {
      ...freeRoll(dice.random),
      arrived,
      keeps: ["fur"],
    });

    expect([rolled.look, dice.left()]).toStrictEqual([
      { ...arrived, backdrop: "space" },
      0,
    ]);
  });

  it("makes over the look the request arrived in, each slot it keeps as it came, whatever the look in play, drawing none for it", () => {
    const arrived = lookOf({ hat: "witchHat", glasses: "monocle" });
    const dice = diceOf(...PLAIN_FUR, ...[0.9, 0.9, 0.9], ...[0, 0]);

    const rolled = surpriseLook(lookOf({ neck: "scarf" }), {
      ...freeRoll(dice.random),
      arrived,
      keeps: ["hat", "glasses"],
    });

    expect([rolled.look, dice.left()]).toStrictEqual([
      lookOf({
        cut: "curly",
        second: "coral",
        hat: "witchHat",
        glasses: "monocle",
        backdrop: "space",
      }),
      0,
    ]);
  });

  it("says the look it made over, the look in play, and the look it made", () => {
    const look = lookOf({ hat: "crown" });

    const rolled = surpriseLook(look, {
      ...freeRoll(() => 0.5),
      arrived: lookOf({ hat: "beanie" }),
    });

    expect(rolled.change).toStrictEqual({
      kind: "look",
      how: "surprise",
      was: look,
      is: rolled.look,
    });
  });

  it("throws a RangeError where it rolls a backdrop and the player owns none", () => {
    const owned = ownedByKind(
      FEW.filter((tile) => !tile.startsWith("backdrop:")),
    );

    expect(() => surpriseLook(BARE, { ...freeRoll(() => 0.5), owned })).toThrow(
      RangeError,
    );
  });

  it("leaves the look it is handed as it was", () => {
    const look = lookOf({ hat: "crown", second: "pink", clingers: ["star"] });
    const before = structuredClone(look);

    surpriseLook(
      look,
      freeRoll(() => 0.1),
    );

    expect(look).toStrictEqual(before);
  });
});

describe("ownedByKind", () => {
  it("lays out the tiles owned by their kind, each kind in the order owned", () => {
    const laidOut = ownedByKind(["backdrop:snow", ...FEW, "cut:swirl"]);

    expect(laidOut).toEqual({
      things: ["crown", "beanie", "scarf", "star"],
      cuts: ["curly", "mohawk", "swirl"],
      patterns: ["plain", "spots"],
      backdrops: ["snow", "space", "beach"],
    });
  });
});
