import { lessMotionOf } from "./less_motion";

describe("lessMotionOf", () => {
  it.each([
    ["allows motion", true, false],
    ["asks for less", false, true],
  ])(
    "follows the system until the player chooses: where it %s, %s",
    (_, allowsMotion, on) => {
      expect(lessMotionOf(null, allowsMotion)).toBe(on);
    },
  );

  it.each([true, false])(
    "is the player's choice, %s, whatever the system asks",
    (chosen) => {
      expect([lessMotionOf(chosen, true), lessMotionOf(chosen, false)]).toEqual(
        [chosen, chosen],
      );
    },
  );
});
