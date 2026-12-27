import { STILL, type Steer, asksForSomething } from "./steer";

describe("asksForSomething", () => {
  it.each<Partial<Steer>>([
    { way: -1 },
    { way: 1 },
    { to: 0 },
    { sparks: true },
    { jolt: true },
  ])("says a player asks for something by %o", (asked) => {
    expect(asksForSomething({ ...STILL, ...asked })).toBe(true);
  });

  it.each<Partial<Steer>>([{}, { alwaysSpark: true }])(
    "says a player asks for nothing by %o",
    (asked) => {
      expect(asksForSomething({ ...STILL, ...asked })).toBe(false);
    },
  );
});
