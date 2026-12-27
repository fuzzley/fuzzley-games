import { LETTERS, SWAYS } from "./flocks";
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
