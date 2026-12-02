import { seeded } from "./dice";
import { designSeeded } from "./design_files";

/** The seeds the specs draw from: those the sketch's report draws its first request's looks from and its first and last guest's rooms, and a few beside them. */
const SEEDS: readonly number[] = [
  1,
  1017,
  "first-customer".length * 7919 + 4000,
  7919 * 1 + 4000,
  7919 * 6 + 4000,
  2 ** 31 - 1,
];

/** Returns so many numbers from a source of them. */
function draws(random: () => number, count: number): number[] {
  return Array.from({ length: count }, () => random());
}

describe("seeded", () => {
  it.each(SEEDS)(
    "draws the sketch's numbers from the seed %i",
    async (seed) => {
      const design = draws(await designSeeded(seed), 1000);

      expect(draws(seeded(seed), 1000)).toEqual(design);
    },
  );

  it("draws the sketch's first numbers from a seed", () => {
    expect(draws(seeded(1017), 3)).toEqual([
      261839622 / 2 ** 32,
      4220421659 / 2 ** 32,
      1123255325 / 2 ** 32,
    ]);
  });

  it("takes a seed of 0 as 1", () => {
    expect(draws(seeded(0), 3)).toEqual(draws(seeded(1), 3));
  });

  it.each([
    [2 ** 32 + 1017, 1017],
    [-1, 2 ** 32 - 1],
  ])("takes a seed of %i by its low 32 bits, as %i", (seed, low) => {
    expect(draws(seeded(seed), 3)).toEqual(draws(seeded(low), 3));
  });
});
