import { FUZZBALL_INKS } from "@fz/phaser/color";
import { artPalette } from "./art_palette";
import { skyPalette } from "./palette";

/** The roles of a page, as a palette's stylesheet sets them. */
const ROLES = {
  panel: "#182845",
  text: "#f1f5fd",
  muted: "#92a4c0",
  warning: "#fee267",
};

describe("artPalette", () => {
  it("draws the sky as before, static in the warning color and a yawn in the muted text", () => {
    const palette = artPalette(ROLES, "dark");

    expect(palette).toMatchObject({
      ...skyPalette(ROLES),
      static: 0xfee267,
      yawn: 0x92a4c0,
    });
  });

  it("washes the text over the sky for its specks and the rug, the fringe the most", () => {
    const roles = { ...ROLES, panel: "#000000", text: "#ffffff" };

    const { speck, rug, rugBand, rugFringe } = artPalette(roles, "dark");

    expect({ speck, rug, rugBand, rugFringe }).toEqual({
      speck: 0x1a1a1a,
      rug: 0x141414,
      rugBand: 0x333333,
      rugFringe: 0x595959,
    });
  });

  it.each(["light", "dark"] as const)(
    "gives each fuzzball its kind's ink in a %s palette: blue, violet, gold, coral, green and pink",
    (mode) => {
      const { fur } = artPalette(ROLES, mode);

      expect(Object.values(fur)).toEqual(
        [5, 6, 2, 0, 3, 7].map((place) => FUZZBALL_INKS[mode][place]),
      );
    },
  );
});
