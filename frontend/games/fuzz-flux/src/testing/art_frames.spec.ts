import { colorNumber } from "@fz/phaser/color";
import { ART_ROLES } from "./art_frames";

describe("ART_ROLES", () => {
  it("gives every role a color no other takes", () => {
    const colors = Object.values(ART_ROLES).map(colorNumber);

    expect(new Set(colors).size).toBe(colors.length);
  });
});
