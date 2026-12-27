import {
  type Draws,
  type SeedStream,
  createRandom,
  createXorshift,
  drawAt,
  drawFrom,
  hashOf,
  hashShareOf,
  mixSeed,
  nextDraw,
  nextXorshift,
  randomSeed,
  shuffled,
  xorshiftSeed,
} from "./random";
import { keysOf } from "./records";

/**
 * The seeds each stream mixes from seed 1 for the numbers 1 to 3, which saved
 * games rely on, typed by every stream so a new one is pinned too.
 */
const PINS = {
  draw: [-1640531536, 1013904227, -626627310],
  field: [-2048144790, 198677719, -1849467072],
  makeup: [-1028477388, -2056954773, 1209535134],
  scenery: [374761392, 749522787, 1124284178],
} satisfies Record<SeedStream, readonly number[]>;

/** The seeds each stream mixes from seed −7 for the numbers 1 to 3. */
const NEGATIVE_PINS = {
  draw: [1640531528, -1013904229, 626627306],
  field: [2048144786, -198677713, 1849467064],
  makeup: [1028477388, 2056954771, -1209535130],
  scenery: [-374761400, -749522789, -1124284182],
} satisfies Record<SeedStream, readonly number[]>;

/**
 * Pinned `hashOf()` outputs for a dozen inputs, negative and past 2³¹ among
 * them, which Fuzz Flux's deals and certificates rely on.
 */
const HASH_PINS: readonly (readonly [
  readonly [number, number, number, number],
  number,
])[] = [
  [[0, 0, 0, 0], 947022269],
  [[1, 2, 3, 4], 3803265188],
  [[4, 3, 2, 1], 3112682039],
  [[12345, 7, 0, 3], 693479868],
  [[12345, 7, 1, 3], 3303779923],
  [[12345, 8, 0, 3], 2417337233],
  [[-1, 0, 0, 0], 3746320181],
  [[-7, -1, 5, 21], 2038295008],
  [[2 ** 31, 1, 2, 3], 1167462016],
  [[2 ** 31 + 9, 64, 5, 11], 3035051303],
  [[3e9, 2 ** 32 - 1, 7, 100], 921200846],
  [[-(2 ** 31), 2 ** 33 + 4, 9, 101], 1984837397],
];

