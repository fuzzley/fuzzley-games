import { FLOCKS, LETTERS, SWAYS, flockOfWave } from "./flocks";
import { KINDS, SLEEPER_KINDS } from "./kinds";

describe("LETTERS", () => {
  it("has a letter for every kind of sleeper", () => {
    expect(Object.values(LETTERS).sort()).toEqual([...SLEEPER_KINDS].sort());
  });
});

describe("SWAYS", () => {
  it("has a counter sway's rows go against each other", () => {
    expect(SWAYS.counter.lag).toBe(0.5);
  });

  it("has a ripple's rows go an eighth of a sway behind each other", () => {
    expect(SWAYS.ripple.lag).toBe(0.125);
  });
});

describe("KINDS", () => {
  it("has a deep sleeper alone take 2 sparks, and be worth twice the points", () => {
    const doubled = SLEEPER_KINDS.filter(
      (kind) => KINDS[kind].sparks === 2 && KINDS[kind].worth === 2,
    );
    const others = SLEEPER_KINDS.filter(
      (kind) => KINDS[kind].sparks === 1 && KINDS[kind].worth === 1,
    );

    expect({ doubled, others }).toEqual({
      doubled: ["deep"],
      others: ["light", "yawner", "tumbler", "sinker"],
    });
  });
});

describe("flockOfWave", () => {
  /** Returns the number of the flock each wave of a span brings, the first flock's being 1. */
  function flocksOf(from: number, to: number): number[] {
    return Array.from(
      { length: to - from + 1 },
      (_, index) => FLOCKS.indexOf(flockOfWave(from + index)) + 1,
    );
  }

  it("brings each of the 20 flocks in turn", () => {
    expect(flocksOf(1, 20)).toEqual(FLOCKS.map((_, index) => index + 1));
    expect(FLOCKS).toHaveLength(20);
  });

  it("then goes round those from the 9th on, over and over", () => {
    const round = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

    expect(flocksOf(21, 44)).toEqual([...round, ...round]);
  });
});
