import { isRecord } from "@fz/core/json";
import { cssHex } from "@fz/phaser/color";
import { DYE_IDS } from "../../rules/catalog/dyes";
import { designColors, designText } from "../../testing/design_files";
import { dyeForDesign } from "../../testing/design_palette";
import type { DyeInks } from "../art/art_palette";
import { BERRY, DYE_MAINS, berryInks, dyeInks } from "./dyes";

/** Returns a dye's main color, its shade and its tint, written as the design writes them. */
function written({ main, dark, light }: DyeInks): readonly string[] {
  return [main, dark, light].map(cssHex);
}

describe("DYE_MAINS", () => {
  it.each(["dark", "light"] as const)(
    "takes each dye's main color in a %s palette from the design's palette of that mode, in its order",
    (mode) => {
      const mains = Object.entries(DYE_MAINS[mode]).map(
        ([dye, main]) => [dye, cssHex(main)] as const,
      );

      expect(mains).toEqual(designColors(mode, 6));
    },
  );
});

describe("BERRY", () => {
  it("takes Liana's berry in each mode from the design's", () => {
    const berry = /const BERRY = \{ dark: "(#\w+)", light: "(#\w+)" \};/.exec(
      designText("art/liana.mjs"),
    );

    expect([cssHex(BERRY.dark), cssHex(BERRY.light)]).toEqual(berry?.slice(1));
  });
});

describe("dyeInks", () => {
  // Each as the design's palette.mjs works it out.
  it.each([
    ["dark", "blue", ["#72aeff", "#5888c8", "#add0ff"]],
    ["dark", "cotton", ["#f1f5fb", "#b6bcc5", "#f7f9fd"]],
    ["light", "gold", ["#cf9300", "#9f7307", "#e3c06b"]],
    ["light", "teal", ["#0f8f86", "#11706a", "#74beb9"]],
  ] as const)(
    "shades and tints a %s palette's %s as the design's palette does",
    (mode, dye, colors) => {
      expect(written(dyeInks(mode)[dye])).toEqual(colors);
    },
  );

  it.each(["dark", "light"] as const)(
    "shades and tints every dye of a %s palette as the design's palette does",
    async (mode) => {
      const inks = dyeInks(mode);

      const drawn = DYE_IDS.map((dye) => written(inks[dye]));

      expect(drawn).toEqual(
        await Promise.all(
          DYE_IDS.map(async (dye) => {
            const design = await dyeForDesign(dye, mode);
            return isRecord(design)
              ? [design["main"], design["dark"], design["light"]]
              : [];
          }),
        ),
      );
    },
  );

  it.each(["dark", "light"] as const)(
    "gives every dye of a %s palette its main color",
    (mode) => {
      const inks = dyeInks(mode);

      expect(DYE_IDS.map((dye) => inks[dye].main)).toEqual(
        Object.values(DYE_MAINS[mode]),
      );
    },
  );

  it.each(["dark", "light"] as const)(
    "gives no dye of a %s palette a rim, which is the palette's to give",
    (mode) => {
      const inks = dyeInks(mode);

      expect(DYE_IDS.filter((dye) => "rim" in inks[dye])).toEqual([]);
    },
  );
});

describe("berryInks", () => {
  // Each as the design's lianaDye() works it out.
  it.each([
    ["dark", ["#ea2066", "#b11e57", "#f37ea6"]],
    ["light", ["#c51648", "#98173d", "#dd7895"]],
  ] as const)(
    "shades and tints Liana's berry in a %s palette as a dye is",
    (mode, colors) => {
      expect(written(berryInks(mode))).toEqual(colors);
    },
  );
});