describe("createRandom", () => {
  it("keeps Mulberry32's sequence, which saved games rely on", () => {
    const random = createRandom(1);

    const draws = Array.from({ length: 3 }, () => random() * 2 ** 32);

    expect(draws).toEqual([2693262067, 11749833, 2265367787]);
  });

  it("gives the same numbers for the same seed", () => {
    const a = createRandom(42);
    const b = createRandom(42);

    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it("gives other numbers for another seed", () => {
    expect(createRandom(1)()).not.toBe(createRandom(2)());
  });

  it("gives numbers from 0 up to 1", () => {
    const random = createRandom(7);
    const numbers = Array.from({ length: 1000 }, random);

    expect(numbers.every((n) => n >= 0 && n < 1)).toBe(true);
  });
});

/** Returns so many numbers from a source of them. */
function draws(random: () => number, count: number): number[] {
  return Array.from({ length: count }, () => random());
}

describe("createXorshift", () => {
  it("keeps the pinned xorshift sequence, which seeded games rely on", () => {
    const numbers = draws(createXorshift(1017), 4).map((n) => n * 2 ** 32);

    expect(numbers).toEqual([261839622, 4220421659, 1123255325, 2088212869]);
  });

  it("takes a seed of 0 as 1", () => {
    expect(draws(createXorshift(0), 3)).toEqual(draws(createXorshift(1), 3));
  });

  it.each([
    [2 ** 32 + 1017, 1017],
    [-1, 2 ** 32 - 1],
  ])("takes a seed of %i by its low 32 bits, as %i", (seed, low) => {
    expect(draws(createXorshift(seed), 3)).toEqual(
      draws(createXorshift(low), 3),
    );
  });

  it("gives numbers from 0 up to 1", () => {
    const numbers = draws(createXorshift(7), 1000);

    expect(numbers.every((n) => n >= 0 && n < 1)).toBe(true);
  });
});

describe("xorshiftSeed", () => {
  it.each([
    [1017, 1017],
    [0, 1],
    [2 ** 32 + 1017, 1017],
    [-1, 2 ** 32 - 1],
  ])("starts the seed %i at the state %i", (seed, state) => {
    expect(xorshiftSeed(seed)).toBe(state);
  });
});

describe("nextXorshift", () => {
  it("steps a state along the pinned xorshift sequence", () => {
    const first = nextXorshift(1017);

    expect([first, nextXorshift(first)]).toEqual([261839622, 4220421659]);
  });

  it("steps the largest state to another whole number below 2³²", () => {
    const next = nextXorshift(2 ** 32 - 1);

    expect(Number.isInteger(next) && next > 0 && next < 2 ** 32).toBe(true);
  });
});

describe("drawAt", () => {
  it("keeps the numbers a seed draws, which saved games rely on", () => {
    const draws = [1, 2, 3].map((n) => drawAt(1, n) * 2 ** 32);

    expect(draws).toEqual([2197834832, 2224532361, 1846942522]);
  });

  it("keeps the numbers a negative seed draws", () => {
    const draws = [1, 2, 3].map((n) => drawAt(-7, n) * 2 ** 32);

    expect(draws).toEqual([1618267339, 634116645, 624449489]);
  });
});

describe("nextDraw", () => {
  it("draws a seed's numbers in turn, which saved games rely on", () => {
    const field: Draws = { seed: 1, draws: 0 };

    const draws = [nextDraw(field), nextDraw(field)].map((n) => n * 2 ** 32);

    expect(draws).toEqual([2197834832, 2224532361]);
  });

  it("counts each draw", () => {
    const field: Draws = { seed: 1, draws: 4 };

    nextDraw(field);

    expect(field.draws).toBe(5);
  });

  it("draws on from the count a field was saved at", () => {
    const field: Draws = { seed: 1, draws: 1 };

    expect(nextDraw(field) * 2 ** 32).toBe(2224532361);
  });
});

describe("mixSeed", () => {
  it.each(keysOf(PINS))(
    "keeps the seeds its %s stream mixes, which saved games rely on",
    (stream) => {
      expect([1, 2, 3].map((n) => mixSeed(1, n, stream))).toEqual(PINS[stream]);
    },
  );

  it.each(keysOf(NEGATIVE_PINS))(
    "keeps the seeds its %s stream mixes from a negative seed",
    (stream) => {
      expect([1, 2, 3].map((n) => mixSeed(-7, n, stream))).toEqual(
        NEGATIVE_PINS[stream],
      );
    },
  );

  it("mixes a seed apart in every stream, for each of the first thousand numbers", () => {
    const streams = keysOf(PINS);

    const mixed = new Set(
      streams.flatMap((stream) =>
        Array.from({ length: 1000 }, (_, n) => mixSeed(1, n + 1, stream)),
      ),
    );

    expect(mixed.size).toBe(streams.length * 1000);
  });
});

describe("hashOf", () => {
  it.each(HASH_PINS)(
    "keeps the pinned hash for %j, which Fuzz Flux's deals rely on",
    ([a, b, c, d], hashed) => {
      expect(hashOf(a, b, c, d)).toBe(hashed);
    },
  );

  it("gives a whole number from 0 up to 2³²", () => {
    const hashed = Array.from({ length: 1000 }, (_, n) =>
      hashOf(n * 7919, -n, n, 2 ** 31 + n),
    );

    expect(
      hashed.every((h) => Number.isInteger(h) && h >= 0 && h < 2 ** 32),
    ).toBe(true);
  });
});

describe("hashShareOf", () => {
  it.each(HASH_PINS)(
    "keeps the share of the pinned hash for %j, the number over 2³²",
    ([a, b, c, d], hashed) => {
      expect(hashShareOf(a, b, c, d)).toBe(hashed / 2 ** 32);
    },
  );

  it("gives a share from 0 up to 1, never 1", () => {
    const shares = Array.from({ length: 1000 }, (_, n) =>
      hashShareOf(n * 7919, -n, n, 2 ** 31 + n),
    );

    expect(shares.every((share) => share >= 0 && share < 1)).toBe(true);
  });
});

describe("randomSeed", () => {
  it("makes a whole number of 32 bits from the source given", () => {
    expect(randomSeed(() => 0.5)).toBe(-2147483648);
  });
});

describe("drawFrom", () => {
  it("draws the item as far along the list as the random's number says", () => {
    expect(drawFrom(["a", "b", "c", "d"], () => 0.5)).toBe("c");
  });

  it("draws the first item and the last from the ends of the random's numbers", () => {
    const list = ["a", "b", "c"];

    expect([drawFrom(list, () => 0), drawFrom(list, () => 0.99)]).toEqual([
      "a",
      "c",
    ]);
  });

  it("throws a RangeError for an empty list", () => {
    expect(() => drawFrom([], () => 0.5)).toThrow(RangeError);
  });
});

describe("shuffled", () => {
  it("keeps every item", () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8, 9];

    expect(shuffled(items, createRandom(3)).sort()).toEqual(items);
  });

  it("orders them by the source given", () => {
    expect(shuffled(["a", "b", "c"], () => 0)).toEqual(["a", "b", "c"]);
  });

  it("keeps the order a seed gives, which seeded deals rely on", () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8, 9];

    expect(shuffled(items, createRandom(3))).toEqual([
      7, 1, 5, 2, 8, 4, 6, 3, 9,
    ]);
  });
});
