import { type Dice, loadedDice, seededDice } from "./dice";

/** How many states the dice have, which each roll is a share of. */
const STATES = 2 ** 32;

/** Returns the states behind so many rolls of dice, each roll times 2³². */
function statesOf(dice: Dice, count: number): number[] {
  return Array.from({ length: count }, () => dice() * STATES);
}

describe("seededDice()", () => {
  it("rolls the sketch's states from a seed, the first seed's dice of the figures", () => {
    expect(statesOf(seededDice(7919), 4)).toEqual([
      1310375810, 2412411129, 104549892, 3437986195,
    ]);
  });

  it("steps a state of 0 to the increment", () => {
    expect(statesOf(seededDice(0), 2)).toEqual([1013904223, 1196435762]);
  });

  it("steps the highest state as the sketch does, its product exact", () => {
    // A seed of -1 starts at 2³² - 1, whose product passes 2⁵² but not 2⁵³.
    expect(statesOf(seededDice(-1), 2)).toEqual([1012239698, 806866057]);
  });

  it("takes a seed by its low 32 bits", () => {
    // Taken whole, 2⁴⁰ + 7919's first product would pass 2⁵³ and round.
    expect(statesOf(seededDice(2 ** 40 + 7919), 3)).toEqual(
      statesOf(seededDice(7919), 3),
    );
  });
});

describe("loadedDice()", () => {
  it("rolls the numbers given, in turn", () => {
    const dice = loadedDice([0.5, 0.25]);

    expect([dice(), dice()]).toEqual([0.5, 0.25]);
  });

  it("throws for a roll past the last number given", () => {
    const dice = loadedDice([0.5]);
    dice();

    expect(() => dice()).toThrow(
      "The dice were asked for a roll past the 1 loaded.",
    );
  });
});
