import { isListOf, isRecord, listOf } from "@fz/core/json";
import { createRandom } from "@fz/core/random";
import { isOneOf, itemAt } from "@fz/core/records";
import { designExport, designFunction } from "../../testing/design_files";
import { lookOf } from "../../testing/looks";
import { WORN_SLOTS } from "../catalog/slots";
import { START } from "../catalog/start";
import { type WardrobeId, isWardrobeId } from "../catalog/wardrobe";
import { ownedOf } from "../visits/owned";
import type { Kept } from "../visits/visit";
import { BARE, type Look } from "./look";
import { readLook } from "./saved_look";
import { type LookRoll, ownedByKind, surpriseLook } from "./surprise";

/** Describes a request of the design's as the specs roll it: its number, the look it arrives in as the design writes it, what it keeps and its gift. */
interface DesignRequest {
  readonly number: number;
  readonly arrives: Readonly<Record<string, unknown>>;
  readonly keeps: readonly Kept[];
  readonly gift: WardrobeId;
}

/** Describes the design's Surprise me as the specs roll it, each part resolved once for every roll: its requests, what it owns as one arrives, and the look it rolls. */
interface DesignSurprise {
  readonly requests: readonly DesignRequest[];
  readonly wardrobeAt: (number: number) => unknown;
  readonly randomLook: (
    request: unknown,
    wardrobe: unknown,
    random: () => number,
  ) => unknown;
}

/** Describes numbers handed out as a random's, in turn, and how many are left. */
interface Dice {
  readonly random: () => number;
  readonly left: () => number;
}

/** Every part of a look a request may keep. */
const KEPT: readonly Kept[] = ["fur", ...WORN_SLOTS];

/** The seeds the specs roll the design's Surprise me and the game's with. */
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

/** Returns the design's 36 requests, each as the specs roll it. */
async function designRequests(): Promise<readonly DesignRequest[]> {
  const requests = await designExport("requests/requests.mjs", "REQUESTS");
  if (!isListOf(requests, isRecord)) {
    throw new TypeError("The design's requests aren't a list.");
  }
  return requests.map(({ number, request }) => {
    if (typeof number !== "number" || !isRecord(request)) {
      throw new TypeError("A request of the design's has no number.");
    }
    const { arrives, keeps = [], gift } = request;
    const kept = listOf(keeps, (part) => (isOneOf(part, KEPT) ? part : null));
    if (!isRecord(arrives) || kept === null || !isWardrobeId(gift)) {
      throw new TypeError(
        `The design's request ${String(number)} doesn't read.`,
      );
    }
    return { number, arrives, keeps: kept, gift };
  });
}

/** Returns what a game owns as a request arrives, by its number: what it starts with and the gift of each request before it, in the order `ownedOf()` keeps them. */
function ownedAt(
  requests: readonly DesignRequest[],
  number: number,
): ReadonlySet<WardrobeId> {
  return ownedOf(
    START.things,
    requests.map((request) => ({
      gift: request.gift,
      stars: request.number < number ? 1 : 0,
    })),
  );
}

/** Returns a look of the design's as the game writes it: a dye that is a thing's own, or a pattern's Cotton white, left out. */
function gameLook(look: unknown): Look {
  const read = readLook(look);
  if (read === null) throw new TypeError("The design's look is no record.");
  return read;
}

/**
 * Returns the look the design's Surprise me rolls for a request, as the
 * game writes it, by a seed, from what the design owns as the request
 * numbered arrives, or as every gift is given for one past the last.
 */
function designRoll(
  { wardrobeAt, randomLook }: DesignSurprise,
  request: { readonly arrives: unknown; readonly keeps?: readonly Kept[] },
  number: number,
  seed: number,
): Look {
  return gameLook(randomLook(request, wardrobeAt(number), createRandom(seed)));
}

describe("surpriseLook", () => {
  // These specs roll the design's Surprise me 5,400 times, each of which
  // would import sketch/solve.mjs twice.
  let design: DesignSurprise;

  beforeAll(async () => {
    design = {
      requests: await designRequests(),
      wardrobeAt: await designFunction("sketch/solve.mjs", "wardrobeAt"),
      randomLook: await designFunction("sketch/solve.mjs", "randomLook"),
    };
  });

  it("rolls each request's look as the design's Surprise me does, draw for draw, what it keeps and all, from what is owned as it arrives", () => {
    const { requests } = design;
    const designed = requests.flatMap((request) =>
      SEEDS.map((seed) => designRoll(design, request, request.number, seed)),
    );

    const rolled = requests.flatMap((request) =>
      SEEDS.map(
        (seed) =>
          surpriseLook(BARE, {
            owned: ownedByKind(ownedAt(requests, request.number)),
            arrived: gameLook(request.arrives),
            keeps: request.keeps,
            random: createRandom(seed),
          }).look,
      ),
    );

    expect(rolled).toStrictEqual(designed);
  });

  it.each([
    { keeps: ["fur"] },
    { keeps: ["hat"] },
    { keeps: ["glasses"] },
    { keeps: ["neck"] },
    { keeps: ["face"] },
    { keeps: ["seat"] },
    { keeps: KEPT },
  ] as const)(
    "rolls each request's look as the design's Surprise me does, draw for draw, keeping $keeps",
    ({ keeps }) => {
      const { requests } = design;
      const seeds = SEEDS.slice(0, 10);
      const designed = requests.flatMap(({ number, arrives }) =>
        seeds.map((seed) =>
          designRoll(design, { arrives, keeps }, number, seed),
        ),
      );

      const rolled = requests.flatMap(({ number, arrives }) =>
        seeds.map(
          (seed) =>
            surpriseLook(BARE, {
              owned: ownedByKind(ownedAt(requests, number)),
              arrived: gameLook(arrives),
              keeps,
              random: createRandom(seed),
            }).look,
        ),
      );

      expect(rolled).toStrictEqual(designed);
    },
  );

  it("rolls the look in play as the design's Surprise me does, draw for draw, where no request is in play, from every gift owned", () => {
    const { requests } = design;
    const seeds = SEEDS.slice(0, 20);
    const everything = requests.length + 1;
    const designed = requests.flatMap(({ arrives }) =>
      seeds.map((seed) => designRoll(design, { arrives }, everything, seed)),
    );

    const rolled = requests.flatMap(({ arrives }) =>
      seeds.map(
        (seed) =>
          surpriseLook(gameLook(arrives), {
            owned: ownedByKind(ownedAt(requests, everything)),
            arrived: undefined,
            keeps: [],
            random: createRandom(seed),
          }).look,
      ),
    );

    expect(rolled).toStrictEqual(designed);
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
